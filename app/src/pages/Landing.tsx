import { useEffect, useState } from 'react';
import {
  ArrowRight, Bug, Code2, Command, Download, History, ImagePlus, Laptop, Link2, MessageSquareText, Mic, MousePointerClick, QrCode, Sparkles, WifiOff, Wand2, Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Logo } from '@/components/app/Logo';
import { ThemeToggle } from '@/components/app/ThemeToggle';
import { useApp } from '@/components/app/AppContext';
import { AppThumb } from '@/components/app/AppPreview';
import { PROVIDERS } from '@/lib/ai';
import { TEMPLATES } from '@/lib/templates';
import { useProjects } from '@/lib/storage';
import { cn } from '@/lib/utils';

const jump = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};

const EXAMPLES = [
  'A habit tracker for my gym routine',
  'Expense tracker in green called Paisa Manager',
  'A pomodoro focus timer in pink',
  'Landing page for my startup named Rocketly',
  'A fun memory card game',
  'Portfolio website named Lokesh Patel',
];

function PromptBox({ big = false }: { big?: boolean }) {
  const { newApp } = useApp();
  const [prompt, setPrompt] = useState('');
  const [placeholder, setPlaceholder] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPlaceholder((p) => (p + 1) % EXAMPLES.length), 3000);
    return () => clearInterval(t);
  }, []);
  const submit = () => newApp(prompt.trim() || EXAMPLES[placeholder]);
  return (
    <div className={cn('w-full', big ? 'max-w-2xl' : 'max-w-xl')}>
      <div className="glow-border rounded-2xl bg-card/80 backdrop-blur shadow-2xl shadow-fuchsia-500/10">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={big ? 3 : 2}
          aria-label="Describe your app"
          placeholder={`Describe your app… e.g. “${EXAMPLES[placeholder]}”`}
          className="w-full resize-none bg-transparent px-5 pt-4 text-base outline-none placeholder:text-muted-foreground/70"
        />
        <div className="flex items-center justify-between gap-2 px-3 pb-3">
          <span className="pl-2 text-xs text-muted-foreground hidden sm:block">Enter to build · Shift+Enter for new line</span>
          <Button onClick={submit} className="ml-auto gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-orange-400 text-white hover:opacity-90">
            <Wand2 className="size-4" /> Build it
          </Button>
        </div>
      </div>
      {big && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {EXAMPLES.slice(0, 4).map((e) => (
            <button
              key={e}
              onClick={() => newApp(e)}
              className="rounded-full border bg-card/50 px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
            >
              {e}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StudioMock() {
  const [i, setI] = useState(0);
  const shown = TEMPLATES.slice(0, 5);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % shown.length), 4000);
    return () => clearInterval(t);
  }, [shown.length]);
  const t = shown[i];
  return (
    <div className="relative mx-auto mt-16 w-full max-w-5xl animate-fade-up" style={{ animationDelay: '.2s' }}>
      <div className="absolute -inset-x-10 -inset-y-6 -z-10 rounded-[2rem] bg-gradient-to-r from-indigo-500/20 via-fuchsia-500/20 to-orange-400/20 blur-3xl" />
      <div className="overflow-hidden rounded-2xl border bg-card shadow-2xl">
        <div className="flex items-center gap-2 border-b px-4 py-2.5">
          <span className="size-3 rounded-full bg-red-400/80" />
          <span className="size-3 rounded-full bg-yellow-400/80" />
          <span className="size-3 rounded-full bg-green-400/80" />
          <span className="ml-3 rounded-md bg-secondary px-3 py-0.5 text-xs text-muted-foreground font-mono">studio / {t.id}</span>
        </div>
        <div className="grid md:grid-cols-[280px_1fr]">
          <div className="hidden md:flex flex-col gap-3 border-r p-4 text-sm">
            <div className="self-end max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">
              Build me a {t.name.toLowerCase()} {t.emoji}
            </div>
            <div className="max-w-[90%] rounded-2xl rounded-bl-sm bg-secondary px-3 py-2">
              Done! {t.description}
            </div>
            <div className="self-end max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-primary-foreground">Make it look amazing ✨</div>
            <div className="max-w-[90%] rounded-2xl rounded-bl-sm bg-secondary px-3 py-2 caret">Polishing the design</div>
          </div>
          <AppThumb key={t.id} html={t.html()} scale={0.55} className="h-[340px] sm:h-[420px]" />
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  { icon: MessageSquareText, title: 'Chat to build', text: 'Describe an app in plain English or Hinglish. Keep chatting to refine it.' },
  { icon: MousePointerClick, title: 'Visual edit', text: 'Click any button, card or heading in your app and tell the AI how to change just that part.' },
  { icon: ImagePlus, title: 'Screenshot to app', text: 'Paste a screenshot or a photo of a paper sketch and get a working app that matches it.' },
  { icon: Mic, title: 'Voice prompts', text: 'Speak your idea in English or Hindi instead of typing it.' },
  { icon: QrCode, title: 'QR code sharing', text: 'Share links come with a QR code, so you can open your app on a phone in a second.' },
  { icon: Zap, title: 'Live streaming preview', text: 'Watch code stream in, then preview on desktop, tablet and phone sizes.' },
  { icon: History, title: 'Undo, redo & history', text: 'Every change is a snapshot. Press Ctrl Z or jump back to any version.' },
  { icon: Link2, title: 'Share links', text: 'The whole app is compressed into a link. No hosting, no sign-up.' },
  { icon: Bug, title: 'Console + AI fix', text: 'See errors from your app and fix them with one click.' },
  { icon: Code2, title: 'Edit the code', text: 'A real code editor sits beside the preview when you want control.' },
  { icon: Download, title: 'Export & backup', text: 'Download any app as one HTML file, or back up all your apps in one click.' },
  { icon: WifiOff, title: 'Works without a key', text: 'The built-in Demo Engine builds from smart templates, offline.' },
];

const FAQ = [
  ['Do I need an API key?', 'No. LP AI, powered by Claude, is built in. You can also use the offline Demo Engine, or add your own key for Claude, Gemini, Groq, DeepSeek or OpenRouter in Settings.'],
  ['Where are my projects and keys stored?', 'Your projects and keys are saved in your browser’s local storage. With LP AI, your prompts and app code go through this site’s server to Claude. With your own key, requests go straight from your browser to that provider.'],
  ['Can generated apps see my API keys?', 'No. Apps run in a sandboxed frame on a separate origin with their own private storage, so they cannot read the builder’s data.'],
  ['What kind of apps can I build?', 'Anything that runs in a single web page: tools, trackers, dashboards, games, landing pages, portfolios, calculators and more.'],
  ['How do I publish my app?', 'Use Share to copy a link that opens the app, or Download to get an HTML file you can upload to Vercel, Netlify or GitHub Pages.'],
];

export default function Landing() {
  const { newApp, openPalette } = useApp();
  const projects = useProjects();
  return (
    <div className="relative overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-transparent bg-background/60 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4">
          <Logo />
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#/" onClick={jump("features")} className="hover:text-foreground">Features</a>
            <a href="#/" onClick={jump("models")} className="hover:text-foreground">Models</a>
            <a href="#/" onClick={jump("templates")} className="hover:text-foreground">Templates</a>
            <a href="#/" onClick={jump("faq")} className="hover:text-foreground">FAQ</a>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={openPalette} aria-label="Command palette" className="hidden sm:inline-flex">
              <Command className="size-4" />
            </Button>
            <ThemeToggle />
            {projects.length > 0 && (
              <Button variant="ghost" asChild className="hidden sm:inline-flex">
                <a href="#/projects">My apps ({projects.length})</a>
              </Button>
            )}
            <Button onClick={() => newApp()} className="gap-1.5">
              Open Studio <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative px-4 pt-20 pb-24">
        <div className="absolute inset-0 -z-10 bg-grid" />
        <div className="absolute left-1/4 top-10 -z-10 size-72 rounded-full bg-indigo-500/25 blur-3xl animate-blob" />
        <div className="absolute right-1/4 top-40 -z-10 size-72 rounded-full bg-fuchsia-500/20 blur-3xl animate-blob" style={{ animationDelay: '-5s' }} />
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <a
            href="#/" onClick={jump("models")}
            className="animate-fade-up inline-flex items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur hover:text-foreground"
          >
            <Sparkles className="size-3.5 text-fuchsia-400" /> Claude, Gemini, Groq, DeepSeek & OpenRouter in one place
          </a>
          <h1 className="animate-fade-up mt-6 text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl" style={{ animationDelay: '.05s' }}>
            Describe it. <span className="text-gradient">Watch it build.</span>
          </h1>
          <p className="animate-fade-up mt-6 max-w-2xl text-lg text-muted-foreground" style={{ animationDelay: '.1s' }}>
            LP App Builder turns a sentence into a working web app in seconds. Chat to refine it, preview on any device, then share it with a link.
          </p>
          <div className="animate-fade-up mt-10 flex w-full justify-center" style={{ animationDelay: '.15s' }}>
            <PromptBox big />
          </div>
        </div>
        <StudioMock />
      </section>

      {/* Models marquee */}
      <section id="models" className="border-y bg-card/30 py-14">
        <p className="text-center text-sm uppercase tracking-widest text-muted-foreground">Bring the model you love</p>
        <div className="relative mt-8 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]">
          <div className="flex w-max animate-marquee gap-4">
            {[...PROVIDERS, ...PROVIDERS, ...PROVIDERS, ...PROVIDERS].map((p, i) => (
              <div key={i} className="flex w-72 shrink-0 items-start gap-3 rounded-xl border bg-card p-4">
                <span className={cn('mt-0.5 size-9 shrink-0 rounded-lg bg-gradient-to-br', p.color)} />
                <div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.tagline}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">A whole studio, <span className="text-gradient">in your browser</span></h2>
          <p className="mt-4 text-muted-foreground">No installs, no accounts, no servers. Everything you need to go from idea to shareable app.</p>
        </div>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="group rounded-2xl border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5">
              <div className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-110">
                <f.icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y bg-card/30 px-4 py-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-3">
          {[
            ['01', 'Describe', 'Type what you want: “a budget tracker with categories in green”.'],
            ['02', 'Refine', 'Chat to change anything: colors, layout, features. Every step is saved.'],
            ['03', 'Ship', 'Copy a share link or download the HTML and host it anywhere.'],
          ].map(([n, t, d]) => (
            <div key={n}>
              <div className="font-mono text-5xl font-bold text-gradient">{n}</div>
              <h3 className="mt-3 text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Templates */}
      <section id="templates" className="mx-auto max-w-7xl px-4 py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Start from a template</h2>
            <p className="mt-2 text-muted-foreground">Fully working apps you can open, remix and make your own.</p>
          </div>
          <Button variant="outline" asChild>
            <a href="#/templates">See all {TEMPLATES.length} <ArrowRight className="size-4" /></a>
          </Button>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.slice(0, 6).map((t) => (
            <button
              key={t.id}
              onClick={() => newApp(undefined, t.id)}
              className="group overflow-hidden rounded-2xl border bg-card text-left transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
            >
              <AppThumb html={t.html()} className="h-48 border-b" />
              <div className="p-4">
                <div className="flex items-center gap-2 font-semibold">
                  <span>{t.emoji}</span> {t.name}
                  <ArrowRight className="ml-auto size-4 opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 pb-24">
        <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Questions</h2>
        <Accordion type="single" collapsible className="mt-10">
          {FAQ.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-left text-base">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA */}
      <section className="px-4 pb-24">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border bg-card px-6 py-16 text-center">
          <div className="absolute inset-0 -z-0 bg-gradient-to-br from-indigo-500/15 via-fuchsia-500/10 to-orange-400/15" />
          <div className="relative flex flex-col items-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">What will you build today?</h2>
            <p className="mt-4 text-muted-foreground">Your next app is one sentence away.</p>
            <div className="mt-8 flex w-full justify-center">
              <PromptBox />
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t px-4 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Logo />
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Laptop className="size-4" /> Runs entirely in your browser · © {new Date().getFullYear()} LP App Builder
          </p>
        </div>
      </footer>
    </div>
  );
}
