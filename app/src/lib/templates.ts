export type Template = {
  id: string;
  name: string;
  emoji: string;
  category: 'Productivity' | 'Finance' | 'Fun' | 'Marketing' | 'Utility';
  description: string;
  keywords: string[];
  accent: string;
  html: (title?: string) => string;
};

const base = (title: string, accent: string, css: string, body: string, js: string) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<style>
:root{--accent:${accent};--bg:#0b0d14;--card:#141826;--card2:#1b2033;--text:#eef1f8;--muted:#8b93a7;--line:#262c40;--radius:16px}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--text);min-height:100vh;line-height:1.5}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer;border:0;background:var(--accent);color:#fff;padding:.6rem 1rem;border-radius:12px;font-weight:600;transition:transform .15s,filter .15s}
button:hover{filter:brightness(1.1)}button:active{transform:scale(.97)}
button.ghost{background:var(--card2);color:var(--text)}
input,select,textarea{background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:.6rem .8rem;outline:none;width:100%}
input:focus,select:focus,textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent)}
.wrap{max-width:720px;margin:0 auto;padding:2rem 1.25rem}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:1.25rem}
h1{font-size:1.9rem;letter-spacing:-.02em}
.muted{color:var(--muted)}
.row{display:flex;gap:.6rem;align-items:center}
.pill{font-size:.75rem;padding:.15rem .55rem;border-radius:999px;background:var(--card2);color:var(--muted)}
.grad{background:linear-gradient(135deg,var(--accent),#ff6b9d);-webkit-background-clip:text;background-clip:text;color:transparent}
${css}
</style>
</head>
<body>
${body}
<script>
${js}
</script>
</body>
</html>`;

export const TEMPLATES: Template[] = [
  {
    id: 'todo',
    name: 'Task Manager',
    emoji: '✅',
    category: 'Productivity',
    description: 'Tasks with priorities, filters, progress bar and local saving.',
    keywords: ['todo', 'task', 'to-do', 'checklist', 'kaam', 'list'],
    accent: '#6366f1',
    html: (title = 'Task Manager') =>
      base(
        title,
        '#6366f1',
        `.task{display:flex;align-items:center;gap:.75rem;padding:.8rem 1rem;border-radius:12px;background:var(--card2);margin-top:.5rem;animation:in .25s ease}
.task.done span.t{text-decoration:line-through;color:var(--muted)}
.task span.t{flex:1}.dot{width:10px;height:10px;border-radius:50%}
.x{background:transparent;color:var(--muted);padding:.2rem .5rem}.x:hover{color:#f87171}
.bar{height:8px;border-radius:99px;background:var(--card2);overflow:hidden}.bar i{display:block;height:100%;background:var(--accent);transition:width .3s}
.filters button{background:transparent;color:var(--muted);padding:.35rem .8rem}.filters button.on{background:var(--card2);color:var(--text)}
input[type=checkbox]{width:20px;height:20px;accent-color:var(--accent)}
@keyframes in{from{opacity:0;transform:translateY(6px)}}`,
        `<div class="wrap">
  <h1 class="grad">${title}</h1><p class="muted" id="sub">Stay on top of your day.</p>
  <div class="card" style="margin-top:1.25rem">
    <form id="f" class="row"><input id="i" placeholder="What needs doing?" aria-label="New task" />
      <select id="p" style="width:auto"><option value="low">Low</option><option value="med" selected>Medium</option><option value="high">High</option></select>
      <button>Add</button></form>
    <div class="row" style="justify-content:space-between;margin-top:1rem">
      <div class="filters row"><button data-f="all" class="on">All</button><button data-f="open">Open</button><button data-f="done">Done</button></div>
      <button class="ghost" id="clear">Clear done</button></div>
    <div class="bar" style="margin-top:1rem"><i id="prog" style="width:0"></i></div>
    <div id="list"></div><p id="empty" class="muted" style="text-align:center;padding:2rem 0">🎉 Nothing here. Add your first task!</p>
  </div></div>`,
        `const K='lp-todo';let tasks=JSON.parse(localStorage.getItem(K)||'[]'),filter='all';
const colors={low:'#22c55e',med:'#f59e0b',high:'#ef4444'};
const save=()=>{localStorage.setItem(K,JSON.stringify(tasks));render()};
function render(){const list=document.getElementById('list');list.innerHTML='';
const shown=tasks.filter(t=>filter==='all'||(filter==='done'?t.done:!t.done));
shown.forEach(t=>{const d=document.createElement('div');d.className='task'+(t.done?' done':'');
d.innerHTML='<input type="checkbox" '+(t.done?'checked':'')+' aria-label="Done"><span class="dot" style="background:'+colors[t.p]+'"></span><span class="t"></span><button class="x" aria-label="Delete">✕</button>';
d.querySelector('.t').textContent=t.text;d.querySelector('input').onchange=()=>{t.done=!t.done;save()};
d.querySelector('.x').onclick=()=>{tasks=tasks.filter(x=>x!==t);save()};list.appendChild(d)});
document.getElementById('empty').style.display=shown.length?'none':'block';
const done=tasks.filter(t=>t.done).length;document.getElementById('prog').style.width=(tasks.length?done/tasks.length*100:0)+'%';
document.getElementById('sub').textContent=tasks.length?done+' of '+tasks.length+' done':'Stay on top of your day.'}
document.getElementById('f').onsubmit=e=>{e.preventDefault();const i=document.getElementById('i');if(!i.value.trim())return;
tasks.unshift({text:i.value.trim(),p:document.getElementById('p').value,done:false});i.value='';save()};
document.querySelectorAll('.filters button').forEach(b=>b.onclick=()=>{filter=b.dataset.f;document.querySelectorAll('.filters button').forEach(x=>x.classList.toggle('on',x===b));render()});
document.getElementById('clear').onclick=()=>{tasks=tasks.filter(t=>!t.done);save()};render();`,
      ),
  },
  {
    id: 'pomodoro',
    name: 'Focus Timer',
    emoji: '⏱️',
    category: 'Productivity',
    description: 'Pomodoro timer with animated ring, modes and session count.',
    keywords: ['pomodoro', 'timer', 'focus', 'study', 'countdown', 'clock'],
    accent: '#f43f5e',
    html: (title = 'Focus Timer') =>
      base(
        title,
        '#f43f5e',
        `.center{display:flex;flex-direction:column;align-items:center;gap:1.5rem;text-align:center}
.ring{position:relative;width:260px;height:260px}.ring svg{transform:rotate(-90deg)}
.time{position:absolute;inset:0;display:grid;place-items:center;font-size:3.5rem;font-weight:800;font-variant-numeric:tabular-nums}
.modes button{background:transparent;color:var(--muted)}.modes button.on{background:var(--card2);color:var(--text)}`,
        `<div class="wrap center"><h1 class="grad">${title}</h1>
  <div class="modes row"><button data-m="25" class="on">Focus</button><button data-m="5">Short break</button><button data-m="15">Long break</button></div>
  <div class="ring"><svg width="260" height="260"><circle cx="130" cy="130" r="115" stroke="var(--card2)" stroke-width="14" fill="none"/>
  <circle id="arc" cx="130" cy="130" r="115" stroke="var(--accent)" stroke-width="14" fill="none" stroke-linecap="round" stroke-dasharray="722.6" stroke-dashoffset="0" style="transition:stroke-dashoffset 1s linear"/></svg>
  <div class="time" id="t">25:00</div></div>
  <div class="row"><button id="go" style="min-width:120px">Start</button><button class="ghost" id="reset">Reset</button></div>
  <p class="muted">Sessions completed today: <b id="n">0</b></p></div>`,
        `let total=1500,left=1500,timer=null;const K='lp-pomo-'+new Date().toDateString();let n=+localStorage.getItem(K)||0;
const $=id=>document.getElementById(id);$('n').textContent=n;
function draw(){$('t').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');$('arc').style.strokeDashoffset=722.6*(1-left/total);document.title=$('t').textContent+' · Focus'}
function beep(){try{const c=new AudioContext(),o=c.createOscillator();o.connect(c.destination);o.frequency.value=880;o.start();o.stop(c.currentTime+.4)}catch(e){}}
function tick(){left--;draw();if(left<=0){clearInterval(timer);timer=null;$('go').textContent='Start';beep();if(total===1500){n++;localStorage.setItem(K,n);$('n').textContent=n}left=total;draw()}}
$('go').onclick=()=>{if(timer){clearInterval(timer);timer=null;$('go').textContent='Resume'}else{timer=setInterval(tick,1000);$('go').textContent='Pause'}};
$('reset').onclick=()=>{clearInterval(timer);timer=null;left=total;$('go').textContent='Start';draw()};
document.querySelectorAll('.modes button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.modes button').forEach(x=>x.classList.toggle('on',x===b));total=left=b.dataset.m*60;clearInterval(timer);timer=null;$('go').textContent='Start';draw()});draw();`,
      ),
  },
  {
    id: 'expense',
    name: 'Expense Tracker',
    emoji: '💸',
    category: 'Finance',
    description: 'Track income and spending by category with live charts.',
    keywords: ['expense', 'budget', 'money', 'finance', 'spending', 'kharcha', 'paisa', 'wallet'],
    accent: '#10b981',
    html: (title = 'Expense Tracker') =>
      base(
        title,
        '#10b981',
        `.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem;margin:1.25rem 0}
.stats .card b{display:block;font-size:1.4rem;margin-top:.2rem}
.tx{display:flex;justify-content:space-between;padding:.7rem 0;border-bottom:1px solid var(--line)}
.bars div{display:flex;align-items:center;gap:.6rem;margin:.4rem 0;font-size:.85rem}.bars span{width:90px}
.bars i{height:10px;border-radius:99px;background:var(--accent);transition:width .4s}
form{display:grid;grid-template-columns:2fr 1fr 1fr auto;gap:.5rem}@media(max-width:600px){form{grid-template-columns:1fr 1fr}.stats{grid-template-columns:1fr}}`,
        `<div class="wrap"><h1 class="grad">${title}</h1><p class="muted">Know where your money goes.</p>
<div class="stats"><div class="card"><span class="muted">Balance</span><b id="bal">₹0</b></div><div class="card"><span class="muted">Income</span><b id="inc" style="color:#22c55e">₹0</b></div><div class="card"><span class="muted">Expenses</span><b id="exp" style="color:#f87171">₹0</b></div></div>
<div class="card"><form id="f"><input id="d" placeholder="Description" required aria-label="Description"/><input id="a" type="number" step="0.01" placeholder="Amount (- for expense)" required aria-label="Amount"/>
<select id="c"><option>Food</option><option>Transport</option><option>Shopping</option><option>Bills</option><option>Fun</option><option>Salary</option><option>Other</option></select><button>Add</button></form></div>
<div class="card" style="margin-top:1rem"><h3>Spending by category</h3><div class="bars" id="bars"></div></div>
<div class="card" style="margin-top:1rem"><h3>Transactions</h3><div id="list"></div></div></div>`,
        `const K='lp-exp';let tx=JSON.parse(localStorage.getItem(K)||'[{"d":"Salary","a":50000,"c":"Salary"},{"d":"Groceries","a":-2400,"c":"Food"},{"d":"Metro card","a":-500,"c":"Transport"}]');
const f=n=>'₹'+Math.abs(n).toLocaleString('en-IN',{maximumFractionDigits:2});const $=id=>document.getElementById(id);
function render(){localStorage.setItem(K,JSON.stringify(tx));const inc=tx.filter(t=>t.a>0).reduce((s,t)=>s+t.a,0),exp=tx.filter(t=>t.a<0).reduce((s,t)=>s+t.a,0);
$('bal').textContent=(inc+exp<0?'-':'')+f(inc+exp);$('inc').textContent=f(inc);$('exp').textContent=f(exp);
const cats={};tx.filter(t=>t.a<0).forEach(t=>cats[t.c]=(cats[t.c]||0)-t.a);const max=Math.max(1,...Object.values(cats));
$('bars').innerHTML=Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([c,v])=>'<div><span>'+c+'</span><i style="width:'+(v/max*60)+'%"></i><span class="muted">'+f(v)+'</span></div>').join('')||'<p class="muted">No expenses yet.</p>';
$('list').innerHTML='';tx.slice().reverse().forEach((t,i)=>{const r=document.createElement('div');r.className='tx';r.innerHTML='<div><b></b><div class="pill"></div></div><div class="row"><b style="color:'+(t.a<0?'#f87171':'#22c55e')+'">'+(t.a<0?'-':'+')+f(t.a)+'</b><button class="ghost" aria-label="Delete">✕</button></div>';
r.querySelector('b').textContent=t.d;r.querySelector('.pill').textContent=t.c;r.querySelector('button').onclick=()=>{tx.splice(tx.length-1-i,1);render()};$('list').appendChild(r)})}
$('f').onsubmit=e=>{e.preventDefault();tx.push({d:$('d').value,a:+$('a').value,c:$('c').value});e.target.reset();render()};render();`,
      ),
  },
  {
    id: 'notes',
    name: 'Notes',
    emoji: '📝',
    category: 'Productivity',
    description: 'Fast notes with search, pinning, colors and autosave.',
    keywords: ['note', 'notes', 'journal', 'diary', 'memo', 'writing'],
    accent: '#f59e0b',
    html: (title = 'Notes') =>
      base(
        title,
        '#f59e0b',
        `.wrap{max-width:1000px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:1rem;margin-top:1.25rem}
