import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { createProject } from '@/lib/storage';
import { navigate } from '@/lib/router';
import { templateById } from '@/lib/templates';
import { AppContext, PENDING_PROMPT_KEY } from './AppContext';
import { SettingsDialog } from './SettingsDialog';
import { CommandPalette } from './CommandPalette';


export function Providers({ children }: { children: ReactNode }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const newApp = useCallback((prompt?: string, templateId?: string) => {
    const t = templateId ? templateById(templateId) : undefined;
    const project = createProject(
      t
        ? {
            name: t.name,
            emoji: t.emoji,
            code: t.html(),
            history: [{ code: t.html(), at: Date.now(), label: `Started from ${t.name}` }],
            messages: [{ role: 'assistant', content: `Started from the ${t.name} template. Tell me what to change!`, at: Date.now() }],
          }
        : {},
    );
    if (prompt) sessionStorage.setItem(PENDING_PROMPT_KEY, prompt);
    navigate(`/studio/${project.id}`);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} storageKey="lp.theme">
      <TooltipProvider delayDuration={200}>
        <AppContext.Provider value={{ openSettings: () => setSettingsOpen(true), openPalette: () => setPaletteOpen(true), newApp }}>
          {children}
          <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
          <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
          <Toaster position="bottom-right" richColors />
        </AppContext.Provider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
