import { FolderKanban, Home, LayoutTemplate, Moon, Plus, Settings, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut,
} from '@/components/ui/command';
import { useProjects } from '@/lib/storage';
import { TEMPLATES } from '@/lib/templates';
import { navigate } from '@/lib/router';
import { useApp } from './AppContext';

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const projects = useProjects();
  const { openSettings, newApp } = useApp();
  const { resolvedTheme, setTheme } = useTheme();
  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Command palette" description="Search apps, templates and actions">
      <CommandInput placeholder="Search apps, templates, actions…" />
      <CommandList>
        <CommandEmpty>No results.</CommandEmpty>
        <CommandGroup heading="Actions">
          <CommandItem onSelect={() => run(() => newApp())}><Plus /> New app<CommandShortcut>N</CommandShortcut></CommandItem>
          <CommandItem onSelect={() => run(() => navigate('/'))}><Home /> Home</CommandItem>
          <CommandItem onSelect={() => run(() => navigate('/projects'))}><FolderKanban /> All projects</CommandItem>
          <CommandItem onSelect={() => run(() => navigate('/templates'))}><LayoutTemplate /> Browse templates</CommandItem>
          <CommandItem onSelect={() => run(openSettings)}><Settings /> AI model settings</CommandItem>
          <CommandItem onSelect={() => run(() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'))}>
            {resolvedTheme === 'dark' ? <Sun /> : <Moon />} Toggle theme
          </CommandItem>
        </CommandGroup>
        {projects.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Your apps">
              {projects.slice(0, 8).map((p) => (
                <CommandItem key={p.id} value={`app ${p.name} ${p.id}`} onSelect={() => run(() => navigate(`/studio/${p.id}`))}>
                  <span>{p.emoji}</span> {p.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
        <CommandSeparator />
        <CommandGroup heading="Start from a template">
          {TEMPLATES.map((t) => (
            <CommandItem key={t.id} value={`template ${t.name}`} onSelect={() => run(() => newApp(undefined, t.id))}>
              <span>{t.emoji}</span> {t.name}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
