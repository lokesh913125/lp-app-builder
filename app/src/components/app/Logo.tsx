import { cn } from '@/lib/utils';

export function Logo({ className, withText = true }: { className?: string; withText?: boolean }) {
  return (
    <a href="#/" className={cn('flex items-center gap-2.5 group', className)} aria-label="LP App Builder home">
      <span className="relative grid size-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-orange-400 shadow-lg shadow-fuchsia-500/20 transition-transform group-hover:rotate-6">
        <svg viewBox="0 0 24 24" className="size-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 17l6-6-6-6" />
          <path d="M12 19h8" />
        </svg>
      </span>
      {withText && (
        <span className="font-semibold tracking-tight whitespace-nowrap">
          LP <span className="text-muted-foreground font-medium">App Builder</span>
        </span>
      )}
    </a>
  );
}
