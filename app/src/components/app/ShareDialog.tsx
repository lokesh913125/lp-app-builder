import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { encodeShare, shareUrl } from '@/lib/share';

export function ShareDialog({ code, name, open, onOpenChange }: { code: string; name: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [url, setUrl] = useState('');
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      const link = shareUrl(await encodeShare(code));
      if (!alive) return;
      setUrl(link);
      setCopied(false);
      // Very long links don't fit a QR code; offer the link only.
      setQr(link.length < 2900 ? await QRCode.toDataURL(link, { margin: 1, width: 240, errorCorrectionLevel: 'L' }).catch(() => '') : '');
    })();
    return () => {
      alive = false;
    };
  }, [open, code]);

  const copy = async () => {
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share “{name}”</DialogTitle>
          <DialogDescription>The whole app lives inside this link. Anyone who opens it can use it or remix their own copy.</DialogDescription>
        </DialogHeader>
        {!url ? (
          <div className="grid h-40 place-items-center"><Loader2 className="size-5 animate-spin text-primary" /></div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Share link" className="font-mono text-xs" />
              <Button onClick={copy} className="gap-1.5 shrink-0">
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            {qr ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border bg-white p-4">
                <img src={qr} alt="QR code for the share link" className="size-52" />
                <p className="text-xs text-neutral-500">Scan to open on your phone</p>
              </div>
            ) : (
              <p className="rounded-lg bg-secondary p-3 text-xs text-muted-foreground">This app is too big for a QR code, but the link works fine.</p>
            )}
            <Button variant="outline" asChild className="w-full gap-1.5">
              <a href={url} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Open link</a>
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
