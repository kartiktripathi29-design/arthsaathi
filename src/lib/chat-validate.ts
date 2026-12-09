// Request validation for POST /api/chat (the Phase-1 "ArthVo Guide" help chat).
//
// The route is reachable without sign-in, so without these caps anyone could script it as a free
// Claude proxy. Pure function, no I/O — tested in chat-validate.test.mjs.

export const CHAT_MAX_MESSAGES = 20
export const CHAT_MAX_MESSAGE_CHARS = 2000
export const CHAT_MAX_CONTEXT_CHARS = 1000

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

export type ChatValidation =
  | { ok: true; messages: ChatMessage[]; userContext: string }
  | { ok: false; error: string }

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

export function validateChatRequest(body: unknown): ChatValidation {
  if (!isPlainObject(body)) return { ok: false, error: 'Invalid request.' }
  const { messages, userContext } = body

  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, error: 'Invalid request.' }
  }
  for (const m of messages) {
    if (
      !isPlainObject(m) ||
      (m.role !== 'user' && m.role !== 'assistant') ||
      typeof m.content !== 'string'
    ) {
      return { ok: false, error: 'Invalid request.' }
    }
  }

  // Keep only the most recent messages. The Anthropic API needs the conversation to start with a
  // user turn, so drop any assistant turns left at the front after trimming.
  let kept = (messages as ChatMessage[]).slice(-CHAT_MAX_MESSAGES)
  while (kept.length > 0 && kept[0].role !== 'user') kept = kept.slice(1)
  if (kept.length === 0) return { ok: false, error: 'Invalid request.' }

  if (kept.some(m => m.content.length > CHAT_MAX_MESSAGE_CHARS)) {
    return { ok: false, error: 'Message is too long.' }
  }

  if (userContext !== undefined && userContext !== null && typeof userContext !== 'string') {
    return { ok: false, error: 'Invalid request.' }
  }
  const ctx = typeof userContext === 'string' ? userContext : ''
  if (ctx.length > CHAT_MAX_CONTEXT_CHARS) return { ok: false, error: 'Invalid request.' }

  // Copy only the fields we pass on, so extra keys never reach Anthropic.
  return {
    ok: true,
    messages: kept.map(m => ({ role: m.role, content: m.content })),
    userContext: ctx,
  }
}
