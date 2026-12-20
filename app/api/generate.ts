/**
 * Built-in AI for LP App Builder.
 *
 * Runs on Vercel so the Claude API key stays on the server (env var
 * ANTHROPIC_API_KEY) and is never sent to browsers.
 *
 * Optional env vars:
 *   LP_ACCESS_CODE   if set, callers must send this code (keeps strangers from using your credits)
 *   LP_RATE_LIMIT    requests per IP per hour (default 30)
 *   LP_MODEL         Claude model id (default claude-opus-5-5)
 */
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from '../src/lib/prompt.js';

export const maxDuration = 300;

const MAX_MESSAGES = 8;
const MAX_CHARS = 400_000;
const MAX_IMAGE_CHARS = 3_000_000;

type Msg = { role: 'user' | 'assistant'; content: string };

const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const limit = Number(process.env.LP_RATE_LIMIT) || 30;
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= limit) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** Status check used by the Settings dialog. Never reveals the key. */
export function GET() {
  return json(200, {
    ready: !!process.env.ANTHROPIC_API_KEY,
    requiresCode: !!process.env.LP_ACCESS_CODE,
    model: process.env.LP_MODEL || 'claude-opus-5-5',
  });
}

function validMessages(value: unknown): value is Msg[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_MESSAGES &&
    value.every((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.length > 0) &&
    value[value.length - 1].role === 'user' &&
    value.reduce((n: number, m: Msg) => n + m.content.length, 0) <= MAX_CHARS
  );
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return json(503, { error: 'The built-in AI is not set up yet. The site owner needs to add ANTHROPIC_API_KEY in Vercel.' });
  }

  let body: { messages?: unknown; image?: unknown; accessCode?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'Invalid request.' });
  }

  const code = process.env.LP_ACCESS_CODE;
  if (code && body.accessCode !== code) {
    return json(401, { error: 'This builder needs an access code. Enter it in Settings → LP AI.' });
  }

  const ip = (request.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
  if (rateLimited(ip)) return json(429, { error: 'Too many requests. Please wait a while and try again.' });

  if (!validMessages(body.messages)) return json(400, { error: 'Invalid or too large request.' });
  const image = typeof body.image === 'string' && body.image.length <= MAX_IMAGE_CHARS ? body.image : undefined;

  const messages = body.messages.map((m, i, all) =>
    i === all.length - 1 && image
      ? {
          role: m.role,
          content: [
            { type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: image } },
            { type: 'text' as const, text: m.content },
          ],
        }
      : m,
  );

  const client = new Anthropic();
  const stream = client.beta.messages.stream(
    {
      model: process.env.LP_MODEL || 'claude-opus-5-5',
      max_tokens: 64000,
      system: SYSTEM_PROMPT,
      output_config: { effort: 'medium' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages,
    },
    { signal: request.signal },
  );

  const enc = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    start(controller) {
      stream.on('text', (delta) => controller.enqueue(enc.encode(delta)));
      stream
        .finalMessage()
        .then((final) => {
          if (final.stop_reason === 'refusal') controller.enqueue(enc.encode('\n[[LP_ERROR]]Claude declined this request. Try rephrasing your prompt.'));
          controller.close();
        })
        .catch((error: unknown) => {
          let message = 'The AI request failed. Please try again.';
          if (error instanceof Anthropic.AuthenticationError) message = 'The server’s Claude API key was rejected. The site owner should check ANTHROPIC_API_KEY.';
          else if (error instanceof Anthropic.RateLimitError) message = 'Claude is busy right now (rate limit). Try again in a minute.';
          else if (error instanceof Anthropic.APIError) message = `Claude API error ${error.status ?? ''}: ${error.message}`;
          else if (error instanceof Anthropic.APIUserAbortError) message = 'Stopped.';
          console.error('generate failed', error);
          try {
            controller.enqueue(enc.encode(`\n[[LP_ERROR]]${message}`));
            controller.close();
          } catch {
            /* client already gone */
          }
        });
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(readable, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });
}
