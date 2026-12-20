import { demoGenerate } from './demo';

export type ProviderId = 'builtin' | 'demo' | 'anthropic' | 'groq' | 'gemini' | 'deepseek' | 'openrouter';

export type ProviderInfo = {
  id: ProviderId;
  name: string;
  tagline: string;
  color: string;
  keyUrl?: string;
  models: string[];
  needsKey: boolean;
};

export const PROVIDERS: ProviderInfo[] = [
  {
    id: 'builtin',
    name: 'LP AI (Claude)',
    tagline: 'Built in and ready to go. Powered by Claude, no API key needed.',
    color: 'from-indigo-400 via-fuchsia-500 to-orange-400',
    models: ['claude-opus-5-5'],
    needsKey: false,
  },
  {
    id: 'demo',
    name: 'Demo Engine',
    tagline: 'Works offline, no key needed. Builds from smart templates.',
    color: 'from-slate-400 to-slate-600',
    models: ['lp-demo-1'],
    needsKey: false,
  },
  {
    id: 'anthropic',
    name: 'Claude',
    tagline: 'Best-in-class reasoning and code quality.',
    color: 'from-amber-400 to-orange-600',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'],
    needsKey: true,
  },
  {
    id: 'groq',
    name: 'Groq',
    tagline: 'Blazing fast open-model inference.',
    color: 'from-orange-500 to-red-600',
    keyUrl: 'https://console.groq.com/keys',
    models: ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'qwen/qwen3-32b'],
    needsKey: true,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    tagline: "Google's multimodal models with huge context.",
    color: 'from-sky-400 to-blue-600',
    keyUrl: 'https://aistudio.google.com/apikey',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    needsKey: true,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    tagline: 'Strong, affordable coding models.',
    color: 'from-indigo-400 to-violet-600',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    needsKey: true,
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    tagline: 'One key, hundreds of models.',
    color: 'from-emerald-400 to-teal-600',
    keyUrl: 'https://openrouter.ai/keys',
    models: ['anthropic/claude-sonnet-5.5', 'google/gemini-2.5-flash', 'meta-llama/llama-3.3-70b-instruct'],
    needsKey: true,
  },
];

export const providerById = (id: ProviderId) => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];

export type AISettings = {
  provider: ProviderId;
  models: Partial<Record<ProviderId, string>>;
  keys: Partial<Record<ProviderId, string>>;
};

export const DEFAULT_AI_SETTINGS: AISettings = { provider: 'builtin', models: {}, keys: {} };
export const AI_SETTINGS_KEY = 'lp.ai.settings';

export const modelFor = (s: AISettings, id: ProviderId) => s.models[id] || providerById(id).models[0];

export { SYSTEM_PROMPT } from './prompt';
import { SYSTEM_PROMPT } from './prompt';

export type GenerateRequest = {
  settings: AISettings;
  prompt: string;
  currentCode: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  signal: AbortSignal;
  onText: (fullText: string) => void;
  /** Optional reference image (JPEG, base64 without data: prefix). */
  image?: string;
};

function buildUserMessage(prompt: string, currentCode: string, hasImage = false) {
  const imageNote = hasImage ? '\n\nUse the attached image as the visual reference: match its layout, content and style as closely as you can.' : '';
  prompt = (prompt || 'Recreate this design as a working app.') + imageNote;
  if (!currentCode.trim()) return `Build this app:\n\n${prompt}`;
  return `Here is the current app:\n\n\`\`\`html\n${currentCode}\n\`\`\`\n\nApply this change and return the complete updated file:\n\n${prompt}`;
}

/** Only the last few chat turns are sent, with code blocks stripped, to keep requests small. */
function trimHistory(history: GenerateRequest['history']) {
  return history.slice(-6).map((m) => ({
    role: m.role,
    content: m.content.replace(/```[\s\S]*?(```|$)/g, '[code omitted]').slice(0, 2000) || '…',
  }));
}

export async function generate(req: GenerateRequest): Promise<string> {
  const { settings } = req;
  const provider = settings.provider;
  if (provider === 'demo') return demoGenerate(req.prompt, req.currentCode, req.onText, req.signal, !!req.image);
  const messagesFor = () => [...trimHistory(req.history), { role: 'user' as const, content: buildUserMessage(req.prompt, req.currentCode, !!req.image) }];
  if (provider === 'builtin') return generateBuiltin(messagesFor(), req);
  if (req.image && provider === 'deepseek') throw new Error('DeepSeek models cannot read images. Switch to Claude, Gemini or OpenRouter to build from a screenshot.');

  const key = settings.keys[provider]?.trim();
  if (!key) throw new Error(`Add your ${providerById(provider).name} API key in Settings, or switch to the Demo Engine.`);
  const model = modelFor(settings, provider);
  const messages = [...trimHistory(req.history), { role: 'user' as const, content: buildUserMessage(req.prompt, req.currentCode, !!req.image) }];

  switch (provider) {
    case 'anthropic':
      return generateClaude(key, model, messages, req);
    case 'gemini':
      return generateGemini(key, model, messages, req);
    case 'groq':
      return generateOpenAICompatible('https://api.groq.com/openai/v1/chat/completions', key, model, messages, req);
    case 'deepseek':
      return generateOpenAICompatible('https://api.deepseek.com/chat/completions', key, model, messages, req);
    case 'openrouter':
      return generateOpenAICompatible('https://openrouter.ai/api/v1/chat/completions', key, model, messages, req, {
        'HTTP-Referer': location.origin,
        'X-Title': 'LP App Builder',
      });
  }
}

type Msg = { role: 'user' | 'assistant'; content: string };

export type BuiltinStatus = { ready: boolean; requiresCode: boolean; model: string };

