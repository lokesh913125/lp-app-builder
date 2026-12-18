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
var pick=false,box=null,hov=null;
function ensureBox(){if(box)return box;box=document.createElement('div');box.setAttribute('data-lp-box','');box.style.cssText='position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #a855f7;background:rgba(168,85,247,.12);border-radius:4px;transition:all .08s;display:none';
var tag=document.createElement('span');tag.style.cssText='position:absolute;top:-22px;left:-2px;background:#a855f7;color:#fff;font:600 11px/1 system-ui;padding:4px 6px;border-radius:4px;white-space:nowrap';box.appendChild(tag);document.documentElement.appendChild(box);return box}
function label(el){var l=el.tagName.toLowerCase();if(el.id)l+='#'+el.id;if(typeof el.className==='string'&&el.className.trim())l+='.'+el.className.trim().split(/\\s+/).slice(0,2).join('.');return l}
function show(el){var b=ensureBox(),r=el.getBoundingClientRect();b.style.display='block';b.style.left=r.left+'px';b.style.top=r.top+'px';b.style.width=r.width+'px';b.style.height=r.height+'px';b.firstChild.textContent=label(el)}
function valid(el){return el&&el.nodeType===1&&el!==box&&el!==document.documentElement&&el!==document.body}
document.addEventListener('mouseover',function(e){if(!pick||!valid(e.target))return;hov=e.target;show(hov)},true);
document.addEventListener('click',function(e){if(!pick)return;e.preventDefault();e.stopPropagation();var el=valid(e.target)?e.target:null;if(!el)return;
var h=el.outerHTML;if(h.length>1500)h=h.slice(0,1500)+'…';post({t:'picked',label:label(el),html:h,text:(el.textContent||'').trim().slice(0,80)});pick=false;if(box)box.style.display='none';document.documentElement.style.cursor=''},true);
addEventListener('message',function(e){var m=e.data;if(!m||m.__lp!==C)return;if(m.t==='pick'){pick=!!m.on;document.documentElement.style.cursor=pick?'crosshair':'';if(!pick&&box)box.style.display='none'}});
})();</` + `script>`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}\n${shim}`);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => `${m}<head>${shim}</head>`);
  return shim + html;
}

export type RuntimeMessage =
  | { __lp: string; t: 'storage'; data: Record<string, string> }
  | { __lp: string; t: 'console'; level: 'log' | 'info' | 'warn' | 'error'; msg: string }
  | { __lp: string; t: 'picked'; label: string; html: string; text: string };

export const appDataKey = (projectId: string) => `lp.appdata.${projectId}`;

export function loadAppData(projectId: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(appDataKey(projectId)) || '{}');
  } catch {
    return {};
  }
}