.note{border-radius:var(--radius);padding:1rem;min-height:150px;display:flex;flex-direction:column;gap:.5rem;border:1px solid var(--line);animation:in .25s}
.note textarea{background:transparent;border:0;resize:none;flex:1;padding:0;min-height:90px}.note textarea:focus{box-shadow:none}
.note .row button{background:transparent;color:var(--muted);padding:.2rem .4rem}@keyframes in{from{opacity:0;transform:scale(.96)}}`,
        `<div class="wrap"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><h1 class="grad">${title}</h1>
<div class="row" style="flex:1;max-width:420px"><input id="q" placeholder="Search notes…" aria-label="Search"/><button id="add">+ New</button></div></div><div class="grid" id="g"></div></div>`,
        `const K='lp-notes',C=['#1e2235','#2a1f3d','#1f3a32','#3a2a1f','#1f2f3a'];let notes=JSON.parse(localStorage.getItem(K)||'[{"t":"Welcome! Click to edit this note. 📌 Pin important ones.","c":0,"p":true}]');
const save=()=>localStorage.setItem(K,JSON.stringify(notes));
function render(){const q=document.getElementById('q').value.toLowerCase(),g=document.getElementById('g');g.innerHTML='';
notes.map((n,i)=>({n,i})).filter(({n})=>n.t.toLowerCase().includes(q)).sort((a,b)=>b.n.p-a.n.p).forEach(({n,i})=>{const d=document.createElement('div');d.className='note';d.style.background=C[n.c];
d.innerHTML='<textarea aria-label="Note"></textarea><div class="row" style="justify-content:space-between"><span class="muted" style="font-size:.75rem">'+n.t.length+' chars</span><div><button title="Pin">'+(n.p?'📌':'📍')+'</button><button title="Color">🎨</button><button title="Delete">🗑️</button></div></div>';
const ta=d.querySelector('textarea');ta.value=n.t;ta.oninput=()=>{n.t=ta.value;save()};const [p,c,x]=d.querySelectorAll('.row button');
p.onclick=()=>{n.p=!n.p;save();render()};c.onclick=()=>{n.c=(n.c+1)%C.length;save();render()};x.onclick=()=>{notes.splice(i,1);save();render()};g.appendChild(d)})}
document.getElementById('add').onclick=()=>{notes.unshift({t:'',c:Math.floor(Math.random()*C.length),p:false});save();render();document.querySelector('.note textarea').focus()};
document.getElementById('q').oninput=render;render();`,
      ),
  },
  {
    id: 'calculator',
    name: 'Calculator',
    emoji: '🧮',
    category: 'Utility',
    description: 'Clean calculator with keyboard support and history.',
    keywords: ['calculator', 'calc', 'math', 'calculate', 'hisab'],
    accent: '#8b5cf6',
    html: (title = 'Calculator') =>
      base(
        title,
        '#8b5cf6',
        `body{display:grid;place-items:center}.calc{width:min(340px,92vw)}
