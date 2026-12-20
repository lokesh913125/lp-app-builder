import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowUp, Bug, Check, ChevronDown, Code2, Copy, Download, ExternalLink, Eye, History, ImagePlus, Laptop, Loader2, MessageSquare,
  Mic, MicOff, Monitor, MousePointerClick, Redo2, RotateCcw, Share2, Smartphone, Sparkles, Square, Tablet, Terminal, Trash2, Undo2, Wand2, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Logo } from '@/components/app/Logo';
import { ThemeToggle } from '@/components/app/ThemeToggle';
import { useApp } from '@/components/app/AppContext';
import { PENDING_PROMPT_KEY } from '@/components/app/AppContext';
import { useAISettings } from '@/lib/useAISettings';
import { extractHtml, extractSummary, generate, modelFor, providerById } from '@/lib/ai';
import { getProject, saveProject, type ChatMessage, type Project } from '@/lib/storage';
import { appDataKey, loadAppData, withRuntime, type RuntimeMessage } from '@/lib/runtime';
import { fileToJpeg, stripDataUrl } from '@/lib/image';
import { useSpeech } from '@/lib/useSpeech';
import { ShareDialog } from '@/components/app/ShareDialog';
import { downloadFile, openInNewTab, slugify } from '@/lib/download';
import { navigate } from '@/lib/router';
import { cn } from '@/lib/utils';

type Tab = 'preview' | 'code' | 'history' | 'console';
type Device = 'desktop' | 'tablet' | 'mobile';
type LogLine = { level: 'log' | 'info' | 'warn' | 'error'; msg: string; at: number };

const DEVICE_WIDTH: Record<Device, string> = { desktop: '100%', tablet: '820px', mobile: '390px' };

const AI_SUGGESTIONS = ['Add a dark/light mode toggle', 'Make it fully mobile friendly', 'Add smooth animations', 'Add a search and filter bar'];
const DEMO_SUGGESTIONS = ['Make it pink', 'Use a light theme', 'Make corners rounder', 'Rename it to My App'];

