// Compress app code into a URL-safe string so a whole app fits in a share link.
function toB64Url(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(str: string) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const res = new Response(new Blob([data as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodeShare(code: string): Promise<string> {
  const bytes = new TextEncoder().encode(code);
  if (typeof CompressionStream === 'undefined') return 'r' + toB64Url(bytes);
  return 'z' + toB64Url(await pipe(bytes, new CompressionStream('deflate-raw')));
}

export async function decodeShare(token: string): Promise<string> {
  const kind = token[0];
  const bytes = fromB64Url(token.slice(1));
  if (kind === 'z') return new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw')));
  return new TextDecoder().decode(bytes);
}

export function shareUrl(token: string) {
  return `${location.origin}${location.pathname}#/share/${token}`;
}
