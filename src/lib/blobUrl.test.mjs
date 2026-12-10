import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isAllowedBlobUrl } from './blobUrl.ts'

test('accepts real Vercel Blob URLs (public and private stores)', () => {
  assert.equal(isAllowedBlobUrl('https://abc123xyz.public.blob.vercel-storage.com/statement-AbCd.pdf'), true)
  assert.equal(isAllowedBlobUrl('https://abc123xyz.private.blob.vercel-storage.com/a/b/statement.xlsx?x=1'), true)
  assert.equal(isAllowedBlobUrl('https://ABC123XYZ.Public.Blob.Vercel-Storage.com/file.csv'), true)
})

test('rejects non-https schemes', () => {
  assert.equal(isAllowedBlobUrl('http://abc.public.blob.vercel-storage.com/file.pdf'), false)
  assert.equal(isAllowedBlobUrl('file:///etc/passwd'), false)
  assert.equal(isAllowedBlobUrl('ftp://abc.public.blob.vercel-storage.com/file.pdf'), false)
})

test('rejects internal and other hosts', () => {
  for (const u of [
    'https://localhost/file.pdf',
    'https://127.0.0.1/file.pdf',
    'http://169.254.169.254/latest/meta-data/',
    'https://169.254.169.254/latest/meta-data/',
    'https://[::1]/file.pdf',
    'https://example.com/file.pdf',
    'https://blob.vercel-storage.com/file.pdf',
    'https://evilblob.vercel-storage.com/file.pdf',
    'https://abc.blob.vercel-storage.com.evil.com/file.pdf',
    'https://evil.com/abc.blob.vercel-storage.com/file.pdf',
    'https://evil.com?x=.blob.vercel-storage.com',
  ]) {
    assert.equal(isAllowedBlobUrl(u), false, u)
  }
})

test('rejects credentials, explicit ports and junk', () => {
  assert.equal(isAllowedBlobUrl('https://user:pw@abc.public.blob.vercel-storage.com/f.pdf'), false)
  assert.equal(isAllowedBlobUrl('https://abc.public.blob.vercel-storage.com:8443/f.pdf'), false)
  assert.equal(isAllowedBlobUrl(''), false)
  assert.equal(isAllowedBlobUrl('not a url'), false)
  assert.equal(isAllowedBlobUrl(undefined), false)
  assert.equal(isAllowedBlobUrl(null), false)
  assert.equal(isAllowedBlobUrl(42), false)
  assert.equal(isAllowedBlobUrl({ toString: () => 'https://abc.public.blob.vercel-storage.com/f' }), false)
})