.screen{text-align:right;padding:1rem .5rem}.screen .h{color:var(--muted);min-height:1.4rem;font-size:.9rem}.screen .v{font-size:2.6rem;font-weight:700;overflow-x:auto;white-space:nowrap}
.keys{display:grid;grid-template-columns:repeat(4,1fr);gap:.6rem}.keys button{padding:1.1rem 0;font-size:1.2rem;background:var(--card2);color:var(--text)}
.keys button.op{background:color-mix(in srgb,var(--accent) 25%,var(--card2));color:var(--accent)}.keys button.eq{background:var(--accent);color:#fff}.keys .z{grid-column:span 2}`,
        `<div class="calc card"><h1 class="grad" style="font-size:1.1rem">${title}</h1><div class="screen"><div class="h" id="h"></div><div class="v" id="v">0</div></div>
<div class="keys"><button class="op" data-k="C">C</button><button class="op" data-k="±">±</button><button class="op" data-k="%">%</button><button class="op" data-k="/">÷</button>
<button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button class="op" data-k="*">×</button>
<button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button class="op" data-k="-">−</button>
<button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button class="op" data-k="+">+</button>
<button class="z" data-k="0">0</button><button data-k=".">.</button><button class="eq" data-k="=">=</button></div></div>`,
        `let cur='0',prev=null,op=null,fresh=false;const v=document.getElementById('v'),h=document.getElementById('h');
const calc=(a,b,o)=>({'+':a+b,'-':a-b,'*':a*b,'/':b===0?NaN:a/b})[o];
function press(k){if(/[0-9]/.test(k)){cur=(cur==='0'||fresh)?k:cur+k;fresh=false}else if(k==='.'){if(fresh){cur='0';fresh=false}if(!cur.includes('.'))cur+='.'}
else if(k==='C'){cur='0';prev=null;op=null;h.textContent=''}else if(k==='±'){cur=String(-cur)}else if(k==='%'){cur=String(cur/100)}
else if('+-*/'.includes(k)){if(op&&!fresh)cur=String(calc(prev,+cur,op));prev=+cur;op=k;fresh=true;h.textContent=cur+' '+k}
else if(k==='='&&op){const r=calc(prev,+cur,op);h.textContent=prev+' '+op+' '+cur+' =';cur=String(+r.toPrecision(12));op=null;fresh=true}
v.textContent=cur==='NaN'?'Error':cur}
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>press(b.dataset.k));
addEventListener('keydown',e=>{const m={Enter:'=',Escape:'C',Backspace:'C'};const k=m[e.key]||e.key;if(/^[0-9.+\\-*/=C%]$/.test(k))press(k)});`,
      ),
  },
  {
    id: 'landing',
    name: 'Startup Landing',
    emoji: '🚀',
    category: 'Marketing',
    description: 'Hero, features, pricing and waitlist form for a product.',
    keywords: ['landing', 'website', 'startup', 'product', 'saas', 'business', 'homepage', 'marketing'],
    accent: '#3b82f6',
    html: (title = 'Nova') =>
      base(
        title,
        '#3b82f6',
        `nav{display:flex;justify-content:space-between;align-items:center;padding:1.25rem 5vw}nav b{font-size:1.2rem}
.hero{text-align:center;padding:6rem 1.5rem 4rem;background:radial-gradient(ellipse at top,color-mix(in srgb,var(--accent) 30%,transparent),transparent 60%)}
.hero h1{font-size:clamp(2.2rem,6vw,4rem);max-width:820px;margin:1rem auto}.hero p{max-width:560px;margin:0 auto 2rem;font-size:1.1rem}
section{padding:4rem 5vw;max-width:1100px;margin:0 auto}.feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1rem}
.feat .card div{font-size:1.8rem}.price{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem}
.price .card.pop{border-color:var(--accent);box-shadow:0 0 40px color-mix(in srgb,var(--accent) 30%,transparent)}.price h2{font-size:2.2rem}
.price ul{list-style:none;margin:1rem 0;display:grid;gap:.4rem}footer{text-align:center;padding:3rem;color:var(--muted)}
#wl{display:flex;gap:.5rem;max-width:440px;margin:0 auto}`,
        `<nav><b class="grad">${title}</b><div class="row"><a href="#features" class="muted">Features</a><a href="#pricing" class="muted">Pricing</a><button onclick="document.getElementById('email').focus()">Join</button></div></nav>
<div class="hero"><span class="pill">✨ Now in public beta</span><h1>Ship your ideas <span class="grad">10× faster</span> with ${title}</h1>
<p class="muted">The all-in-one workspace that turns rough ideas into polished products. No setup, no friction.</p>
<form id="wl"><input id="email" type="email" required placeholder="you@company.com" aria-label="Email"/><button>Get early access</button></form><p id="ok" class="muted" style="margin-top:1rem"></p></div>
<section id="features"><h2 style="text-align:center;margin-bottom:2rem">Everything you need</h2><div class="feat">
<div class="card"><div>⚡</div><h3>Instant setup</h3><p class="muted">Go from zero to live in under a minute.</p></div>
<div class="card"><div>🔒</div><h3>Secure by default</h3><p class="muted">Encryption and access control built in.</p></div>
<div class="card"><div>📈</div><h3>Real-time insights</h3><p class="muted">Dashboards that update as you work.</p></div>
<div class="card"><div>🤝</div><h3>Team friendly</h3><p class="muted">Invite your team and collaborate live.</p></div></div></section>
<section id="pricing"><h2 style="text-align:center;margin-bottom:2rem">Simple pricing</h2><div class="price">
<div class="card"><h3>Starter</h3><h2>₹0</h2><ul class="muted"><li>✓ 3 projects</li><li>✓ Community support</li></ul><button class="ghost" style="width:100%">Start free</button></div>
<div class="card pop"><h3>Pro <span class="pill">Popular</span></h3><h2>₹799<small class="muted">/mo</small></h2><ul class="muted"><li>✓ Unlimited projects</li><li>✓ Priority support</li><li>✓ Analytics</li></ul><button style="width:100%">Go Pro</button></div>
<div class="card"><h3>Team</h3><h2>₹2,499<small class="muted">/mo</small></h2><ul class="muted"><li>✓ Everything in Pro</li><li>✓ SSO & roles</li></ul><button class="ghost" style="width:100%">Contact us</button></div></div></section>
<footer>© ${new Date().getFullYear()} ${title}. Made with LP App Builder.</footer>`,
        `document.getElementById('wl').onsubmit=e=>{e.preventDefault();const em=document.getElementById('email');const l=JSON.parse(localStorage.getItem('lp-wl')||'[]');l.push(em.value);localStorage.setItem('lp-wl',JSON.stringify(l));
document.getElementById('ok').textContent='🎉 You are #'+(l.length+127)+' on the waitlist!';em.value=''};`,
      ),
  },
  {
    id: 'quiz',
    name: 'Quiz App',
    emoji: '🧠',
    category: 'Fun',
    description: 'Multiple-choice quiz with score, timer and results screen.',
    keywords: ['quiz', 'trivia', 'question', 'test', 'exam', 'mcq'],
    accent: '#ec4899',
    html: (title = 'Quiz Time') =>
      base(
        title,
        '#ec4899',
        `.opt{display:block;width:100%;text-align:left;background:var(--card2);color:var(--text);margin-top:.6rem;padding:.9rem 1rem}
.opt.ok{background:#14532d;color:#bbf7d0}.opt.bad{background:#7f1d1d;color:#fecaca}.bar{height:6px;background:var(--card2);border-radius:99px;overflow:hidden;margin:1rem 0}.bar i{display:block;height:100%;background:var(--accent);transition:width .3s}`,
        `<div class="wrap"><h1 class="grad">${title}</h1><div class="card" style="margin-top:1rem" id="app"></div></div>`,
        `const Q=[{q:'Which planet is known as the Red Planet?',a:['Venus','Mars','Jupiter','Mercury'],c:1},{q:'What does HTML stand for?',a:['Hyper Trainer Marking Language','HyperText Markup Language','HighText Machine Language','None of these'],c:1},
{q:'How many continents are there?',a:['5','6','7','8'],c:2},{q:'Which language runs in a web browser?',a:['Java','C','Python','JavaScript'],c:3},{q:'What is 12 × 12?',a:['124','144','132','154'],c:1}];
let i=0,score=0;const app=document.getElementById('app');
function show(){if(i>=Q.length){const best=Math.max(score,+localStorage.getItem('lp-quiz-best')||0);localStorage.setItem('lp-quiz-best',best);
app.innerHTML='<h2>'+(score>=4?'🏆 Brilliant!':score>=2?'👍 Nice work!':'📚 Keep learning!')+'</h2><p class="muted">You scored <b>'+score+'/'+Q.length+'</b> · Best: '+best+'</p><button id="r" style="margin-top:1rem">Play again</button>';
document.getElementById('r').onclick=()=>{i=0;score=0;show()};return}
const q=Q[i];app.innerHTML='<div class="row" style="justify-content:space-between"><span class="pill">Question '+(i+1)+'/'+Q.length+'</span><span class="pill">Score '+score+'</span></div><div class="bar"><i style="width:'+(i/Q.length*100)+'%"></i></div><h2></h2><div id="o"></div>';
app.querySelector('h2').textContent=q.q;q.a.forEach((a,j)=>{const b=document.createElement('button');b.className='opt';b.textContent=a;b.onclick=()=>{
app.querySelectorAll('.opt').forEach((x,k)=>{x.disabled=true;if(k===q.c)x.classList.add('ok')});if(j===q.c)score++;else b.classList.add('bad');setTimeout(()=>{i++;show()},900)};document.getElementById('o').appendChild(b)})}show();`,
      ),
  },
  {
    id: 'habits',
    name: 'Habit Tracker',
    emoji: '🔥',
    category: 'Productivity',
    description: 'Weekly habit grid with streaks and completion stats.',
    keywords: ['habit', 'streak', 'routine', 'gym', 'fitness', 'daily', 'workout', 'health'],
    accent: '#f97316',
    html: (title = 'Habit Tracker') =>
      base(
        title,
        '#f97316',
        `.wrap{max-width:820px}table{width:100%;border-collapse:separate;border-spacing:6px}th{font-weight:500;color:var(--muted);font-size:.8rem}
td.c button{width:100%;aspect-ratio:1;max-width:44px;border-radius:10px;background:var(--card2);padding:0}td.c button.on{background:var(--accent)}td.n{white-space:nowrap}`,
        `<div class="wrap"><h1 class="grad">${title}</h1><p class="muted">Small steps, every day.</p>
<div class="card" style="margin-top:1rem;overflow-x:auto"><table id="t"></table></div>
<form id="f" class="row" style="margin-top:1rem"><input id="i" placeholder="New habit, e.g. Read 10 pages" aria-label="New habit"/><button>Add</button></form></div>`,
        `const K='lp-habits';let H=JSON.parse(localStorage.getItem(K)||'[{"n":"💧 Drink water","d":{}},{"n":"🏃 Exercise","d":{}},{"n":"📖 Read","d":{}}]');
const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d});const key=d=>d.toISOString().slice(0,10);
function streak(h){let s=0,d=new Date();while(h.d[key(d)]){s++;d.setDate(d.getDate()-1)}return s}
function render(){localStorage.setItem(K,JSON.stringify(H));const t=document.getElementById('t');
t.innerHTML='<tr><th></th>'+days.map(d=>'<th>'+d.toLocaleDateString(undefined,{weekday:'short'})+'<br>'+d.getDate()+'</th>').join('')+'<th>🔥</th><th></th></tr>';
H.forEach((h,hi)=>{const r=document.createElement('tr');r.innerHTML='<td class="n"></td>'+days.map(d=>'<td class="c"><button class="'+(h.d[key(d)]?'on':'')+'" aria-label="Toggle"></button></td>').join('')+'<td><b>'+streak(h)+'</b></td><td><button class="ghost" aria-label="Delete">✕</button></td>';
r.querySelector('.n').textContent=h.n;r.querySelectorAll('.c button').forEach((b,i)=>b.onclick=()=>{const k=key(days[i]);h.d[k]=!h.d[k];render()});r.querySelector('.ghost').onclick=()=>{H.splice(hi,1);render()};t.appendChild(r)})}
document.getElementById('f').onsubmit=e=>{e.preventDefault();const i=document.getElementById('i');if(i.value.trim()){H.push({n:i.value.trim(),d:{}});i.value='';render()}};render();`,
      ),
  },
  {
    id: 'memory',
    name: 'Memory Match',
    emoji: '🃏',
    category: 'Fun',
    description: 'Flip-card matching game with moves counter and best score.',
    keywords: ['game', 'memory', 'match', 'cards', 'puzzle', 'khel', 'play'],
    accent: '#14b8a6',
    html: (title = 'Memory Match') =>
      base(
        title,
        '#14b8a6',
        `.board{display:grid;grid-template-columns:repeat(4,1fr);gap:.6rem;margin-top:1rem}
.tile{aspect-ratio:1;font-size:2rem;border-radius:14px;background:var(--card2);perspective:600px;padding:0;color:transparent;transition:transform .3s,background .3s}
.tile.open,.tile.done{background:color-mix(in srgb,var(--accent) 35%,var(--card2));color:inherit;transform:rotateY(180deg)}.tile.done{opacity:.6}`,
        `<div class="wrap" style="max-width:480px"><h1 class="grad">${title}</h1><div class="row" style="justify-content:space-between;margin-top:.5rem"><span class="pill">Moves: <b id="m">0</b></span><span class="pill">Best: <b id="b">–</b></span><button class="ghost" id="new">New game</button></div>
<div class="board" id="g"></div><p id="win" class="muted" style="text-align:center;margin-top:1rem"></p></div>`,
        `const E=['🍕','🚀','🎸','🌵','🐙','🎈','🍩','⚽'];let open=[],moves=0,done=0;const $=id=>document.getElementById(id);
function start(){const cards=[...E,...E].sort(()=>Math.random()-.5);moves=0;done=0;open=[];$('m').textContent=0;$('win').textContent='';$('b').textContent=localStorage.getItem('lp-mem-best')||'–';
$('g').innerHTML='';cards.forEach(e=>{const b=document.createElement('button');b.className='tile';b.textContent=e;b.setAttribute('aria-label','Card');b.onclick=()=>flip(b);$('g').appendChild(b)})}
function flip(b){if(open.length===2||b.classList.contains('open')||b.classList.contains('done'))return;b.classList.add('open');open.push(b);
if(open.length===2){moves++;$('m').textContent=moves;const[a,c]=open;if(a.textContent===c.textContent){setTimeout(()=>{a.className=c.className='tile done';open=[];done+=2;if(done===16){$('win').textContent='🎉 You won in '+moves+' moves!';const best=+localStorage.getItem('lp-mem-best')||Infinity;if(moves<best)localStorage.setItem('lp-mem-best',moves)}},300)}
else setTimeout(()=>{a.classList.remove('open');c.classList.remove('open');open=[]},800)}}$('new').onclick=start;start();`,
      ),
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    emoji: '👤',
    category: 'Marketing',
    description: 'Personal portfolio with projects, skills and contact form.',
    keywords: ['portfolio', 'resume', 'cv', 'personal', 'about me', 'profile', 'developer'],
    accent: '#a855f7',
    html: (title = 'Alex Morgan') =>
      base(
        title,
        '#a855f7',
        `.wrap{max-width:900px}header{text-align:center;padding:4rem 0 2rem}.avatar{width:110px;height:110px;border-radius:50%;margin:0 auto 1rem;background:linear-gradient(135deg,var(--accent),#ff6b9d);display:grid;place-items:center;font-size:2.6rem;font-weight:800}
.skills{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;margin-top:1rem}.proj{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:1rem;margin-top:1rem}
.proj .card{transition:transform .2s}.proj .card:hover{transform:translateY(-4px);border-color:var(--accent)}section{margin-top:3rem}`,
        `<div class="wrap"><header><div class="avatar">${title.charAt(0)}</div><h1>Hi, I'm <span class="grad">${title}</span></h1><p class="muted">Full-stack developer crafting delightful web experiences.</p>
<div class="skills"><span class="pill">React</span><span class="pill">TypeScript</span><span class="pill">Node.js</span><span class="pill">UI Design</span><span class="pill">PostgreSQL</span></div></header>
<section><h2>Projects</h2><div class="proj"><div class="card"><h3>🛒 ShopSwift</h3><p class="muted">E-commerce platform serving 50k users.</p></div><div class="card"><h3>📊 Insightly</h3><p class="muted">Analytics dashboard with real-time charts.</p></div><div class="card"><h3>🤖 ChatMate</h3><p class="muted">AI assistant for customer support teams.</p></div></div></section>
<section><h2>Contact</h2><form id="f" class="card" style="display:grid;gap:.6rem;margin-top:1rem"><input placeholder="Your name" required aria-label="Name"/><input type="email" placeholder="Email" required aria-label="Email"/><textarea rows="4" placeholder="Message" required aria-label="Message"></textarea><button>Send message</button><p id="ok" class="muted"></p></form></section></div>`,
        `document.getElementById('f').onsubmit=e=>{e.preventDefault();document.getElementById('ok').textContent='✅ Thanks! I will get back to you soon.';e.target.reset()};`,
      ),
  },
  {
    id: 'kanban',
    name: 'Kanban Board',
    emoji: '📋',
    category: 'Productivity',
    description: 'Drag-and-drop board with columns, cards and local saving.',
    keywords: ['kanban', 'board', 'trello', 'project', 'drag', 'sprint', 'workflow'],
    accent: '#0ea5e9',
    html: (title = 'Kanban Board') =>
      base(
        title,
        '#0ea5e9',
        `.wrap{max-width:1100px}.cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin-top:1.25rem}@media(max-width:700px){.cols{grid-template-columns:1fr}}
.col{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:1rem;min-height:300px;transition:border-color .2s}.col.over{border-color:var(--accent)}
.col h3{display:flex;justify-content:space-between;font-size:1rem;margin-bottom:.75rem}.k{background:var(--card2);padding:.75rem;border-radius:12px;margin-bottom:.5rem;cursor:grab;display:flex;gap:.5rem;align-items:start}
.k.drag{opacity:.4}.k span{flex:1}.k button{background:transparent;color:var(--muted);padding:0 .3rem}.col form{margin-top:.5rem}`,
        `<div class="wrap"><h1 class="grad">${title}</h1><p class="muted">Drag cards between columns.</p><div class="cols" id="cols"></div></div>`,
        `const K='lp-kanban',N=['📝 To do','⚙️ Doing','✅ Done'];let B=JSON.parse(localStorage.getItem(K)||'[["Plan the week","Write blog post"],["Design homepage"],["Set up project"]]');let drag=null;
function render(){localStorage.setItem(K,JSON.stringify(B));const c=document.getElementById('cols');c.innerHTML='';
B.forEach((items,ci)=>{const col=document.createElement('div');col.className='col';col.innerHTML='<h3><span>'+N[ci]+'</span><span class="pill">'+items.length+'</span></h3><div></div><form><input placeholder="+ Add a card" aria-label="New card"></form>';
const list=col.querySelector('div');items.forEach((t,ti)=>{const k=document.createElement('div');k.className='k';k.draggable=true;k.innerHTML='<span></span><button aria-label="Delete">✕</button>';k.querySelector('span').textContent=t;
k.ondragstart=()=>{drag=[ci,ti];k.classList.add('drag')};k.ondragend=()=>k.classList.remove('drag');k.querySelector('button').onclick=()=>{items.splice(ti,1);render()};list.appendChild(k)});
col.ondragover=e=>{e.preventDefault();col.classList.add('over')};col.ondragleave=()=>col.classList.remove('over');
col.ondrop=()=>{col.classList.remove('over');if(!drag)return;const[f,i]=drag;const[t]=B[f].splice(i,1);B[ci].push(t);drag=null;render()};
col.querySelector('form').onsubmit=e=>{e.preventDefault();const v=e.target.querySelector('input').value.trim();if(v){items.push(v);render()}};c.appendChild(col)})}render();`,
      ),
  },
  {
    id: 'tictactoe',
    name: 'Tic-Tac-Toe',
    emoji: '⭕',
    category: 'Fun',
    description: 'Play against a friend or an unbeatable computer, with a scoreboard.',
    keywords: ['tic', 'tac', 'toe', 'xo', 'zero kata', 'cross'],
    accent: '#22c55e',
    html: (title = 'Tic-Tac-Toe') =>
      base(
        title,
        '#22c55e',
        `.wrap{max-width:420px;text-align:center}.b{display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;margin:1.25rem 0}
.b button{aspect-ratio:1;font-size:2.6rem;background:var(--card2);color:var(--text);border-radius:16px}.b button.w{background:var(--accent);color:#fff}
.score{display:flex;justify-content:space-around}.score b{display:block;font-size:1.5rem}`,
        `<div class="wrap"><h1 class="grad">${title}</h1><div class="row" style="justify-content:center;margin-top:.75rem"><button class="ghost" id="mode">Mode: vs Computer</button><button class="ghost" id="rs">New round</button></div>
<div class="b" id="b"></div><p id="st" class="muted">Your turn (X)</p><div class="card score" style="margin-top:1rem"><div>X<b id="sx">0</b></div><div>Draw<b id="sd">0</b></div><div>O<b id="so">0</b></div></div></div>`,
        `const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];let s,turn,over,cpu=true,sc=JSON.parse(localStorage.getItem('lp-ttt')||'{"X":0,"O":0,"D":0}');const $=id=>document.getElementById(id);
const win=b=>{for(const l of L)if(b[l[0]]&&b[l[0]]===b[l[1]]&&b[l[1]]===b[l[2]])return l;return null};
function mm(b,p){const w=win(b);if(w)return{v:b[w[0]]==='O'?1:-1};if(b.every(Boolean))return{v:0};let best={v:p==='O'?-2:2};
b.forEach((c,i)=>{if(c)return;b[i]=p;const r=mm(b,p==='O'?'X':'O').v;b[i]=null;if(p==='O'?r>best.v:r<best.v)best={v:r,i}});return best}
function draw(){$('b').innerHTML='';const w=win(s);s.forEach((c,i)=>{const x=document.createElement('button');x.textContent=c||'';x.setAttribute('aria-label','Cell '+(i+1));if(w&&w.includes(i))x.className='w';x.onclick=()=>play(i);$('b').appendChild(x)});
$('sx').textContent=sc.X;$('so').textContent=sc.O;$('sd').textContent=sc.D}
function end(t){over=true;sc[t]++;localStorage.setItem('lp-ttt',JSON.stringify(sc));$('st').textContent=t==='D'?"It's a draw 🤝":t+' wins! 🎉'}
function play(i){if(over||s[i])return;s[i]=turn;if(win(s)){draw();return end(turn)}if(s.every(Boolean)){draw();return end('D')}turn=turn==='X'?'O':'X';$('st').textContent=turn+"'s turn";draw();
if(cpu&&turn==='O')setTimeout(()=>play(mm(s.slice(),'O').i),350)}
function reset(){s=Array(9).fill(null);turn='X';over=false;$('st').textContent='Your turn (X)';draw()}
$('rs').onclick=reset;$('mode').onclick=()=>{cpu=!cpu;$('mode').textContent='Mode: '+(cpu?'vs Computer':'2 Players');reset()};reset();`,
      ),
  },
  {
    id: 'converter',
    name: 'Unit Converter',
    emoji: '📏',
    category: 'Utility',
    description: 'Convert length, weight, temperature, area and speed instantly.',
    keywords: ['convert', 'converter', 'unit', 'measure', 'temperature', 'length', 'weight'],
    accent: '#eab308',
    html: (title = 'Unit Converter') =>
      base(
        title,
        '#eab308',
        `.tabs{display:flex;flex-wrap:wrap;gap:.4rem;margin:1rem 0}.tabs button{background:var(--card2);color:var(--muted)}.tabs button.on{background:var(--accent);color:#111}
.g{display:grid;grid-template-columns:1fr auto 1fr;gap:.75rem;align-items:end}.g label{font-size:.8rem;color:var(--muted)}.big{font-size:1.6rem;font-weight:700}
.list{margin-top:1rem;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:.5rem}.list div{background:var(--card2);padding:.6rem .8rem;border-radius:12px;font-size:.9rem}`,
        `<div class="wrap"><h1 class="grad">${title}</h1><div class="tabs" id="tabs"></div><div class="card"><div class="g">
<div><label for="v">Value</label><input id="v" type="number" value="1" class="big"/><select id="f" aria-label="From unit" style="margin-top:.5rem"></select></div>
<button class="ghost" id="sw" aria-label="Swap units">⇄</button>
<div><label>Result</label><div class="big" id="out" style="padding:.6rem 0">–</div><select id="t" aria-label="To unit" style="margin-top:.5rem"></select></div></div>
<div class="list" id="all"></div></div></div>`,
        `const U={Length:{m:1,km:1000,cm:.01,mm:.001,mile:1609.344,yard:.9144,foot:.3048,inch:.0254},Weight:{kg:1,g:.001,mg:1e-6,tonne:1000,pound:.45359237,ounce:.0283495},
Area:{'m²':1,'km²':1e6,hectare:1e4,acre:4046.86,'ft²':.092903},Speed:{'m/s':1,'km/h':1/3.6,mph:.44704,knot:.514444},Temperature:{'°C':0,'°F':0,K:0}};let cat='Length';const $=id=>document.getElementById(id);
const toC={'°C':v=>v,'°F':v=>(v-32)*5/9,K:v=>v-273.15},fromC={'°C':v=>v,'°F':v=>v*9/5+32,K:v=>v+273.15};
const conv=(v,f,t)=>cat==='Temperature'?fromC[t](toC[f](v)):v*U[cat][f]/U[cat][t];const fmt=n=>isFinite(n)?(+n.toPrecision(8)).toLocaleString():'–';
function opts(){const k=Object.keys(U[cat]);$('f').innerHTML=$('t').innerHTML=k.map(u=>'<option>'+u+'</option>').join('');$('t').selectedIndex=1;calc()}
function calc(){const v=+$('v').value;$('out').textContent=fmt(conv(v,$('f').value,$('t').value))+' '+$('t').value;
$('all').innerHTML=Object.keys(U[cat]).filter(u=>u!==$('f').value).map(u=>'<div><b>'+fmt(conv(v,$('f').value,u))+'</b> '+u+'</div>').join('')}
$('tabs').innerHTML=Object.keys(U).map(c=>'<button data-c="'+c+'">'+c+'</button>').join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{cat=b.dataset.c;document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b));opts()});
['v','f','t'].forEach(id=>$(id).oninput=calc);$('sw').onclick=()=>{const a=$('f').value;$('f').value=$('t').value;$('t').value=a;calc()};document.querySelector('#tabs button').click();`,
      ),
  },
  {
    id: 'draw',
    name: 'Drawing Pad',
    emoji: '🎨',
    category: 'Fun',
    description: 'Sketch with brushes and colors, undo strokes and save as PNG.',
    keywords: ['draw', 'drawing', 'paint', 'sketch', 'canvas', 'doodle', 'art'],
    accent: '#d946ef',
    html: (title = 'Drawing Pad') =>
      base(
        title,
        '#d946ef',
        `body{display:flex;flex-direction:column;height:100vh}.bar{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;padding:.75rem 1rem;border-bottom:1px solid var(--line);background:var(--card)}
.sw{width:28px;height:28px;border-radius:50%;padding:0;border:2px solid transparent}.sw.on{border-color:var(--text)}canvas{flex:1;width:100%;background:#fff;touch-action:none;cursor:crosshair}
input[type=range]{width:110px;padding:0}`,
        `<div class="bar"><b class="grad">${title}</b><span id="sw" class="row"></span><input type="color" id="c" value="#111827" aria-label="Custom color" style="width:40px;height:32px;padding:2px"/>
<label class="row muted">Size <input type="range" id="s" min="1" max="40" value="6" aria-label="Brush size"/></label><button class="ghost" id="er">🧽 Eraser</button><button class="ghost" id="u">↶ Undo</button><button class="ghost" id="cl">Clear</button><button id="sv">Save PNG</button></div><canvas id="cv"></canvas>`,
        `const cv=document.getElementById('cv'),x=cv.getContext('2d'),C=['#111827','#ef4444','#f59e0b','#22c55e','#3b82f6','#a855f7','#ec4899'];let col=C[0],erase=false,strokes=JSON.parse(localStorage.getItem('lp-draw')||'[]'),cur=null;
const $=id=>document.getElementById(id);$('sw').innerHTML=C.map(c=>'<button class="sw" style="background:'+c+'" data-c="'+c+'" aria-label="Color '+c+'"></button>').join('');
function pick(c){col=c;erase=false;$('c').value=c;document.querySelectorAll('.sw').forEach(b=>b.classList.toggle('on',b.dataset.c===c))}
document.querySelectorAll('.sw').forEach(b=>b.onclick=()=>pick(b.dataset.c));$('c').oninput=e=>pick(e.target.value);pick(col);
function size(){const r=cv.getBoundingClientRect();cv.width=r.width*devicePixelRatio;cv.height=r.height*devicePixelRatio;x.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);redraw()}
function line(s){x.strokeStyle=s.c;x.lineWidth=s.w;x.lineCap=x.lineJoin='round';x.beginPath();s.p.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));if(s.p.length===1)x.lineTo(s.p[0][0]+.1,s.p[0][1]);x.stroke()}
function redraw(){x.clearRect(0,0,cv.width,cv.height);strokes.forEach(line)}const save=()=>localStorage.setItem('lp-draw',JSON.stringify(strokes));
const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);cur={c:erase?'#ffffff':col,w:+$('s').value*(erase?3:1),p:[pt(e)]};strokes.push(cur);line(cur)};
cv.onpointermove=e=>{if(!cur)return;cur.p.push(pt(e));line(cur)};cv.onpointerup=()=>{cur=null;save()};
$('er').onclick=()=>{erase=!erase;$('er').textContent=erase?'🖌️ Brush':'🧽 Eraser'};$('u').onclick=()=>{strokes.pop();redraw();save()};$('cl').onclick=()=>{strokes=[];redraw();save()};
$('sv').onclick=()=>{const a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='drawing.png';a.click()};addEventListener('resize',size);size();`,
      ),
  },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);
