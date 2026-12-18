import { memo, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { withRuntime } from '@/lib/runtime';

/** Small, non-interactive scaled thumbnail of an app. */
export const AppThumb = memo(function AppThumb({ html, className, scale = 0.3 }: { html: string; className?: string; scale?: number }) {
  const doc = useMemo(() => withRuntime(html), [html]);
  return (
    <div className={cn('relative overflow-hidden bg-[#0b0d14]', className)}>
      <iframe
        title="App thumbnail"
        srcDoc={doc}
        sandbox="allow-scripts"
        loading="lazy"
        tabIndex={-1}
        aria-hidden
        className="absolute left-0 top-0 origin-top-left pointer-events-none border-0"
        style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})` }}
      />
    </div>
  );
});
