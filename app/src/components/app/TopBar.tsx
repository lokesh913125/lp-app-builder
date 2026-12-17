import { Command, FolderKanban, LayoutTemplate, Plus, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { useApp } from './AppContext';

export function TopBar({ active, children }: { active?: 'projects' | 'templates'; children?: React.ReactNode }) {
  const { openSettings, openPalette, newApp } = useApp();
  const link = (href: string, label: string, Icon: typeof FolderKanban, key: string) => (
    <a
      href={href}
      className={cn(
        'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
        active === key ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      <Icon className="size-4" />
      <span className="hidden sm:inline">{label}</span>
    </a>
  );
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
        <Logo />
        <nav className="ml-4 flex items-center gap-1">
          {link('#/projects', 'Projects', FolderKanban, 'projects')}
          {link('#/templates', 'Templates', LayoutTemplate, 'templates')}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {children}
          <Button variant="outline" size="sm" className="hidden md:flex gap-2 text-muted-foreground" onClick={openPalette}>
            <Command className="size-3.5" /> Search <Kbd>Ctrl K</Kbd>
          </Button>
          <ThemeToggle />
          <Button variant="ghost" size="icon" aria-label="Settings" onClick={openSettings}>
            <Settings className="size-4" />
          </Button>
          <Button size="sm" onClick={() => newApp()} className="gap-1.5">
            <Plus className="size-4" /> New app
          </Button>
        </div>
      </div>
    </header>
  );
}
