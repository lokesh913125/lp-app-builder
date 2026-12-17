import { useMemo, useState } from 'react';
import { ArchiveRestore, Copy, Download, HardDriveDownload, MoreHorizontal, Plus, Search, Star, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TopBar } from '@/components/app/TopBar';
import { AppThumb } from '@/components/app/AppPreview';
import { useApp } from '@/components/app/AppContext';
import { createProject, deleteProject, duplicateProject, listProjects, saveProject, useProjects, type Project } from '@/lib/storage';
import { downloadFile, slugify } from '@/lib/download';
import { appDataKey } from '@/lib/runtime';
import { navigate } from '@/lib/router';
import { cn } from '@/lib/utils';

export default function Projects() {
  const projects = useProjects();
  const { newApp } = useApp();
  const [q, setQ] = useState('');
  const [onlyStarred, setOnlyStarred] = useState(false);
  const shown = useMemo(
    () =>
      projects
        .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
        .filter((p) => !onlyStarred || p.starred)
        .sort((a, b) => Number(b.starred) - Number(a.starred)),
    [projects, q, onlyStarred],
  );

  const importFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.html,.htm,text/html';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const code = await file.text();
      const p = createProject({
        name: file.name.replace(/\.html?$/i, ''),
        code,
        history: [{ code, at: Date.now(), label: `Imported ${file.name}` }],
        messages: [{ role: 'assistant', content: `Imported ${file.name}. What would you like to change?`, at: Date.now() }],
      });
      navigate(`/studio/${p.id}`);
    };
    input.click();
  };

  const backup = () => {
    const all = listProjects();
    const data = { app: 'lp-app-builder', version: 2, exportedAt: new Date().toISOString(), projects: all };
    downloadFile(`lp-app-builder-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data), 'application/json');
    toast.success(`Backed up ${all.length} app${all.length === 1 ? '' : 's'}`);
  };

  const restore = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        const list: Project[] = Array.isArray(data) ? data : data.projects;
        if (!Array.isArray(list)) throw new Error();
        let n = 0;
        for (const p of list) {
          if (!p || typeof p.id !== 'string' || typeof p.code !== 'string') continue;
          const defaults = { emoji: '📦', name: 'Restored app', messages: [], history: [], starred: false, createdAt: Date.now(), updatedAt: Date.now() };
          saveProject({ ...defaults, ...p } as Project);
          n++;
        }
        toast.success(`Restored ${n} app${n === 1 ? '' : 's'}`);
      } catch {
        toast.error('That file is not an LP App Builder backup.');
      }
    };
    input.click();
  };

  return (
    <div className="min-h-screen">
      <TopBar active="projects" />
      <main className="mx-auto max-w-7xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My apps</h1>
            <p className="mt-1 text-muted-foreground">{projects.length} app{projects.length === 1 ? '' : 's'} saved in this browser</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps" className="w-56 pl-8" aria-label="Search apps" />
            </div>
            <Button variant={onlyStarred ? 'secondary' : 'outline'} onClick={() => setOnlyStarred(!onlyStarred)} className="gap-1.5">
              <Star className={cn('size-4', onlyStarred && 'fill-yellow-400 text-yellow-400')} /> Starred
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-1.5">
                  <HardDriveDownload className="size-4" /> Backup
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={importFile}><Upload /> Import HTML file</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={backup} disabled={!projects.length}><Download /> Back up all apps (.json)</DropdownMenuItem>
                <DropdownMenuItem onClick={restore}><ArchiveRestore /> Restore from backup</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <button
            onClick={() => newApp()}
            className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
          >
            <span className="grid size-12 place-items-center rounded-full bg-secondary"><Plus className="size-5" /></span>
            Create new app
          </button>
          {shown.map((p) => (
            <div key={p.id} className="group overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-0.5 hover:shadow-xl">
              <a href={`#/studio/${p.id}`} className="block">
                {p.code ? (
                  <AppThumb html={p.code} className="h-44 border-b" scale={0.28} />
                ) : (
                  <div className="grid h-44 place-items-center border-b bg-secondary text-5xl">{p.emoji}</div>
                )}
              </a>
              <div className="flex items-center gap-2 p-3">
                <a href={`#/studio/${p.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.emoji} {p.name}</p>
                  <p className="text-xs text-muted-foreground">Edited {new Date(p.updatedAt).toLocaleString()}</p>
                </a>
                <button onClick={() => saveProject({ ...p, starred: !p.starred })} aria-label="Star" className="p-1">
                  <Star className={cn('size-4', p.starred ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground')} />
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="More"><MoreHorizontal className="size-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => { duplicateProject(p.id); toast.success('App duplicated'); }}>
                      <Copy /> Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={!p.code} onClick={() => downloadFile(`${slugify(p.name)}.html`, p.code)}>
                      <Download /> Download HTML
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => {
                        deleteProject(p.id);
                        const timer = setTimeout(() => localStorage.removeItem(appDataKey(p.id)), 8000);
                        toast(`Deleted “${p.name}”`, {
                          duration: 8000,
                          action: { label: 'Undo', onClick: () => { clearTimeout(timer); saveProject(p); } },
                        });
                      }}
                    >
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
        {projects.length > 0 && shown.length === 0 && <p className="mt-10 text-center text-muted-foreground">No apps match your search.</p>}
      </main>
    </div>
  );
}