/** Ask the server whether the built-in AI is configured. */
export async function builtinStatus(): Promise<BuiltinStatus | null> {
  try {
    const res = await fetch('/api/generate', { cache: 'no-store' });
    if (!res.ok || !res.headers.get('content-type')?.includes('json')) return null;
    return (await res.json()) as BuiltinStatus;
  } catch {
    return null;
  }
}

const ERROR_MARK = '[[LP_ERROR]]';

/** Calls our own /api/generate function, which holds the Claude key on the server. */
async function generateBuiltin(messages: Msg[], req: GenerateRequest) {
  let res: Response;
  try {
    res = await fetch('/api/generate', {
      method: 'POST',
      signal: req.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, image: req.image, accessCode: req.settings.keys.builtin?.trim() || undefined }),
    });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new Error('Could not reach the LP AI server. Check your internet connection.');
  }
  if (!res.ok) {
    let message = `LP AI error ${res.status}`;
    try {
      message = (await res.json()).error || message;
    } catch {
      if (res.status === 404) message = 'LP AI is only available on the deployed site. Use the Demo Engine or your own key here.';
    }
    throw new Error(message);
  }
  if (!res.body) throw new Error('Empty response from LP AI.');
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    const mark = text.indexOf(ERROR_MARK);
    if (mark >= 0) {
      await reader.cancel().catch(() => {});
      throw new Error(text.slice(mark + ERROR_MARK.length).trim() || 'LP AI failed.');
    }
    req.onText(text);
  }
  return text;
}

async function generateClaude(key: string, model: string, messages: Msg[], req: GenerateRequest) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
  let text = '';
  try {
    const stream = client.beta.messages.stream(
      {
        model,
        max_tokens: 64000,
        system: SYSTEM_PROMPT,
        output_config: { effort: 'medium' },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        messages: messages.map((m, i) =>
          i === messages.length - 1 && req.image
            ? {
                role: m.role,
                content: [
                  { type: 'image' as const, source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data: req.image } },
                  { type: 'text' as const, text: m.content },
                ],
              }
            : m,
        ),
      },
      { signal: req.signal },
    );
    stream.on('text', (delta) => {
      text += delta;
      req.onText(text);
    });
    const final = await stream.finalMessage();
    if (final.stop_reason === 'refusal') {
      throw new Error('Claude declined this request. Try rephrasing your prompt.');
    }
    return text;
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) throw new Error('Your Claude API key was rejected. Check it in Settings.');
    if (error instanceof Anthropic.RateLimitError) throw new Error('Claude rate limit reached. Wait a moment and try again.');
    if (error instanceof Anthropic.APIError) throw new Error(`Claude API error ${error.status ?? ''}: ${error.message}`);
    throw error;
  }
}

async function readSSE(res: Response, onData: (data: string) => void) {
  if (!res.body) throw new Error('Empty response from provider.');
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (data && data !== '[DONE]') onData(data);
    }
  }
}

async function errorFrom(res: Response, name: string) {
  let detail = '';
  try {
    const body = await res.json();
    detail = body?.error?.message || body?.message || JSON.stringify(body).slice(0, 200);
  } catch {
    detail = res.statusText;
  }
  if (res.status === 401 || res.status === 403) return new Error(`${name} rejected your API key (${res.status}). ${detail}`);
  return new Error(`${name} error ${res.status}: ${detail}`);
}

async function generateOpenAICompatible(
  url: string,
  key: string,
  model: string,
  messages: Msg[],
  req: GenerateRequest,
  extraHeaders: Record<string, string> = {},
) {
  const res = await fetch(url, {
    method: 'POST',
    signal: req.signal,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, ...extraHeaders },
    body: JSON.stringify({
      model,
      stream: true,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.map((m, i) =>
          i === messages.length - 1 && req.image
            ? { role: m.role, content: [{ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${req.image}` } }, { type: 'text', text: m.content }] }
            : m,
        ),
      ],
    }),
  });
  if (!res.ok) throw await errorFrom(res, providerById(req.settings.provider).name);
  let text = '';
  await readSSE(res, (data) => {
    try {
      const delta = JSON.parse(data)?.choices?.[0]?.delta?.content;
      if (delta) {
        text += delta;
        req.onText(text);
      }
    } catch {
      /* ignore keep-alive lines */
    }
  });
  return text;
}

async function generateGemini(key: string, model: string, messages: Msg[], req: GenerateRequest) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
  const res = await fetch(url, {
    method: 'POST',
    signal: req.signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: messages.map((m, i) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [
          ...(i === messages.length - 1 && req.image ? [{ inlineData: { mimeType: 'image/jpeg', data: req.image } }] : []),
          { text: m.content },
        ],
      })),
    }),
  });
  if (!res.ok) throw await errorFrom(res, 'Gemini');
  let text = '';
  await readSSE(res, (data) => {
    try {
      const parts = JSON.parse(data)?.candidates?.[0]?.content?.parts ?? [];
      for (const p of parts) if (p.text) text += p.text;
      req.onText(text);
    } catch {
      /* ignore */
    }
  });
  return text;
}

/** Pull the HTML document out of a model reply (handles unfinished streams too). */
export function extractHtml(text: string): string | null {
  const fenced = text.match(/```(?:html)?\s*\n([\s\S]*?)(```|$)/i);
  const body = fenced ? fenced[1] : text.includes('<html') || text.includes('<!DOCTYPE') ? text : null;
  if (!body) return null;
  const start = body.search(/<!DOCTYPE|<html/i);
  return (start > 0 ? body.slice(start) : body).trim() || null;
}

export function extractSummary(text: string): string {
  const before = text.split('```')[0].trim();
  return before || 'Done! Your app is updated.';
}
