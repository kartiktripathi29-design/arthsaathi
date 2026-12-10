// Allow-list for URLs the server is willing to fetch on a client's behalf.
// /api/parse-bank-statement downloads a file from Vercel Blob by URL; without this check a
// client could point it at any host (internal metadata endpoints, localhost, …) — SSRF.
const BLOB_HOST_SUFFIX = '.blob.vercel-storage.com'

export function isAllowedBlobUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) return false
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  if (url.protocol !== 'https:') return false
  if (url.username || url.password) return false
  if (url.port !== '') return false
  const host = url.hostname.toLowerCase()
  // Must be a subdomain of the Blob host (e.g. <store-id>.private.blob.vercel-storage.com),
  // never the bare suffix or a lookalike such as evilblob.vercel-storage.com.
  return host.endsWith(BLOB_HOST_SUFFIX) && host.length > BLOB_HOST_SUFFIX.length
}
