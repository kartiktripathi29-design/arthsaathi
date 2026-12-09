import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  validateChatRequest,
  CHAT_MAX_MESSAGES,
  CHAT_MAX_MESSAGE_CHARS,
  CHAT_MAX_CONTEXT_CHARS,
} from './chat-validate.ts'

const u = content => ({ role: 'user', content })
const a = content => ({ role: 'assistant', content })

test('accepts a normal conversation and context', () => {
  const r = validateChatRequest({
    messages: [u('Where do I add HRA?'), a('Allowances screen.'), u('Thanks')],
    userContext: 'Salary added: yes · Deductions added: no',
  })
  assert.equal(r.ok, true)
  assert.equal(r.messages.length, 3)
  assert.equal(r.userContext, 'Salary added: yes · Deductions added: no')
})

test('missing userContext becomes empty string', () => {
  const r = validateChatRequest({ messages: [u('hi')] })
  assert.equal(r.ok, true)
  assert.equal(r.userContext, '')
})

test('rejects malformed bodies', () => {
  for (const body of [
    null, 'x', [], {},
    { messages: 'hi' },
    { messages: [] },
    { messages: [{ role: 'system', content: 'x' }] },
    { messages: [{ role: 'user', content: 42 }] },
    { messages: [{ role: 'user' }] },
    { messages: [null] },
    { messages: [{ role: 'user', content: [{ type: 'text', text: 'x' }] }] },
    { messages: [u('hi')], userContext: { a: 1 } },
  ]) {
    assert.equal(validateChatRequest(body).ok, false, JSON.stringify(body))
  }
})

test('keeps only the last 20 messages, starting on a user turn', () => {
  const msgs = []
  for (let i = 0; i < 30; i++) msgs.push(i % 2 === 0 ? u(`q${i}`) : a(`a${i}`))
  msgs.push(u('last'))
  const r = validateChatRequest({ messages: msgs })
  assert.equal(r.ok, true)
  assert.ok(r.messages.length <= CHAT_MAX_MESSAGES)
  assert.equal(r.messages[0].role, 'user')
  assert.equal(r.messages.at(-1).content, 'last')
})

test('rejects a message over 2,000 characters', () => {
  assert.equal(validateChatRequest({ messages: [u('x'.repeat(CHAT_MAX_MESSAGE_CHARS))] }).ok, true)
  assert.equal(validateChatRequest({ messages: [u('x'.repeat(CHAT_MAX_MESSAGE_CHARS + 1))] }).ok, false)
})

test('rejects userContext over 1,000 characters', () => {
  assert.equal(validateChatRequest({ messages: [u('hi')], userContext: 'x'.repeat(CHAT_MAX_CONTEXT_CHARS) }).ok, true)
  assert.equal(validateChatRequest({ messages: [u('hi')], userContext: 'x'.repeat(CHAT_MAX_CONTEXT_CHARS + 1) }).ok, false)
})

test('strips extra keys from messages', () => {
  const r = validateChatRequest({ messages: [{ role: 'user', content: 'hi', cache_control: { type: 'ephemeral' } }] })
  assert.deepEqual(r.messages, [{ role: 'user', content: 'hi' }])
})
