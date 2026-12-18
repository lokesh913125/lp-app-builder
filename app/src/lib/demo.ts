import { TEMPLATES, type Template } from './templates';

const COLORS: Record<string, string> = {
  red: '#ef4444', laal: '#ef4444', orange: '#f97316', yellow: '#eab308', peela: '#eab308', green: '#22c55e', hara: '#22c55e',
  teal: '#14b8a6', cyan: '#06b6d4', blue: '#3b82f6', neela: '#3b82f6', indigo: '#6366f1', purple: '#a855f7', violet: '#8b5cf6',
  pink: '#ec4899', gulabi: '#ec4899', rose: '#f43f5e', gold: '#f59e0b',
};

const LIGHT = ':root{--bg:#f6f7fb;--card:#ffffff;--card2:#eef0f6;--text:#111827;--muted:#6b7280;--line:#e5e7eb}';

export function pickTemplate(prompt: string): Template {
  const p = prompt.toLowerCase();
  let best: Template = TEMPLATES[0];
  let bestScore = 0;
  for (const t of TEMPLATES) {
    const score = t.keywords.reduce((s, k) => s + (p.includes(k) ? k.length : 0), 0);
    if (score > bestScore) {
      best = t;
      bestScore = score;
    }
  }
  return best;
}

function extractTitle(prompt: string): string | undefined {
  const m = prompt.match(/(?:called|named|titled|title|naam|name)\s*[:"'“]?\s*([\p{L}\p{N} &'-]{2,40})/iu);
  if (!m) return undefined;
  return m[1].trim().replace(/["'”]+$/, '').replace(/\s+(with|and|that|for|jo|ka|ki|ke)\b.*$/i, '').trim() || undefined;
}

function findColor(prompt: string) {
  const p = prompt.toLowerCase();
  return Object.keys(COLORS).find((c) => new RegExp(`\\b${c}\\b`).test(p));
}

function wantsLight(prompt: string) {
  return /\b(light|white|bright|safed)\b/i.test(prompt) && !/\bdark\b/i.test(prompt);
}

function applyTweaks(html: string, prompt: string): { html: string; changes: string[] } {
  const changes: string[] = [];
  let out = html;
  const color = findColor(prompt);
  if (color) {
    out = out.replace(/--accent:#[0-9a-f]{6}/i, `--accent:${COLORS[color]}`);
    changes.push(`switched the accent color to ${color}`);
  }
  if (wantsLight(prompt) && !out.includes('id="lp-light"')) {
    out = out.replace('</style>', `</style>\n<style id="lp-light">${LIGHT}</style>`);
    changes.push('applied a light theme');
  } else if (/\bdark\b/i.test(prompt) && out.includes('id="lp-light"')) {
    out = out.replace(/\n?<style id="lp-light">[\s\S]*?<\/style>/, '');
    changes.push('switched back to the dark theme');
  }
  if (/\b(round|rounded|soft)\b/i.test(prompt)) {
    out = out.replace(/--radius:\d+px/, '--radius:28px');
    changes.push('made the corners rounder');
  }
  if (/\b(sharp|square|boxy)\b/i.test(prompt)) {
    out = out.replace(/--radius:\d+px/, '--radius:4px');
    changes.push('made the corners sharper');
  }
  if (/\b(bigger|larger|bada|large font)\b/i.test(prompt)) {
    out = out.replace('body{font-family', 'body{font-size:18px;font-family');
    changes.push('increased the text size');
  }
  const title = extractTitle(prompt);
  if (title) {
    const oldTitle = out.match(/<title>([^<]*)<\/title>/)?.[1];
    if (oldTitle && oldTitle !== title) {
      out = out.split(oldTitle).join(title);
      changes.push(`renamed the app to “${title}”`);
    }
  }
  return { html: out, changes };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Simulated streaming so the demo feels like a real model. */
async function stream(text: string, onText: (t: string) => void, signal: AbortSignal) {
  const step = Math.max(40, Math.ceil(text.length / 60));
  for (let i = step; i < text.length + step; i += step) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    onText(text.slice(0, i));
    await sleep(16);
  }
  return text;
}

export async function demoGenerate(prompt: string, currentCode: string, onText: (t: string) => void, signal: AbortSignal, hasImage = false) {
  const imageNote = hasImage ? ' (The Demo Engine cannot read images. Connect Claude, Gemini or OpenRouter in Settings to build from a screenshot.)' : '';
  const isNewApp = !currentCode.trim() || /\b(new|another|instead|replace|start over|naya)\b/i.test(prompt);
  if (!isNewApp) {
    const { html, changes } = applyTweaks(currentCode, prompt);
    const summary = changes.length
      ? `I ${changes.join(', ')}.`
      : 'The Demo Engine can change colors (e.g. “make it pink”), light/dark theme, corner style, text size and the app name. Connect a real AI model in Settings for any other change.';
    return stream(`${summary}${imageNote}\n\n\`\`\`html\n${html}\n\`\`\``, onText, signal);
  }
  const template = pickTemplate(prompt);
  const { html, changes } = applyTweaks(template.html(extractTitle(prompt)), prompt.replace(/(called|named|titled|naam)\s.*/i, ''));
  const extra = changes.length ? ` I also ${changes.join(', ')}.` : '';
  return stream(
    `Built ${/^[aeiou]/i.test(template.name) ? 'an' : 'a'} ${template.name.toLowerCase()} ${template.emoji} based on your idea.${extra}${imageNote}\n\n\`\`\`html\n${html}\n\`\`\``,
    onText,
    signal,
  );
}
