import { NextRequest } from 'next/server'
import { streamChatResponse } from '@/lib/claude'
import { logActivity } from '@/lib/activity'
import { getUser } from '@/lib/auth'
import { validateChatRequest } from '@/lib/chat-validate'

export const maxDuration = 60

const GENERIC_ERROR = "Sorry, something went wrong. Please try again."

function jsonError(error: string, status: number) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return jsonError('Invalid request.', 400)
    }
    // Validate and cap before anything reaches Anthropic (stops the route being an open proxy).
    const parsed = validateChatRequest(body)
    if (!parsed.ok) return jsonError(parsed.error, 400)
    const { messages, userContext } = parsed

    // Fire-and-forget: log chat activity under the signed-in user (skipped if not signed in).
    // getUser() is called synchronously here so cookies() resolves within the request context.
    getUser()
      .then(u => { if (u) return logActivity(u.id, 'CHAT_MESSAGE_SENT', null, { messageCount: messages.length }) })
      .catch(() => {})

    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of streamChatResponse(messages, userContext)) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk })}\n\n`))
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        } catch (err) {
          console.error('[api/chat] stream failed', err)
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: GENERIC_ERROR })}\n\n`)
          )
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    console.error('[api/chat] request failed', error)
    return jsonError(GENERIC_ERROR, 500)
  }
}
