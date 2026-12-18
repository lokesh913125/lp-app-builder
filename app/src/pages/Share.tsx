import { useEffect, useState } from 'react';
import { Download, GitFork, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/app/Logo';
import { decodeShare } from '@/lib/share';
import { withRuntime } from '@/lib/runtime';
import { createProject } from '@/lib/storage';
import { downloadFile } from '@/lib/download';
import { navigate } from '@/lib/router';

export default function Share({ token }: { token: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    decodeShare(token).then(setCode).catch(() => setError(true));
  }, [token]);

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <p className="text-5xl">🔗</p>
          <h1 className="mt-4 text-2xl font-semibold">This share link is broken</h1>
          <p className="mt-2 text-muted-foreground">It may have been cut off when copying.</p>
          <Button className="mt-6" onClick={() => navigate('/')}>Go home</Button>
        </div>
      </div>
    );
  }
  if (code === null) {
    return <div className="grid min-h-screen place-items-center"><Loader2 className="size-6 animate-spin text-primary" /></div>;
  }
  const title = code.match(/<title>([^<]*)<\/title>/i)?.[1] || 'Shared app';
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b px-3">
        <Logo withText={false} />
        <span className="truncate text-sm font-medium">{title}</span>
        <span className="hidden sm:inline text-xs text-muted-foreground">· shared with LP App Builder</span>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => downloadFile('app.html', code)}>
            <Download className="size-4" /> <span className="hidden sm:inline">Download</span>
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => {
              const p = createProject({
                name: `${title} (remix)`,
                code,
                history: [{ code, at: Date.now(), label: 'Remixed from a share link' }],
                messages: [{ role: 'assistant', content: 'This is your own copy now. What should we change?', at: Date.now() }],
              });
              navigate(`/studio/${p.id}`);
            }}
          >
            <GitFork className="size-4" /> Remix
          </Button>
        </div>
      </header>
      <iframe title={title} srcDoc={withRuntime(code)} sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads" className="flex-1 border-0 bg-white" />
    </div>
  );
}
