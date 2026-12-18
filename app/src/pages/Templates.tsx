import { useState } from 'react';
import { ArrowRight, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TopBar } from '@/components/app/TopBar';
import { AppThumb } from '@/components/app/AppPreview';
import { useApp } from '@/components/app/AppContext';
import { TEMPLATES, type Template } from '@/lib/templates';
import { withRuntime } from '@/lib/runtime';
import { cn } from '@/lib/utils';

const CATEGORIES = ['All', ...Array.from(new Set(TEMPLATES.map((t) => t.category)))];

export default function Templates() {
  const { newApp } = useApp();
  const [cat, setCat] = useState('All');
  const [preview, setPreview] = useState<Template | null>(null);
  const shown = TEMPLATES.filter((t) => cat === 'All' || t.category === cat);
  return (
    <div className="min-h-screen">
      <TopBar active="templates" />
      <main className="mx-auto max-w-7xl px-4 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
        <p className="mt-1 text-muted-foreground">Working apps to start from. Open one, then chat to make it yours.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn('rounded-full border px-3 py-1 text-sm', cat === c ? 'border-primary bg-primary/10 text-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => (
            <div key={t.id} className="group overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-0.5 hover:shadow-xl">
              <AppThumb html={t.html()} className="h-52 border-b" />
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{t.emoji}</span>
                  <h3 className="font-semibold">{t.name}</h3>
                  <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{t.category}</span>
                </div>
                <p className="mt-1.5 text-sm text-muted-foreground">{t.description}</p>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setPreview(t)}>
                    <Eye className="size-4" /> Try it
                  </Button>
                  <Button size="sm" className="gap-1.5" onClick={() => newApp(undefined, t.id)}>
                    Use template <ArrowRight className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-5xl p-0 overflow-hidden gap-0">
          <DialogHeader className="flex-row items-center gap-3 border-b px-5 py-3 space-y-0">
            <div className="flex-1">
              <DialogTitle>{preview?.emoji} {preview?.name}</DialogTitle>
              <DialogDescription>{preview?.description}</DialogDescription>
            </div>
            <Button size="sm" className="mr-8" onClick={() => preview && newApp(undefined, preview.id)}>Use template</Button>
          </DialogHeader>
          {preview && (
            <iframe title={preview.name} srcDoc={withRuntime(preview.html())} sandbox="allow-scripts allow-forms allow-modals allow-downloads" className="h-[70vh] w-full border-0" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
