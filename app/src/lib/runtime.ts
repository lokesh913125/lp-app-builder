/**
 * Generated apps run in a sandboxed iframe without same-origin access, so they
 * can't touch the builder's own storage (where API keys live). This shim gives
 * them a working localStorage that is mirrored to the parent per project, and
 * forwards console output / errors to the Studio console.
 */
export function withRuntime(html: string, opts: { channel?: string; data?: Record<string, string> } = {}) {
  const channel = JSON.stringify(opts.channel ?? '');
  const data = JSON.stringify(opts.data ?? {}).replace(/</g, '\\u003c');
  const shim = `<script>(function(){var C=${channel},D=${data};
function post(m){if(C)try{parent.postMessage(Object.assign({__lp:C},m),'*')}catch(e){}}
var S={getItem:function(k){return Object.prototype.hasOwnProperty.call(D,k)?D[k]:null},setItem:function(k,v){D[k]=String(v);post({t:'storage',data:D})},
removeItem:function(k){delete D[k];post({t:'storage',data:D})},clear:function(){D={};post({t:'storage',data:D})},key:function(i){return Object.keys(D)[i]||null},get length(){return Object.keys(D).length}};
try{Object.defineProperty(window,'localStorage',{value:S,configurable:true})}catch(e){}
try{Object.defineProperty(window,'sessionStorage',{value:S,configurable:true})}catch(e){}
function fmt(a){return Array.prototype.map.call(a,function(x){try{return typeof x==='string'?x:x instanceof Error?x.message:JSON.stringify(x)}catch(e){return String(x)}}).join(' ')}
['log','info','warn','error'].forEach(function(l){var o=console[l];console[l]=function(){post({t:'console',level:l,msg:fmt(arguments)});return o.apply(console,arguments)}});
addEventListener('error',function(e){post({t:'console',level:'error',msg:(e.message||'Error')+(e.lineno?' (line '+e.lineno+')':'')})});
addEventListener('unhandledrejection',function(e){post({t:'console',level:'error',msg:'Unhandled promise: '+fmt([e.reason])})});
})();</` + `script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}\n${shim}`);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => `${m}<head>${shim}</head>`);
  return shim + html;
}

export type RuntimeMessage =
  | { __lp: string; t: 'storage'; data: Record<string, string> }
  | { __lp: string; t: 'console'; level: 'log' | 'info' | 'warn' | 'error'; msg: string };

export const appDataKey = (projectId: string) => `lp.appdata.${projectId}`;

export function loadAppData(projectId: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(appDataKey(projectId)) || '{}');
  } catch {
    return {};
  }
}
