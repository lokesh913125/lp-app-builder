import { useEffect, useState } from 'react';
import { Check, CircleAlert, ExternalLink, Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { PROVIDERS, builtinStatus, type BuiltinStatus, modelFor, type AISettings, type ProviderId } from '@/lib/ai';
import { useAISettings } from '@/lib/useAISettings';
import { cn } from '@/lib/utils';


export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [settings, setSettings] = useAISettings();
  const [selected, setSelected] = useState<ProviderId>(settings.provider);
  const [reveal, setReveal] = useState(false);
  const info = PROVIDERS.find((p) => p.id === selected)!;
  const [status, setStatus] = useState<BuiltinStatus | null | 'loading'>('loading');
  useEffect(() => {
    if (open) builtinStatus().then(setStatus);
  }, [open]);
  const builtinReady = status !== 'loading' && !!status?.ready;

  const update = (patch: Partial<AISettings>) => setSettings({ ...settings, ...patch });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>AI models</DialogTitle>
          <DialogDescription>Pick the model that writes your apps. Keys are stored only in this browser.</DialogDescription>
        </DialogHeader>
        <div className="grid sm:grid-cols-[200px_1fr] border-t">
          <div className="border-b sm:border-b-0 sm:border-r p-2 flex sm:flex-col gap-1 overflow-x-auto">
            {PROVIDERS.map((p) => {
              const ready = p.id === 'builtin' ? builtinReady : !p.needsKey || !!settings.keys[p.id];
              return (
                <button
                  key={p.id}
                  onClick={() => setSelected(p.id)}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm whitespace-nowrap transition-colors',
                    selected === p.id ? 'bg-secondary' : 'hover:bg-secondary/60',
                  )}
                >
                  <span className={cn('size-2.5 rounded-full bg-gradient-to-br', p.color)} />
                  <span className="flex-1">{p.name}</span>
                  {settings.provider === p.id ? (
                    <Check className="size-3.5 text-primary" />
                  ) : ready ? (
                    <span className="size-1.5 rounded-full bg-emerald-500" title="Ready" />
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className="p-6 space-y-5">
            <div>
              <h3 className="font-semibold flex items-center gap-2">
                <span className={cn('size-3 rounded-full bg-gradient-to-br', info.color)} /> {info.name}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">{info.tagline}</p>
            </div>

            {info.id === 'builtin' && (
              <div className="space-y-3">
                {status === 'loading' ? (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Checking LP AI…</p>
                ) : status?.ready ? (
                  <p className="flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
                    <Check className="size-4" /> LP AI is online · <span className="font-mono text-xs">{status.model}</span>
                  </p>
                ) : (
                  <p className="flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" />
                    {status ? 'LP AI is not set up on this site yet. Use the Demo Engine or your own key for now.' : 'LP AI is only available on the deployed site. Use the Demo Engine or your own key here.'}
                  </p>
                )}
                {status !== 'loading' && status?.requiresCode && (
                  <div className="space-y-2">
                    <Label htmlFor="code" className="flex items-center gap-1.5"><KeyRound className="size-3.5" /> Access code</Label>
                    <Input
                      id="code"
                      type="password"
                      placeholder="Ask the site owner for the code"
                      value={settings.keys.builtin ?? ''}
                      onChange={(e) => update({ keys: { ...settings.keys, builtin: e.target.value } })}
                      autoComplete="off"
                    />
                  </div>
                )}
              </div>
            )}

            {info.needsKey && (
              <div className="space-y-2">
                <Label htmlFor="key" className="flex items-center gap-1.5"><KeyRound className="size-3.5" /> API key</Label>
                <div className="flex gap-2">
                  <Input
                    id="key"
                    type={reveal ? 'text' : 'password'}
                    placeholder="Paste your key"
                    value={settings.keys[info.id] ?? ''}
                    onChange={(e) => update({ keys: { ...settings.keys, [info.id]: e.target.value } })}
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <Button variant="outline" size="icon" onClick={() => setReveal(!reveal)} aria-label="Show key">
                    {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </Button>
                </div>
                {info.keyUrl && (
                  <a href={info.keyUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                    Get a {info.name} key <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                list={`models-${info.id}`}
                value={modelFor(settings, info.id)}
                onChange={(e) => update({ models: { ...settings.models, [info.id]: e.target.value } })}
                disabled={!info.needsKey || info.id === 'builtin'}
              />
              <datalist id={`models-${info.id}`}>
                {info.models.map((m) => <option key={m} value={m} />)}
              </datalist>
              <div className="flex flex-wrap gap-1.5">
                {info.models.map((m) => (
                  <button
                    key={m}
                    onClick={() => update({ models: { ...settings.models, [info.id]: m } })}
                    className={cn(
                      'rounded-full border px-2.5 py-0.5 text-xs font-mono transition-colors',
                      modelFor(settings, info.id) === m ? 'border-primary text-primary' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-3.5" />
                {info.id === 'builtin'
                  ? 'Your prompts go through this site’s server to Claude.'
                  : info.id === 'demo'
                    ? 'Runs entirely in your browser.'
                    : `Requests go straight from your browser to ${info.name}.`}
              </p>
              <Button
                disabled={(info.needsKey && !settings.keys[info.id]?.trim()) || (info.id === 'builtin' && !builtinReady)}
                onClick={() => {
                  update({ provider: info.id });
                  toast.success(`${info.name} is now your builder model`);
                  onOpenChange(false);
                }}
              >
                {settings.provider === info.id ? 'In use' : 'Use this model'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