function titleFromPrompt(prompt: string) {
  const named = prompt.match(/(?:called|named|naam)\s+["“']?([^"”'.,]{2,30})/i)?.[1];
  const STOP = /^(a|an|the|for|with|my|of|to|in|and|that|ka|ki|ke|ek|me|mere|liye|banao|bana|do|chahiye|please)$/i;
  let words = (named ?? prompt.replace(/^(please\s+)?(build|make|create|banao|bana do)\s+(me\s+)?/i, ''))
    .replace(/[.!?,]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (!named) {
    while (words.length && STOP.test(words[0])) words = words.slice(1);
    words = words.slice(0, 4);
    while (words.length > 1 && STOP.test(words[words.length - 1])) words = words.slice(0, -1);
  }
  const t = words.join(' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Untitled app';
}

const timeAgo = (at: number) => {
  const s = Math.floor((Date.now() - at) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(at).toLocaleDateString();
};

export default function Studio({ id }: { id: string }) {
  const project = useMemo(() => getProject(id), [id]);
  if (!project) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <p className="text-5xl">🔍</p>
          <h1 className="mt-4 text-2xl font-semibold">App not found</h1>
          <p className="mt-2 text-muted-foreground">It may have been deleted, or it lives in another browser.</p>
          <Button className="mt-6" onClick={() => navigate('/projects')}>Go to my apps</Button>
        </div>
      </div>
    );
  }
  return <StudioInner key={project.id} initial={project} />;
}

function StudioInner({ initial }: { initial: Project }) {
  const { openSettings } = useApp();
  const [settings, setSettings] = useAISettings();
  const provider = providerById(settings.provider);

  const [project, setProjectState] = useState(initial);
  const projectRef = useRef(project);
  const update = useCallback((patch: Partial<Project>) => {
    const next = saveProject({ ...projectRef.current, ...patch });
    projectRef.current = next;
    setProjectState(next);
  }, []);

  const [tab, setTab] = useState<Tab>('preview');
  const [device, setDevice] = useState<Device>('desktop');
  const [mobilePane, setMobilePane] = useState<'chat' | 'app'>(initial.code ? 'app' : 'chat');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [editorCode, setEditorCode] = useState(initial.code);
  const abortRef = useRef<AbortController | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [attachment, setAttachment] = useState<{ full: string; thumb: string } | null>(null);
  const [picked, setPicked] = useState<{ label: string; html: string; text: string } | null>(null);
  const [picking, setPicking] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'hi-IN' | 'en-IN'>('en-IN');
  const inputBeforeVoice = useRef('');
  const speech = useSpeech((text) => setInput((inputBeforeVoice.current ? inputBeforeVoice.current + ' ' : '') + text));

  const attachFile = useCallback(async (file: File | Blob | null | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const [full, thumb] = await Promise.all([fileToJpeg(file, 1280), fileToJpeg(file, 160, 0.7)]);
      setAttachment({ full, thumb });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not read that image.');
    }
  }, []);

  const channelRef = useRef('');
  const postToPreview = useCallback((msg: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage({ __lp: channelRef.current, ...msg }, '*');
  }, []);

  // Preview document: rebuilt when code changes or on manual reload.
  const channel = useMemo(() => `${project.id}:${Math.random().toString(36).slice(2)}`, [project.id]);
  useEffect(() => {
    channelRef.current = channel;
  }, [channel]);
  const previewDoc = useMemo(
    () => (project.code ? withRuntime(project.code, { channel, data: loadAppData(project.id) }) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.code, reloadKey, channel],
  );

  useEffect(() => {
    setLogs([]);
    setPicking(false);
  }, [previewDoc]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const m = e.data as RuntimeMessage;
      if (!m || m.__lp !== channel || e.source !== iframeRef.current?.contentWindow) return;
      if (m.t === 'storage') localStorage.setItem(appDataKey(project.id), JSON.stringify(m.data));
      if (m.t === 'console') setLogs((l) => [...l.slice(-199), { level: m.level, msg: String(m.msg).slice(0, 2000), at: Date.now() }]);
      if (m.t === 'picked') {
        setPicked({ label: String(m.label).slice(0, 80), html: String(m.html).slice(0, 1600), text: String(m.text).slice(0, 80) });
        setPicking(false);
        setMobilePane('chat');
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [channel, project.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [project.messages.length, streamText]);

  // Keep editor in sync with code changes made by the AI or history restores.
  useEffect(() => setEditorCode(project.code), [project.code]);

  const send = useCallback(
    async (raw: string) => {
      const prompt = raw.trim();
      if ((!prompt && !attachment) || busy) return;
      if (speech.listening) speech.stop();
      const current = projectRef.current;
      const image = attachment;
      const target = picked && current.code ? picked : null;
      const userMsg: ChatMessage = {
        role: 'user',
        content: prompt || 'Build an app from this image',
        at: Date.now(),
        ...(image ? { image: image.thumb } : {}),
        ...(target ? { target: target.label } : {}),
      };
      const aiPrompt = target
        ? `Change only this element (and any CSS/JS it needs); keep everything else exactly the same.\n\nElement ${target.label}:\n\`\`\`html\n${target.html}\n\`\`\`\n\nRequested change: ${prompt}`
        : prompt;
      setAttachment(null);
      setPicked(null);
      const isFirst = !current.code && current.name === 'Untitled app';
      update({ messages: [...current.messages, userMsg], ...(isFirst ? { name: titleFromPrompt(prompt) } : {}) });
      setInput('');
      setBusy(true);
      setStreamText('');
      setMobilePane('chat');
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const text = await generate({
          settings,
          prompt: aiPrompt,
          image: image ? stripDataUrl(image.full) : undefined,
          currentCode: current.code,
          history: current.messages.map((m) => ({ role: m.role, content: m.content })),
          signal: controller.signal,
          onText: setStreamText,
        });
        const html = extractHtml(text);
        const summary = extractSummary(text);
        const after = projectRef.current;
        if (!html) {
          update({ messages: [...after.messages, { role: 'assistant', content: summary || text, at: Date.now() }] });
          return;
        }
        update({
          code: html,
          messages: [...after.messages, { role: 'assistant', content: summary, at: Date.now() }],
          history: [...after.history, { code: html, at: Date.now(), label: (target ? `[${target.label}] ` : '') + (prompt || 'Built from image').slice(0, 80) }].slice(-40),
        });
        setTab('preview');
        setMobilePane('app');
      } catch (err) {
        const after = projectRef.current;
        const aborted = err instanceof DOMException && err.name === 'AbortError';
        const message = aborted ? 'Stopped.' : err instanceof Error ? err.message : 'Something went wrong.';
        if (!aborted) toast.error(message);
        update({ messages: [...after.messages, { role: 'assistant', content: `⚠️ ${message}`, at: Date.now() }] });
      } finally {
        setBusy(false);
        setStreamText('');
        abortRef.current = null;
      }
    },
    [busy, settings, update, attachment, picked, speech],
  );

  // Auto-run a prompt passed from the landing page.
  useEffect(() => {
    const pending = sessionStorage.getItem(PENDING_PROMPT_KEY);
    if (pending) {
      sessionStorage.removeItem(PENDING_PROMPT_KEY);
      send(pending);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  const share = () => {
    if (project.code) setShareOpen(true);
  };

  // Undo / redo walk through saved versions without creating new ones.
  const versionIndex = useMemo(() => {
    for (let i = project.history.length - 1; i >= 0; i--) if (project.history[i].code === project.code) return i;
    return -1;
  }, [project.history, project.code]);
  const canUndo = versionIndex > 0 && !busy;
  const canRedo = versionIndex >= 0 && versionIndex < project.history.length - 1 && !busy;
  const undo = useCallback(() => {
    if (canUndo) update({ code: projectRef.current.history[versionIndex - 1].code });
  }, [canUndo, versionIndex, update]);
  const redo = useCallback(() => {
    if (canRedo) update({ code: projectRef.current.history[versionIndex + 1].code });
  }, [canRedo, versionIndex, update]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, [contenteditable]')) return;
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y') return;
      e.preventDefault();
      if (e.key.toLowerCase() === 'y' || e.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const togglePicking = () => {
    const next = !picking;
    setPicking(next);
    setTab('preview');
    setMobilePane('app');
    postToPreview({ t: 'pick', on: next });
  };

  const toggleVoice = () => {
    if (speech.listening) return speech.stop();
    inputBeforeVoice.current = input.trim();
    speech.start(voiceLang, (msg) => toast.error(msg));
  };

  const commitEditor = () => {
    if (editorCode === project.code) return;
    update({ code: editorCode, history: [...project.history, { code: editorCode, at: Date.now(), label: 'Manual code edit' }].slice(-40) });
  };

  const errors = logs.filter((l) => l.level === 'error').length;
  const streamingCode = busy ? extractHtml(streamText) : null;
  const streamingLines = streamingCode ? streamingCode.split('\n').length : 0;
  const suggestions = settings.provider === 'demo' ? DEMO_SUGGESTIONS : AI_SUGGESTIONS;

  return (
    <div className="flex h-dvh flex-col">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/projects')} aria-label="Back to projects">
          <ArrowLeft className="size-4" />
        </Button>
        <Logo withText={false} className="hidden sm:flex" />
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="text-lg">{project.emoji}</span>
          <input
            value={project.name}
            onChange={(e) => update({ name: e.target.value })}
            aria-label="App name"
            className="min-w-0 max-w-[40vw] sm:max-w-[240px] truncate rounded-md bg-transparent px-1.5 py-1 font-medium outline-none hover:bg-secondary focus:bg-secondary"
          />
        </div>
        <button
          onClick={openSettings}
          className="ml-1 hidden md:flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <span className={cn('size-2 rounded-full bg-gradient-to-br', provider.color)} />
          {provider.name}
          {provider.needsKey && <span className="font-mono opacity-70">· {modelFor(settings, provider.id)}</span>}
          <ChevronDown className="size-3" />
        </button>

        <div className="ml-auto flex items-center gap-1">
          <div className="hidden sm:flex items-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" onClick={undo} disabled={!canUndo} aria-label="Undo">
                  <Undo2 className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Undo (Ctrl Z)</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" onClick={redo} disabled={!canRedo} aria-label="Redo">
                  <Redo2 className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Redo (Ctrl Shift Z)</TooltipContent>
            </Tooltip>
          </div>
          <div className="hidden lg:flex items-center rounded-lg border p-0.5">
            {([['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]] as const).map(([d, Icon]) => (
              <Tooltip key={d}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => { setDevice(d); setTab('preview'); }}
                    className={cn('rounded-md p-1.5', device === d ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground')}
                    aria-label={`${d} preview`}
                  >
                    <Icon className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="capitalize">{d}</TooltipContent>
              </Tooltip>
            ))}
          </div>
          <ThemeToggle />
          <Button variant="outline" size="sm" className="gap-1.5" onClick={share} disabled={!project.code}>
            <Share2 className="size-4" /> <span className="hidden sm:inline">Share</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="gap-1.5" disabled={!project.code}>
                <Download className="size-4" /> <span className="hidden sm:inline">Export</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => downloadFile(`${slugify(project.name)}.html`, project.code)}>
                <Download /> Download HTML
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openInNewTab(project.code)}>
                <ExternalLink /> Open in new tab
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigator.clipboard.writeText(project.code).then(() => toast.success('Code copied'))}>
                <Copy /> Copy code
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={share}>
                <Share2 /> Copy share link
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Chat */}
        <aside className={cn('flex w-full flex-col border-r lg:w-[400px] lg:shrink-0', mobilePane === 'chat' ? 'flex' : 'hidden lg:flex')}>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 scrollbar-thin">
            {project.messages.length === 0 && !busy && (
              <div className="py-10 text-center">
                <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-orange-400 text-white shadow-lg">
                  <Sparkles className="size-6" />
                </div>
                <h2 className="mt-4 text-lg font-semibold">What should we build?</h2>
                <p className="mt-1 text-sm text-muted-foreground">Describe your app and I’ll build it live.</p>
                <div className="mt-6 grid gap-2">
                  {['A to-do app with priorities', 'An expense tracker in green', 'A quiz app about space', 'A habit tracker for fitness'].map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-xl border bg-card px-3 py-2 text-left text-sm hover:border-primary/50">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {project.messages.map((m, i) => (
              <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm',
                    m.role === 'user' ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-bl-sm bg-secondary',
                  )}
                >
                  {m.target && (
                    <span className="mb-1 flex w-fit items-center gap-1 rounded-md bg-black/20 px-1.5 py-0.5 font-mono text-[11px]">
                      <MousePointerClick className="size-3" /> {m.target}
                    </span>
                  )}
                  {m.image && <img src={m.image} alt="Attached reference" className="mb-1.5 max-h-32 rounded-lg" />}
                  {m.content}
                </div>
              </div>
            ))}
            {busy && (
              <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-secondary px-3.5 py-2.5 text-sm">
                <p className={cn(!streamingCode && 'caret')}>{extractSummary(streamText) === 'Done! Your app is updated.' ? 'Thinking' : extractSummary(streamText)}</p>
                {streamingCode && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" /> Writing code · {streamingLines} lines
                  </div>
                )}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="border-t p-3">
            {project.code && !busy && (
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => send(s)} className="shrink-0 rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground">
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div
              className="rounded-xl border bg-card focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                attachFile(e.dataTransfer.files?.[0]);
              }}
            >
              {(attachment || picked) && (
                <div className="flex flex-wrap items-center gap-2 px-3 pt-2.5">
                  {attachment && (
                    <span className="relative">
                      <img src={attachment.thumb} alt="Attachment" className="h-14 rounded-lg border" />
                      <button
                        onClick={() => setAttachment(null)}
                        aria-label="Remove image"
                        className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-foreground text-background"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  )}
                  {picked && (
                    <span className="flex min-w-0 items-center gap-1.5 rounded-lg bg-fuchsia-500/15 px-2 py-1 text-xs text-fuchsia-300">
                      <MousePointerClick className="size-3.5 shrink-0" />
                      <span className="truncate font-mono">{picked.label}</span>
                      {picked.text && <span className="truncate opacity-70">“{picked.text.slice(0, 24)}”</span>}
                      <button onClick={() => setPicked(null)} aria-label="Clear selected element"><X className="size-3.5" /></button>
                    </span>
                  )}
                </div>
              )}
              <textarea
                onPaste={(e) => {
                  const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'));
                  if (file) {
                    e.preventDefault();
                    attachFile(file);
                  }
                }}
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={2}
                placeholder={
                  speech.listening
                    ? 'Listening… speak now'
                    : picked
                      ? `What should change in ${picked.label}?`
                      : project.code
                        ? 'Ask for a change… (paste or drop an image too)'
                        : 'Describe your app, or attach a screenshot…'
                }
                aria-label="Message"
                className="w-full resize-none bg-transparent px-3 pt-2.5 text-sm outline-none"
              />
              <div className="flex items-center gap-1 px-2 pb-2">
                <button onClick={openSettings} className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:text-foreground">
                  <span className={cn('size-2 rounded-full bg-gradient-to-br', provider.color)} /> {provider.name}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    attachFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon-sm" className="ml-auto" onClick={() => fileRef.current?.click()} aria-label="Attach image">
                      <ImagePlus className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Build from a screenshot or sketch</TooltipContent>
                </Tooltip>
                {speech.supported && (
                  <>
                    <button
                      onClick={() => setVoiceLang(voiceLang === 'en-IN' ? 'hi-IN' : 'en-IN')}
                      className="rounded px-1 text-[10px] font-semibold text-muted-foreground hover:text-foreground"
                      aria-label="Voice language"
                      title="Voice language"
                    >
                      {voiceLang === 'en-IN' ? 'EN' : 'हि'}
                    </button>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant={speech.listening ? 'destructive' : 'ghost'}
                          size="icon-sm"
                          onClick={toggleVoice}
                          aria-label={speech.listening ? 'Stop voice input' : 'Voice input'}
                          className={cn(speech.listening && 'animate-pulse')}
                        >
                          {speech.listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Speak your prompt ({voiceLang === 'en-IN' ? 'English' : 'Hindi'})</TooltipContent>
                    </Tooltip>
                  </>
                )}
                {busy ? (
                  <Button size="icon-sm" variant="secondary" onClick={() => abortRef.current?.abort()} aria-label="Stop">
                    <Square className="size-3.5 fill-current" />
                  </Button>
                ) : (
                  <Button size="icon-sm" onClick={() => send(input)} disabled={!input.trim() && !attachment} aria-label="Send">
                    <ArrowUp className="size-4" />
                  </Button>
                )}
              </div>
            </div>
            {settings.provider === 'demo' && (
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                Using the offline Demo Engine.{' '}
                <button
                  onClick={() => {
                    setSettings({ ...settings, provider: 'builtin' });
                    toast.success('Switched to LP AI (Claude)');
                  }}
                  className="text-primary hover:underline"
                >
                  Switch to LP AI
                </button>{' '}
                for fully custom apps.
              </p>
            )}
          </div>
        </aside>

        {/* Workspace */}
        <main className={cn('min-w-0 flex-1 flex-col', mobilePane === 'app' ? 'flex' : 'hidden lg:flex')}>
          <div className="flex h-11 shrink-0 items-center gap-1 border-b px-2">
            {([
              ['preview', Eye, 'Preview'],
              ['code', Code2, 'Code'],
              ['history', History, `History${project.history.length ? ` (${project.history.length})` : ''}`],
              ['console', Terminal, 'Console'],
            ] as const).map(([t, Icon, label]) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm',
                  tab === t ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-4" /> <span className="hidden sm:inline">{label}</span>
                {t === 'console' && errors > 0 && <span className="rounded-full bg-destructive px-1.5 text-[10px] text-white">{errors}</span>}
              </button>
            ))}
            {tab === 'preview' && project.code && (
              <div className="ml-auto flex items-center gap-1">
                <Button
                  variant={picking ? 'default' : 'outline'}
                  size="sm"
                  className={cn('h-7 gap-1.5', picking && 'bg-fuchsia-600 hover:bg-fuchsia-600/90')}
                  onClick={togglePicking}
                  disabled={busy}
                >
                  <MousePointerClick className="size-3.5" /> {picking ? 'Click an element…' : 'Visual edit'}
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={() => setReloadKey((k) => k + 1)} aria-label="Reload preview">
                  <RotateCcw className="size-4" />
                </Button>
              </div>
            )}
          </div>

          <div className="relative min-h-0 flex-1 bg-muted/40">
            {tab === 'preview' && (
              project.code ? (
                <div className="flex h-full justify-center overflow-auto p-0 lg:p-4" style={device === 'desktop' ? { padding: 0 } : undefined}>
                  <iframe
                    ref={iframeRef}
                    key={reloadKey}
                    title={`${project.name} preview`}
                    srcDoc={previewDoc}
                    sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
                    className={cn('h-full border-0 bg-white transition-all duration-300', device !== 'desktop' && 'rounded-2xl border shadow-2xl')}
                    style={{ width: DEVICE_WIDTH[device], maxWidth: '100%' }}
                  />
                </div>
              ) : (
                <EmptyPreview busy={busy} />
              )
            )}

            {tab === 'code' && (
              <CodeEditor value={editorCode} onChange={setEditorCode} onCommit={commitEditor} readOnly={busy} dirty={editorCode !== project.code} />
            )}

            {tab === 'history' && (
              <div className="h-full overflow-y-auto p-4 scrollbar-thin">
                {project.history.length === 0 ? (
                  <p className="p-8 text-center text-muted-foreground">No versions yet. Every change you make is saved here.</p>
                ) : (
                  <ol className="mx-auto max-w-2xl space-y-2">
                    {[...project.history].reverse().map((s, i) => {
                      const current = s.code === project.code;
                      return (
                        <li key={s.at} className={cn('flex items-center gap-3 rounded-xl border bg-card p-3', current && 'border-primary/50')}>
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary font-mono text-xs">v{project.history.length - i}</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{s.label}</p>
                            <p className="text-xs text-muted-foreground">{timeAgo(s.at)} · {(s.code.length / 1024).toFixed(1)} KB</p>
                          </div>
                          {current ? (
                            <span className="flex items-center gap-1 text-xs text-primary"><Check className="size-3.5" /> Current</span>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                update({ code: s.code, history: [...project.history, { code: s.code, at: Date.now(), label: `Restored v${project.history.length - i}` }].slice(-40) });
                                setTab('preview');
                                toast.success('Version restored');
                              }}
                            >
                              Restore
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            )}

            {tab === 'console' && (
              <div className="flex h-full flex-col bg-[#0b0d14] font-mono text-xs text-slate-200">
                <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
                  <span className="text-slate-400">{logs.length} messages</span>
                  <button className="ml-auto flex items-center gap-1 text-slate-400 hover:text-white" onClick={() => setLogs([])}>
                    <Trash2 className="size-3.5" /> Clear
                  </button>
                  <button
                    className="flex items-center gap-1 text-slate-400 hover:text-white"
                    onClick={() => {
                      localStorage.removeItem(appDataKey(project.id));
                      setReloadKey((k) => k + 1);
                      toast.success('App data reset');
                    }}
                  >
                    <RotateCcw className="size-3.5" /> Reset app data
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-2 scrollbar-thin">
                  {logs.length === 0 && <p className="p-4 text-slate-500">No output yet. console.log and errors from your app show up here.</p>}
                  {logs.map((l, i) => (
                    <div
                      key={i}
                      className={cn(
                        'flex items-start gap-2 border-b border-white/5 px-2 py-1.5',
                        l.level === 'error' && 'bg-red-500/10 text-red-300',
                        l.level === 'warn' && 'bg-yellow-500/10 text-yellow-200',
                      )}
                    >
                      <span className="flex-1 whitespace-pre-wrap break-all">{l.msg}</span>
                      {l.level === 'error' && (
                        <button
                          disabled={busy}
                          onClick={() => send(`Fix this error in the app: ${l.msg}`)}
                          className="flex shrink-0 items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-white hover:bg-white/20"
                        >
                          <Wand2 className="size-3" /> Fix with AI
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!busy && tab === 'preview' && errors > 0 && (
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-red-500/30 bg-red-950/90 py-1.5 pl-4 pr-1.5 text-sm text-red-100 shadow-xl backdrop-blur">
                <Bug className="size-4" /> {errors} error{errors > 1 ? 's' : ''} in your app
                <Button
                  size="sm"
                  className="h-7 gap-1.5 rounded-full bg-white text-red-900 hover:bg-white/90"
                  onClick={() =>
                    send(`Fix these errors in the app:\n${logs.filter((l) => l.level === 'error').slice(-5).map((l) => `- ${l.msg}`).join('\n')}`)
                  }
                >
                  <Wand2 className="size-3.5" /> Fix with AI
                </Button>
                <button onClick={() => setTab('console')} className="pr-2 text-xs text-red-200 underline-offset-2 hover:underline">Details</button>
              </div>
            )}

            {busy && tab === 'preview' && (
              <div className="absolute inset-0 flex items-end justify-center bg-background/60 p-6 backdrop-blur-sm">
                <div className="w-full max-w-xl overflow-hidden rounded-xl border bg-[#0b0d14] shadow-2xl">
                  <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-xs text-slate-400">
                    <Loader2 className="size-3.5 animate-spin" /> {provider.name} is writing your app… {streamingLines > 0 && `${streamingLines} lines`}
                  </div>
                  <pre className="h-48 overflow-hidden whitespace-pre-wrap break-all p-3 font-mono text-[11px] leading-relaxed text-emerald-300/90">
                    {(streamingCode ?? '').split('\n').slice(-14).join('\n') || 'Planning…'}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <ShareDialog code={project.code} name={project.name} open={shareOpen} onOpenChange={setShareOpen} />

      {/* Mobile pane switcher */}
      <div className="flex shrink-0 border-t lg:hidden">
        {([['chat', MessageSquare, 'Chat'], ['app', Laptop, 'App']] as const).map(([p, Icon, label]) => (
          <button
            key={p}
            onClick={() => setMobilePane(p)}
            className={cn('flex flex-1 items-center justify-center gap-2 py-3 text-sm', mobilePane === p ? 'text-primary' : 'text-muted-foreground')}
          >
            <Icon className="size-4" /> {label}
            {p === 'app' && errors > 0 && <Bug className="size-3.5 text-destructive" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function EmptyPreview({ busy }: { busy: boolean }) {
  return (
    <div className="grid h-full place-items-center p-6 text-center">
      <div>
        <div className="mx-auto grid size-16 place-items-center rounded-2xl border bg-card">
          {busy ? <Loader2 className="size-6 animate-spin text-primary" /> : <Eye className="size-6 text-muted-foreground" />}
        </div>
        <p className="mt-4 font-medium">{busy ? 'Building your app…' : 'Your app will appear here'}</p>
        <p className="mt-1 text-sm text-muted-foreground">{busy ? 'This usually takes a few seconds.' : 'Describe it in the chat to get started.'}</p>
      </div>
    </div>
  );
}

function CodeEditor({
  value, onChange, onCommit, readOnly, dirty,
}: { value: string; onChange: (v: string) => void; onCommit: () => void; readOnly: boolean; dirty: boolean }) {
  const gutterRef = useRef<HTMLDivElement>(null);
  const lines = value.split('\n').length;
  return (
    <div className="flex h-full flex-col bg-[#0b0d14]">
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-1.5 text-xs text-slate-400">
        <span className="font-mono">index.html</span>
        <span>· {lines} lines</span>
        {dirty && <span className="text-amber-300">● unsaved</span>}
        <Button size="sm" className="ml-auto h-7" disabled={!dirty || readOnly} onClick={onCommit}>
          Save & run <span className="ml-1 opacity-60 text-[10px]">Ctrl S</span>
        </Button>
      </div>
      <div className="flex min-h-0 flex-1">
        <div ref={gutterRef} aria-hidden className="select-none overflow-hidden py-3 pl-3 pr-2 text-right font-mono text-[12.5px] leading-5 text-slate-600">
          {Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}
        </div>
        <textarea
          value={value}
          readOnly={readOnly}
          spellCheck={false}
          aria-label="App source code"
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => {
            if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
              e.preventDefault();
              onCommit();
            } else if (e.key === 'Tab') {
              e.preventDefault();
              const el = e.currentTarget;
              const { selectionStart: s, selectionEnd: end } = el;
              const next = value.slice(0, s) + '  ' + value.slice(end);
              onChange(next);
              requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
            }
          }}
          className="min-h-0 flex-1 resize-none whitespace-pre bg-transparent py-3 pr-4 font-mono text-[12.5px] leading-5 text-slate-200 outline-none scrollbar-thin"
          wrap="off"
        />
      </div>
    </div>
  );
}
