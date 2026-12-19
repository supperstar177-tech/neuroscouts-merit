(function(){
const M = window.MERIT, P = window.PIX;
const KEY = "ns-merit-v1";
const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => new Date().toISOString().slice(0,10);
const nice = d => new Date(d+"T12:00:00").toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
/* Monthly missions with a future `opens` date stay hidden (mission, pack and badges) until that day. */
(function(){ if(!window.SQS) return; const t=new Date(Date.now()-6*3600e3).toISOString().slice(0,10);
  const fut=new Set(SQS.missions.filter(m=>m.opens && m.opens>t).map(m=>m.book)); if(!fut.size) return;
  SQS.missions=SQS.missions.filter(m=>!fut.has(m.book)); M.books=M.books.filter(b=>!fut.has(b.id)); M.badges=M.badges.filter(b=>!fut.has(b.b)); })();

/* ---------- state ---------- */
function blank(){ return {earned:{}, certs:{}, passport:{}, unlocked:[], pass:false, name:"", dys:false, claimed:{}}; }
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)||"{}")); } catch(e){ S = blank(); }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} renderChip(); }

const BOOK = {}; M.books.forEach(bk=>{ BOOK[bk.id]=bk; bk.T={}; bk.trails.forEach(t=>bk.T[t.code]=t); });
const BADGE = {}; M.badges.forEach((b,i)=>{ BADGE[b.id]=b; b.num=i+1; });
const trailOf = b => (BOOK[b.b] && BOOK[b.b].T[b.t]) || {name:"Badge", color:"#2347D1", icon:"star"};
const catOf = trailOf;
const missionOf = id => (window.SQS && SQS.missions || []).find(m=>m.book===id);
const passCovers = id => { const m=missionOf(id); return !!(S.pass && m && (!m.opens || m.opens<=today())); };
const packOpen = id => !!(BOOK[id] && (BOOK[id].free || S.unlocked.includes(id) || passCovers(id)));
const badgeOpen = b => !!b.f || packOpen(b.b);
const isEarned = id => (S.earned[id]||[]).length>0;
const badgeImg = (b, o) => P.shieldURI(trailOf(b).color, b.i || trailOf(b).icon, o);
if(!S.punch) S.punch = {};
const certColor = "#E2622F";
function merits(){
  return Object.keys(S.earned).filter(k=>S.earned[k].length).length
       + Object.keys(S.certs).filter(k=>S.certs[k].length).length
       + Object.keys(S.passport).filter(k=>S.passport[k] && S.passport[k].date).length;
}
function rank(n){ let r=M.ranks[0]; M.ranks.forEach(x=>{ if(n>=x.at) r=x; }); return r; }
function nextRank(n){ return M.ranks.find(x=>x.at>n); }

function renderChip(){
  const n=merits(); $('#rankChip').textContent = `${rank(n).name} · ${n} merit${n===1?'':'s'}`;
}
$('#brandShield').src = P.shieldURI("#E8B021","star"); $('#fav').href = $('#brandShield').src;
document.body.classList.toggle('dys', !!S.dys);

/* ---------- toast + confetti ---------- */
let tt;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('show'),2600); }
function confetti(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols=["#2347D1","#E8B021","#D9468B","#1F9C80","#7A4FD6","#fff"];
  for(let i=0;i<46;i++){
    const d=document.createElement('div'); d.className='confetti';
    d.style.background=cols[i%cols.length]; d.style.left=(50+(Math.random()-.5)*20)+'vw'; d.style.top='45vh';
    document.body.appendChild(d);
    const dx=(Math.random()-.5)*700, dy=-200-Math.random()*300;
    d.animate([{transform:'translate(0,0)'},{transform:`translate(${dx/2}px,${dy}px)`},{transform:`translate(${dx}px,${-dy}px)`}],
      {duration:1300+Math.random()*600, easing:'steps(14)'}).onfinish=()=>d.remove();
  }
}

/* ---------- modal ---------- */
let lastFocus;
function openModal(html){
  lastFocus=document.activeElement;
  $('#modalCard').innerHTML = `<button class="close" aria-label="Close">X</button>`+html;
  $('#modal').hidden=false;
  $('#modalCard .close').onclick=closeModal;
  const f=$('#modalCard').querySelector('button.btn, input, textarea'); (f||$('#modalCard .close')).focus();
}
function closeModal(){ $('#modal').hidden=true; if(lastFocus) lastFocus.focus(); }
$('#modal').addEventListener('click', e=>{ if(e.target.id==='modal') closeModal(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && !$('#modal').hidden) closeModal(); });

function badgeModal(id){
  const b=BADGE[id]; if(!b) return;
  const bk=BOOK[b.b], open=badgeOpen(b), times=S.earned[id]||[], tr=trailOf(b);
  if(!open){
    openModal(`<img class="big" src="${badgeImg(b,{locked:true})}" alt="">
      <h2>${esc(b.n)}</h2>
      <p style="text-align:center">This badge lives in <b>${esc(bk.name)}</b>, a handbook pack. ${esc(bk.tag)}</p>
      <div class="row" style="justify-content:center">
        <a class="btn" href="${esc(bk.shop||'https://neuroscouts.org')}" target="_blank" rel="noopener">Get the pack</a>
        <a class="btn ghost" href="#unlock" onclick="document.getElementById('modal').hidden=true">I have a code</a>
      </div>`);
    return;
  }
  const extras=(b.x||[]).map(([l,t])=>{
    let more = (l==='Depth' && bk.depths && bk.depths[t]) ? `<br><span class="tiny muted">${esc(bk.depths[t])}</span>` : '';
    return `<p><b>${esc(l)}:</b> ${esc(t)}${more}</p>`;}).join('');
  const total=b.p||0, got=Math.min(S.punch[id]||0,total);
  const punchUI = total ? `<div class="punch" aria-label="${got} of ${total} punches">${Array.from({length:total},(_,i)=>`<span class="hole ${i<got?'on':''}"></span>`).join('')}</div>
      <p class="tiny muted" style="text-align:center">${got} of ${total} punches${times.length?` · card completed ${times.length} time${times.length>1?'s':''}`:''}</p>` : '';
  openModal(`<img class="big" src="${badgeImg(b)}" alt="${esc(b.n)} badge">
    ${b.c?`<p class="pixel" style="text-align:center;font-size:9px;margin:0">${esc(b.c)}</p>`:''}
    <h2>${esc(b.n)}</h2>
    ${b.m?`<p class="motto">"${esc(b.m)}"</p>`:''}
    <p><b>${total?'The card':b.b==='invisible'?'Learn':'Earned when'}:</b> ${esc(b.h)}</p>
    ${extras}
    <p class="tiny muted">${esc(tr.name)} · ${esc(bk.name)}</p>
    ${punchUI}
    <label for="bnote" class="tiny"><b>Field note (optional):</b> what happened, how it felt, who helped</label>
    <textarea id="bnote" placeholder="I called the pharmacy and only cried a little."></textarea>
    <div class="row" style="margin-top:12px">
      ${total? `<button class="btn" id="punchBtn">Punch the card</button>${got?'<button class="btn ghost" id="unpunch">Undo punch</button>':''}<button class="btn ghost" id="award">Mark card complete</button>`
             : `<button class="btn" id="award">${times.length? 'Earn it again' : 'Award myself this badge'}</button>`}
      ${times.length? '<button class="btn ghost" id="undo">Undo last badge</button>':''}
    </div>
    ${times.length? `<p class="history">Earned ${times.length} time${times.length>1?'s':''}: ${times.slice(-6).map(t=>esc(nice(t.d))+(t.n?` (\u201c${esc(t.n)}\u201d)`:'')).join(' \u00b7 ')}</p>`:''}`);
  const award=()=>{
    const first=!isEarned(id), before=rank(merits());
    (S.earned[id]=S.earned[id]||[]).push({d:today(), n:$('#bnote').value.trim()});
    if(total) S.punch[id]=0;
    save(); closeModal(); confetti();
    const after=rank(merits());
    toast(after.name!==before.name ? `RANK UP! You're a ${after.name}` : first ? `Badge earned: ${b.n}` : `Earned again. Look at you.`);
    route();
  };
  $('#award').onclick=award;
  const pb=$('#punchBtn'); if(pb) pb.onclick=()=>{
    S.punch[id]=(S.punch[id]||0)+1;
    if(S.punch[id]>=total){ award(); return; }
    save(); toast(`Punch! ${S.punch[id]} of ${total}`); badgeModal(id); route();
  };
  const up=$('#unpunch'); if(up) up.onclick=()=>{ S.punch[id]=Math.max(0,(S.punch[id]||0)-1); save(); badgeModal(id); route(); };
  const u=$('#undo'); if(u) u.onclick=()=>{ S.earned[id].pop(); save(); closeModal(); route(); };
}

/* ---------- views ---------- */
const V = {};

V.home = () => {
  const n=merits(), nr=nextRank(n);
  const earnedB=Object.keys(S.earned).filter(k=>S.earned[k].length).length;
  const samples=["phone-call","boundary","abandoned-system","asked-help","rested","appointment"].map(id=>BADGE[id]);
  return `<section class="hero">
    <div class="box">
      <h1>Welcome to camp, Scout.</h1>
      <p class="lede">Merit badges for the stuff that actually takes courage. Survived a phone call. Asked for help. Abandoned a system that wasn't working. Brushed your teeth on a hard day.</p>
      <p>Award yourself a badge whenever you earn one. Collect them in your trophy case, fill your Passport with discoveries about your own brain, rank up, and unlock real rewards from the NeuroScouts shop.</p>
      <div class="row"><a class="btn" href="#quest">Play Side Quest Scouts</a><a class="btn blue" href="#book">Open the Badge Book</a><a class="btn ghost" href="#certs">Quick certificate</a></div>
    </div>
    <div class="hero-shields">${samples.map(b=>`<img src="${badgeImg(b)}" alt="${esc(b.n)}">`).join('')}</div>
  </section>
  <div class="stats">
    <div class="stat"><b>${earnedB}</b><span>badges earned</span></div>
    <div class="stat"><b>${Object.keys(S.certs).filter(k=>S.certs[k].length).length}</b><span>certificates</span></div>
    <div class="stat"><b>${Object.keys(S.passport).filter(k=>S.passport[k]&&S.passport[k].date).length}</b><span>passport stamps</span></div>
    <div class="stat"><b>${nr? nr.at-n : '★'}</b><span>${nr? 'merits to '+esc(nr.name):'top rank!'}</span></div>
  </div>
  <h2>How camp works</h2>
  <div class="how">
    <div class="box"><h3>1. Do the brave thing</h3><p>Big or small. You decide what counts, because you know what it cost.</p></div>
    <div class="box"><h3>2. Award the badge</h3><p>Self-awarding is official. Add a field note if you want to remember the story.</p></div>
    <div class="box"><h3>3. Rank up and unlock</h3><p>Every merit moves you up the ranks. Hit milestones for free zines and shop discounts.</p></div>
  </div>`;
};

let bookFilter={book:'starter', show:'all', q:''};
V.book = () => {
  const bk=BOOK[bookFilter.book]||M.books[0], open=packOpen(bk.id), sampler=M.badges.filter(b=>b.b===bk.id&&b.f).length;
  const chip=(k,v,label,extra)=>`<button class="chip ${bookFilter[k]===v?'on':''}" data-f="${k}" data-v="${v}">${label}${extra||''}</button>`;
  const bookChips=M.books.map(x=>{
    const n=M.badges.filter(b=>b.b===x.id).length, e=M.badges.filter(b=>b.b===x.id&&isEarned(b.id)).length;
    const fr=M.badges.filter(b=>b.b===x.id&&b.f).length;
    return chip('book',x.id,esc(x.short),` <span class="cnt">${packOpen(x.id)? e+'/'+n : (fr? fr+' free \u00b7 ' : '')+'\u{1F512} '+n}</span>`);}).join('');
  let html=`<h1>The Badge Book</h1>
    <p class="muted">${M.badges.length} badges across ${M.books.length} handbooks. Tap any badge to read how it's earned and award it to yourself.</p>
    <div class="filters books" role="group" aria-label="Handbooks">${bookChips}</div>
    <div class="bookhead box">
      <div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(bk.name)}</h2><span class="tag ${bk.free?'free':open?'':'lock'}">${bk.free?'FREE':open?'UNLOCKED':sampler?sampler+' FREE TO TRY':'LOCKED'}</span></div>
      <p>${esc(bk.tag)}</p>
      ${!open&&sampler?`<p class="tiny"><b>Free sampler:</b> ${sampler} badges from this handbook are open to everyone. Unlock the rest with the full handbook.</p>`:''}
      ${!open?`<p><a class="btn" href="${esc(bk.shop)}" target="_blank" rel="noopener">${bk.id.startsWith('mission')?'Get the Troop Pass':'Get this handbook'}</a> <a class="btn ghost" href="#unlock">I have a code</a></p>`:''}
      <details><summary><b>The rules of this handbook</b></summary>${(bk.rules||[]).map(r=>`<p><b>${esc(r[0])}.</b> ${esc(r[1])}</p>`).join('')}
        ${bk.milestones?`<p><b>Milestones:</b> ${bk.milestones.map(m=>esc(m[0]+' badges: '+m[1])).join(' \u00b7 ')}</p>`:''}</details>
    </div>
    <div class="row" style="margin:14px 0 4px">
      <div class="filters" role="group" aria-label="Filter by status" style="margin:0">${chip('show','all','Everything')}${chip('show','earned','Earned')}${chip('show','todo','Not yet')}</div>
      <input type="text" id="bsearch" placeholder="Search badges..." value="${esc(bookFilter.q)}" style="max-width:260px" aria-label="Search badges">
    </div>`;
  const q=bookFilter.q.toLowerCase();
  bk.trails.forEach(t=>{
    let list=M.badges.filter(b=>b.b===bk.id && b.t===t.code);
    if(bookFilter.show==='earned') list=list.filter(b=>isEarned(b.id));
    if(bookFilter.show==='todo') list=list.filter(b=>!isEarned(b.id));
    if(q) list=list.filter(b=>(b.n+' '+b.h+' '+(b.m||'')).toLowerCase().includes(q));
    if(!list.length) return;
    html+=`<div class="packhead"><h2 style="display:flex;gap:10px;align-items:center"><img class="px" src="${P.shieldURI(t.color,t.icon||'star')}" width="28" height="32" alt="">${esc(t.name)}</h2><span class="tiny muted">${list.filter(b=>isEarned(b.id)).length}/${list.length} earned</span></div>
      ${t.intro?`<p class="muted">${esc(t.intro)}</p>`:''}
      <div class="grid">${list.map(b=>card(b,badgeOpen(b))).join('')}</div>`;
  });
  return html;
};
function card(b,open){
  const e=S.earned[b.id]||[], pt=b.p&&open? (S.punch[b.id]||0) : 0;
  return `<button class="card ${e.length?'earned':''} ${open?'':'locked'}" data-badge="${b.id}">
    ${e.length>1?`<span class="count">x${e.length}</span>`:''}
    <img src="${open? badgeImg(b) : badgeImg(b,{locked:true})}" alt="" loading="lazy">
    <div class="nm">${esc(b.n)}</div><div class="ct">${esc(b.c||trailOf(b).name)}${pt?` \u00b7 ${pt}/${b.p} punched`:''}</div></button>`;
}

let dexBook='all';
V.dex = () => {
  const all=dexBook==='all'? M.badges : M.badges.filter(b=>b.b===dexBook), got=all.filter(b=>isEarned(b.id)).length;
  return `<h1>The Merit Dex</h1>
  <p class="muted">Every badge in the NeuroScouts universe, numbered. Gotta earn 'em all (at your own pace).</p>
  <div class="filters" role="group" aria-label="Dex filter"><button class="chip ${dexBook==='all'?'on':''}" data-dex="all">All ${M.badges.length}</button>${M.books.map(x=>`<button class="chip ${dexBook===x.id?'on':''}" data-dex="${x.id}">${esc(x.short)}</button>`).join('')}</div>
  <div class="dexscreen"><span>SEEN ${all.length}</span><span>EARNED ${got}</span><span>${Math.round(got/Math.max(1,all.length)*100)}% COMPLETE</span></div>
  <div class="dex">${all.map(b=>{
    const e=isEarned(b.id);
    return `<button class="dexcell ${e?'':'unk'}" data-badge="${b.id}" aria-label="Number ${b.num}: ${e?esc(b.n):'not yet earned'}">
      <span class="no">#${String(b.num).padStart(3,'0')}</span>
      <img src="${e?badgeImg(b):badgeImg(b,{ghost:true})}" alt="" loading="lazy">
      <span class="dn">${e?esc(b.n):'???'}</span></button>`;}).join('')}</div>`;
};

V.trophy = () => {
  const eb=M.badges.filter(b=>isEarned(b.id));
  const ec=M.certificates.filter(c=>(S.certs[c.id]||[]).length);
  const ep=M.passport.filter(p=>S.passport[p.id]&&S.passport[p.id].date);
  const shelf=(items,empty)=> items.length? items.join('') : `<span class="empty">${empty}</span>`;
  const byBook=M.books.map(bk=>{
    const its=eb.filter(b=>b.b===bk.id).map(b=>`<button class="tro" data-badge="${b.id}"><img src="${badgeImg(b)}" alt=""><span>${esc(b.n)}</span></button>`);
    return its.length? `<h3>${esc(bk.short)}</h3><div class="shelf">${its.join('')}</div>`:'';
  }).join('');
  return `<h1>${S.name? esc(S.name)+"'s" : 'My'} Trophy Case</h1>
  <p class="muted">${eb.length} badges, ${ec.length} certificates, ${ep.length} passport stamps. Every one of these was real.</p>
  <div class="row" style="margin-bottom:16px"><button class="btn" id="printSash">Print my sash</button><a class="btn ghost" href="#settings">Name my case</a></div>
  <div class="case">
    ${byBook || `<h3>Badges</h3><div class="shelf"><span class="empty">Your shelves are waiting. <a href="#book" style="color:#FFE9B8">Earn your first badge</a>.</span></div>`}
    <h3>Certificates of Small Heroics</h3>
    <div class="shelf">${shelf(ec.map(c=>`<button class="tro" data-cert="${c.id}"><img src="${P.stampURI(c.icon,'#FFE9B8')}" alt=""><span>${esc(c.name)} x${S.certs[c.id].length}</span></button>`),'No certificates yet. Naps count.')}</div>
    <h3>Passport Stamps</h3>
    <div class="shelf">${shelf(ep.map(p=>`<a class="tro" href="#passport"><img src="${P.stampURI(p.stamp,'#FF8FB8')}" alt=""><span>${esc(p.title)}</span></a>`),'No stamps yet.')}</div>
  </div>`;
};

V.certs = () => `<h1>Certificates of Small Heroics</h1>
  <p class="muted">For the things nobody gives you credit for. Award one as many times as you need. Print any of them, ink-friendly.</p>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${M.certificates.map(c=>{
    const n=(S.certs[c.id]||[]).length;
    return `<div class="certcard"><img src="${P.stampURI(c.icon,certColor)}" alt="">
      <h3>${esc(c.name)}</h3><p>${esc(c.line)}</p>
      <div class="row" style="justify-content:center"><button class="btn" data-award-cert="${c.id}">I did it</button><button class="btn ghost" data-print-cert="${c.id}">Print</button></div>
      ${n?`<p class="tiny muted" style="margin:10px 0 0">Awarded ${n} time${n>1?'s':''}</p>`:''}</div>`;}).join('')}</div>`;

V.passport = () => {
  const done=M.passport.filter(p=>S.passport[p.id]&&S.passport[p.id].date).length;
  const typeName={mission:"Mission",experiment:"Experiment",challenge:"Challenge"};
  return `<div class="pcover"><img src="${P.shieldURI('#E8B021','gear')}" width="80" height="90" class="px" alt="">
    <div><h1>The NeuroScouts Passport</h1>
    <p style="margin:0">Missions, experiments, and challenges for studying the most interesting brain you know: yours. Write down what you discover. Earn a stamp for every page.</p>
    <p class="pixel" style="font-size:10px;margin:.8em 0 0">${done} / ${M.passport.length} STAMPS</p></div></div>
  <div class="row" style="margin-bottom:16px"><button class="btn" id="printPassport">Print my Passport booklet</button></div>
  <div class="passport">${M.passport.map(p=>{
    const st=S.passport[p.id]||{};
    return `<article class="ppage">
      <span class="ptype ${p.type}">${typeName[p.type]}</span>
      <div class="stampbox ${st.date?'done':''}">${st.date?`<img src="${P.stampURI(p.stamp, p.type==='mission'?'#2347D1':p.type==='experiment'?'#1F9C80':'#D9468B')}" alt="Stamped ${esc(nice(st.date))}">`:'STAMP<br>HERE'}</div>
      <h3>${esc(p.title)}</h3>
      <div class="task">${esc(p.task)}</div>
      <p class="prompt">${esc(p.prompt)}</p>
      <label class="tiny" for="pn-${p.id}"><b>My discovery:</b></label>
      <textarea id="pn-${p.id}" data-pnote="${p.id}" placeholder="What I learned about my brain...">${esc(st.note||'')}</textarea>
      <div class="row" style="margin-top:8px">${st.date? `<span class="tiny muted">Stamped ${esc(nice(st.date))}</span><button class="btn ghost" data-unstamp="${p.id}">Remove stamp</button>` : `<button class="btn" data-stamp="${p.id}">Stamp it</button>`}</div>
    </article>`;}).join('')}</div>`;
};

V.rewards = () => {
  const n=merits(), max=M.rewards[M.rewards.length-1].at;
  return `<h1>Rewards &amp; Ranks</h1>
  <p class="muted">Every badge type, certificate type, and passport stamp you earn is one merit. You have <b>${n}</b>. You're a <b>${esc(rank(n).name)}</b>.</p>
  <div class="ladder" aria-label="${n} of ${max} merits"><div class="fill" style="width:${Math.min(100,n/max*100)}%"></div>
    ${M.rewards.map(r=>`<div class="mark" style="left:${r.at/max*100}%"><span>${r.at}</span></div>`).join('')}</div>
  <h2>Ranks</h2>
  <div class="row">${M.ranks.map(r=>`<span class="tag ${n>=r.at?'free':''}">${esc(r.name)} · ${r.at}+</span>`).join('')}</div>
  <h2>Rewards</h2>
  <div class="rewards">${M.rewards.map(r=>{
    const ok=n>=r.at;
    return `<div class="reward ${ok?'':'locked'}"><div class="need">${ok?'UNLOCKED':'AT '+r.at+' MERITS'}</div>
      <h3 style="margin-top:8px">${esc(r.name)}</h3><p>${esc(r.detail)}</p>
      ${ok? (r.code? `<span class="code">${esc(r.code)}</span><button class="btn ghost" data-copy="${esc(r.code)}">Copy</button><p class="tiny"><a href="${esc(r.link)}" target="_blank" rel="noopener">Tap here and the code applies itself at the shop</a></p>`
            : r.link==='#print-sash' ? `<button class="btn" id="printSash">Print my sash</button>` : `<a class="btn" href="${esc(r.link)}" target="_blank" rel="noopener">Claim it</a>`)
          : `<p class="tiny">${r.at-n} more to go.</p>`}
    </div>`;}).join('')}</div>`;
};

V.unlock = () => `<h1>Unlock a Handbook</h1>
  <div class="box" style="max-width:560px">
    <p>Bought a handbook, a monthly pack, or the Troop Pass from the NeuroScouts shop? Your code is in your order email.</p>
    <label for="code"><b>Unlock code</b></label>
    <div class="row" style="margin-top:6px"><input type="text" id="code" autocomplete="off" placeholder="your-code-here" style="flex:1;min-width:180px"><button class="btn" id="tryCode">Unlock</button></div>
    <p id="codeMsg" role="status"></p>
  </div>
  <h2>Handbooks</h2>
  <div class="rewards">${M.books.map(pk=>{
    const id=pk.id, n=M.badges.filter(b=>b.b===id).length, open=packOpen(id);
    return `<div class="reward"><span class="tag ${pk.free?'free':open?'':'lock'}">${pk.free?'FREE':open?'UNLOCKED':'LOCKED'}</span>
      <h3 style="margin-top:10px">${esc(pk.name)}</h3><p>${esc(pk.tag)} ${n} badges.</p>
      ${!open?`<a class="btn" href="${esc(pk.shop)}" target="_blank" rel="noopener">Get it in the shop</a>`:''}</div>`;}).join('')}</div>`;

V.settings = () => `<h1>My Sash</h1>
  <div class="box" style="max-width:640px">
    <label for="nm"><b>Scout name</b> (shows on your trophy case and certificates)</label>
    <div class="row" style="margin:6px 0 18px"><input type="text" id="nm" value="${esc(S.name)}" style="flex:1;min-width:180px"><button class="btn" id="saveName">Save</button></div>
    <label class="row" style="gap:8px"><input type="checkbox" id="dys" ${S.dys?'checked':''}> <b>Use the OpenDyslexic font</b></label>
    <label class="row" style="gap:8px;margin-top:8px"><input type="checkbox" id="qConfetti" ${(S.q&&S.q.confetti===false)?'':'checked'}> <b>Confetti when I finish a card</b></label>
  </div>
  <h2>Backup code</h2>
  <div class="box" style="max-width:640px">
    <p>Your badges live on this device only. Copy this code somewhere safe, or paste it into another phone or computer to move your whole sash.</p>
    <textarea id="bk" readonly style="font-size:12px">${btoa(unescape(encodeURIComponent(JSON.stringify(S))))}</textarea>
    <div class="row" style="margin:8px 0 20px"><button class="btn" id="copyBk">Copy my backup code</button></div>
    <label for="rs"><b>Restore from a backup code</b></label>
    <textarea id="rs" placeholder="Paste a backup code here"></textarea>
    <div class="row" style="margin-top:8px"><button class="btn blue" id="restore">Restore</button></div>
  </div>`;

/* ---------- SIDE QUEST SCOUTS ---------- */
const Q = window.SQS;
function qs(){ if(!S.q) S.q={cards:{}, holes:{}, log:[], wallet:0, spent:0, claimed:[], wild:{}, custom:[], tab:'board', stack:'body', confetti:true}; return S.q; }
const dayKey = () => new Date().toISOString().slice(0,10);
function weekNum(d=new Date()){ const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())); const day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day); const y=new Date(Date.UTC(t.getUTCFullYear(),0,1)); return t.getUTCFullYear()+'-'+Math.ceil(((t-y)/86400000+1)/7); }
function hashStr(s){ let h=2166136261; for(const c of s){ h^=c.charCodeAt(0); h=Math.imul(h,16777619);} return h>>>0; }
const isMultiplierDay = () => hashStr('sqs'+dayKey()) % 7 === 0;   // about one day a week, same for everyone
const wildcard = () => Q.wildcards[hashStr('wild'+weekNum()) % Q.wildcards.length];
const qStack = id => Q.stacks.find(s=>s.id===id) || Q.stacks[0];
const totalCards = () => Object.values(qs().cards).reduce((a,b)=>a+b,0);
const qTitle = () => { const n=totalCards(); let t=Q.titles[0]; Q.titles.forEach(x=>{ if(n>=x.at) t=x; }); return t; };
const qLevel = id => { const n=qs().cards[id]||0; let t=Q.levels[0]; Q.levels.forEach(x=>{ if(n>=x.at) t=x; }); return t; };
const walletBal = () => qs().wallet - qs().spent;

let troop=null, troopPending=0, troopTimer=null;
function troopFetch(){ fetch('/api/troop.php',{cache:'no-store'}).then(r=>r.json()).then(j=>{ troop=j; if((location.hash||'')==='#quest') { const el=$('#troopBar'); if(el) route(); } }).catch(()=>{}); }
function troopAdd(n){ troopPending+=n; clearTimeout(troopTimer); troopTimer=setTimeout(()=>{ let send=troopPending; troopPending=0;
  const go=()=>{ if(send<=0) return; const k=Math.min(5,send); send-=k;
    fetch('/api/troop.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({n:k})}).then(r=>r.ok?r.json():null).then(j=>{ if(j) troop=j; go(); }).catch(()=>{}); };
  go(); }, 1500); }

function qPunch(label){
  const q=qs(), st=q.stack, mult=isMultiplierDay()?2:1, H=Q.holesPerCard;
  let finished=0;
  for(let i=0;i<mult;i++){ q.holes[st]=(q.holes[st]||0)+1; if(q.holes[st]>=H){ q.holes[st]=0; q.cards[st]=(q.cards[st]||0)+1; finished++; } }
  q.wallet+=mult; q.log.push({s:st,t:Date.now(),l:label||'',m:mult}); if(q.log.length>300) q.log.shift();
  const beforeTitle=qTitle().name; save(); troopAdd(mult);
  if(finished){ if(q.confetti!==false) confetti(); const nt=qTitle().name; toast(nt!==beforeTitle?`NEW TITLE: ${nt}`:`Card complete! ${qStack(st).name} card #${q.cards[st]}`); }
  else toast(mult>1?`Double punch day! +2`:`Punch! ${label?label:''}`);
  route();
}
function qUndo(){
  const q=qs(), last=[...q.log].reverse().find(x=>x.s===q.stack); if(!last){ toast('Nothing to undo on this card.'); return; }
  if(!confirm('Take back your last punch on this card?')) return;
  q.log.splice(q.log.lastIndexOf(last),1);
  for(let i=0;i<last.m;i++){ if((q.holes[last.s]||0)>0) q.holes[last.s]--; else if((q.cards[last.s]||0)>0){ q.cards[last.s]--; q.holes[last.s]=Q.holesPerCard-1; } }
  q.wallet=Math.max(q.spent,q.wallet-last.m); save(); route();
}

V.quest = () => {
  const q=qs(), tab=q.tab||'board';
  if(!troop) troopFetch();
  const tabs=[['board','Quest Board'],['rewards','Reward Deck'],['mission','Monthly Mission'],['troop','The Troop']];
  let h=`<div class="sqs-hero"><img class="px" src="${P.shieldURI('#E8B021','foot')}" width="62" height="70" alt="">
    <div><div class="pixel" style="font-size:10px;color:var(--mustard)">NEUROSCOUTS PRESENTS</div><h1 style="margin:.2em 0">Side Quest Scouts</h1>
    <p style="margin:0">Punch cards for the small brave stuff. No streaks, no guilt, pause anytime. Every punch also counts toward the whole Troop's monthly goal.</p></div>
    <div class="sqs-title"><span class="pixel">YOUR TITLE</span><b>${esc(qTitle().name)}</b><span>${totalCards()} cards finished</span></div></div>
    ${isMultiplierDay()?'<div class="banner pixel">DOUBLE PUNCH DAY: every punch counts twice today</div>':''}
    <div class="filters" role="group" aria-label="Side Quest Scouts sections">${tabs.map(([k,l])=>`<button class="chip ${tab===k?'on':''}" data-qtab="${k}">${l}</button>`).join('')}
      <button class="chip mercy" id="mercyBtn">Need a break? Mercy card</button></div>`;
  if(tab==='board'){
    const st=qStack(q.stack), holes=q.holes[st.id]||0;
    h+=`<div class="qgrid"><div>
      <h2>Pick a stack</h2><div class="stacks">${Q.stacks.map(s=>`<button class="stackbtn ${s.id===st.id?'on':''}" data-qstack="${s.id}" style="--c:${s.color}">
        <img class="px" src="${P.shieldURI(s.color,s.icon)}" width="34" height="38" alt=""><span><b>${esc(s.name)}</b><small>${esc(qLevel(s.id).name)} · ${q.cards[s.id]||0} cards</small></span></button>`).join('')}</div>
      <div class="box wild"><span class="pixel">THIS WEEK'S WILDCARD</span><p>${esc(wildcard())}</p>
        ${q.wild[weekNum()]?'<p class="tiny"><b>Done this week. +3 punches banked.</b></p>':'<button class="btn" id="wildBtn">I did it (+3 punches)</button>'}</div>
    </div><div>
      <div class="punchcard" style="--c:${st.color}"><div class="pc-head"><img class="px" src="${P.shieldURI(st.color,st.icon)}" width="44" height="50" alt=""><div><span class="pixel">${esc(st.name.toUpperCase())} CARD #${(q.cards[st.id]||0)+1}</span><b>${holes} of ${Q.holesPerCard} punched</b></div></div>
        <div class="holes big">${Array.from({length:Q.holesPerCard},(_,i)=>`<span class="hole ${i<holes?'on':''}"></span>`).join('')}</div>
        <p class="tiny">Tap what you did, or punch for anything that counted to you.</p>
        <div class="presets">${st.presets.map(p=>`<button class="chip" data-qpunch="${esc(p)}">${esc(p)}</button>`).join('')}</div>
        <div class="row" style="margin-top:12px"><button class="btn" data-qpunch="">Punch it</button><button class="btn ghost" id="qUndo">Undo last punch</button></div>
      </div>
      <div class="box" style="margin-top:16px"><span class="pixel">SURPRISE ME</span><p id="sqText">${esc(q.sq||'Tap the button for a random side quest.')}</p>
        <div class="row"><button class="btn blue" id="sqBtn">Draw a side quest</button>${q.sq?'<button class="btn ghost" id="sqDone">Did it, punch it</button>':''}</div></div>
    </div></div>`;
  }
  if(tab==='rewards'){
    const bal=walletBal(), aff=q.affOnly!==false;
    const pool=[...Q.rewards,...q.custom].filter(r=>!aff||r.cost<=bal);
    h+=`<div class="qgrid"><div><div class="box"><span class="pixel">PUNCH WALLET</span><div class="wallet">${bal}</div><p class="tiny">Every punch adds one. Spend them on rewards you pick for yourself.</p></div>
      <div class="box" style="margin-top:16px"><span class="pixel">REWARD DECK</span><p>${esc(q.draw?q.draw.text+' ('+q.draw.cost+' punches)':'Draw a card to see what you could treat yourself to.')}</p>
        <label class="row" style="gap:8px;margin-bottom:10px"><input type="checkbox" id="affOnly" ${aff?'checked':''}> Only draw what I can afford</label>
        <div class="row"><button class="btn" id="drawReward" ${pool.length?'':'disabled'}>Draw a reward</button>${q.draw?`<button class="btn ghost" id="claimReward" ${bal<q.draw.cost?'disabled':''}>Claim it</button>`:''}</div></div></div>
      <div><h2>Rewards</h2>${[...Q.rewards,...q.custom].sort((a,b)=>a.cost-b.cost).map(r=>`<div class="reward ${bal<r.cost?'locked':''}" style="padding:10px 14px;margin-bottom:8px"><b>${r.cost}</b> · ${esc(r.text)} ${r.mine?`<button class="chip" data-delrew="${esc(r.text)}">remove</button>`:''}</div>`).join('')}
      <div class="row" style="margin-top:10px"><input type="text" id="newRew" placeholder="Add your own reward" style="flex:1;min-width:160px"><input type="text" id="newCost" placeholder="cost" style="width:80px"><button class="btn ghost" id="addRew">Add</button></div>
      ${q.claimed.length?`<h3 style="margin-top:16px">Claimed</h3><p class="tiny">${q.claimed.slice(-8).reverse().map(c=>esc(c)).join(' · ')}</p>`:''}</div></div>`;
  }
  if(tab==='mission'){
    const m=Q.missions[Q.missions.length-1], open=packOpen(m.book);
    h+=`<div class="box"><span class="pixel">MONTHLY MISSION · ${esc(m.month.toUpperCase())}</span><h2 style="margin-top:8px">${esc(m.title)}</h2><p><b>The skill:</b> ${esc(m.skill)}</p>
      <h3>Three experiments</h3>${m.experiments.map(x=>`<p><b>${esc(x.name)}.</b> ${esc(x.how)}</p>`).join('')}
      <h3>Community challenge</h3><p>${esc(m.challenge)}</p>
      <div class="row">${open?`<a class="btn" href="#book" data-f="book" data-v="${m.book}">See this month's badges</a>`:`<a class="btn" href="${esc(Q.passUrl)}" target="_blank" rel="noopener">Get the Troop Pass</a>${m.pack?`<a class="btn ghost" href="${esc(m.pack)}" target="_blank" rel="noopener">Just this month ($3)</a>`:''}<a class="btn ghost" href="#unlock">I have a code</a>`}</div>
      <p class="tiny muted" style="margin-top:10px">The experiments and challenge are free for everyone. The Troop Pass opens every month's collectible badge pack, automatically.</p></div>`;
  }
  if(tab==='troop'){
    const t=troop, pct=t?Math.min(100,Math.round(t.monthTotal/t.goal*100)):0;
    h+=`<div class="box" id="troopBar"><span class="pixel">THE TROOP THIS MONTH</span>
      <div class="ladder" style="margin:14px 0 8px"><div class="fill" style="width:${pct}%"></div></div>
      <p><b>${t?t.monthTotal.toLocaleString():'...'}</b> of ${t?t.goal.toLocaleString():'2,000'} punches by Side Quest Scouts everywhere. ${t?`(${t.allTime.toLocaleString()} all time)`:''}</p>
      <p class="tiny muted">Anonymous on purpose: the counter only knows numbers. No names, no profiles, nothing you write ever leaves your device.</p></div>
    <h2>Side Quest Night</h2><div class="box"><p>Once a month we get on a call, everybody draws a side quest, and we do them at the same time with cameras optional. Before we hang up, everyone sends one message to someone in their orbit while the room is still on.</p>
      <p><b>It is free.</b> Sign up and the link comes to your inbox, so it never sits on a public page.</p>
      ${Q.nightSignup?`<a class="btn" href="${esc(Q.nightSignup)}" target="_blank" rel="noopener">Sign up for Side Quest Night</a>`:`<a class="btn" href="mailto:alora2003@neuroscouts.org?subject=Side%20Quest%20Night">Email me for the link</a>`}</div>
    <h2>Join the Troop</h2><div class="rewards">
      <div class="reward"><div class="need">FREE</div><h3 style="margin-top:8px">Scout</h3><p>The whole game on this site, Side Quest Night every month, and the monthly experiments and challenge.</p></div>
      <div class="reward"><div class="need">$3 / MONTH</div><h3 style="margin-top:8px">Troop Pass</h3><p>One code that opens every monthly collectible badge pack, now and every month after. Enter it once and new packs just show up.</p></div>
      <div class="reward"><div class="need">$8 / MONTH</div><h3 style="margin-top:8px">Quest Captain</h3><p>The Troop Pass, plus 10% off everything in the NeuroScouts shop while you're a member, and the members Discord.</p></div>
      <div class="reward"><div class="need">$13 / MONTH</div><h3 style="margin-top:8px">Deck of the Month</h3><p>Everything in Quest Captain, plus a new Dopamine Farming deck in your app every month.</p></div></div>
      <p class="tiny" style="margin-top:12px">Just want one month's badges? ${Q.missions[Q.missions.length-1].pack?`<a href="${esc(Q.missions[Q.missions.length-1].pack)}" target="_blank" rel="noopener">Grab that pack by itself for $3</a>, no subscription.`:''} Can't pay right now? Email alora2003@neuroscouts.org and you'll get the Troop Pass. Nobody has to explain why.</p>
      <div class="row" style="margin-top:14px"><a class="btn" href="${esc(Q.passUrl)}" target="_blank" rel="noopener">Troop Pass</a><a class="btn ghost" href="https://neuroscouts.org/products/side-quest-scouts-quest-captain" target="_blank" rel="noopener">Quest Captain</a><a class="btn ghost" href="https://neuroscouts.org/products/side-quest-scouts-deck-of-the-month" target="_blank" rel="noopener">Deck of the Month</a>${S.pass?'<span class="tiny"><b>Your Troop Pass is active on this device.</b></span>':'<span class="tiny muted">No streaks, no guilt, pause or cancel anytime.</span>'}</div>`;
  }
  return h;
};

document.addEventListener('click', e=>{
  const t=e.target.closest('button, a'); if(!t) return; const q=qs();
  if(t.dataset.qtab){ q.tab=t.dataset.qtab; save(); route(); return; }
  if(t.dataset.qstack){ q.stack=t.dataset.qstack; save(); route(); return; }
  if(t.dataset.qpunch!==undefined){ qPunch(t.dataset.qpunch); return; }
  if(t.id==='qUndo'){ qUndo(); return; }
  if(t.id==='mercyBtn'){ openModal(`<h2>Mercy card</h2><p style="font-size:19px;text-align:center;margin:18px 0">${esc(Q.mercy[Math.floor(Math.random()*Q.mercy.length)])}</p><p class="tiny muted" style="text-align:center">Drawing mercy never costs you a punch.</p><div class="row" style="justify-content:center"><button class="btn" onclick="document.getElementById('modal').hidden=true">Okay</button></div>`); return; }
  if(t.id==='wildBtn'){ q.wild[weekNum()]=1; q.wallet+=3; save(); troopAdd(3); if(q.confetti!==false) confetti(); toast('Wildcard done! +3 punches'); route(); return; }
  if(t.id==='sqBtn'){ q.sq=Q.sideQuests[Math.floor(Math.random()*Q.sideQuests.length)]; save(); route(); return; }
  if(t.id==='sqDone'){ const l=q.sq; q.sq=''; qPunch(l); return; }
  if(t.id==='drawReward'){ const bal=walletBal(), aff=q.affOnly!==false; const pool=[...Q.rewards,...q.custom].filter(r=>!aff||r.cost<=bal); if(pool.length){ q.draw=pool[Math.floor(Math.random()*pool.length)]; save(); route(); } return; }
  if(t.id==='claimReward'){ if(q.draw && walletBal()>=q.draw.cost){ q.spent+=q.draw.cost; q.claimed.push(q.draw.text); q.draw=null; save(); if(q.confetti!==false) confetti(); toast('Reward claimed. Enjoy it, you earned it.'); route(); } return; }
  if(t.id==='addRew'){ const tx=$('#newRew').value.trim(), c=parseInt($('#newCost').value,10); if(tx&&c>0){ q.custom.push({text:tx,cost:c,mine:true}); save(); route(); } else toast('Add a reward and a punch cost.'); return; }
  if(t.dataset.delrew){ q.custom=q.custom.filter(r=>r.text!==t.dataset.delrew); save(); route(); return; }
});
document.addEventListener('change', e=>{ if(e.target.id==='affOnly'){ qs().affOnly=e.target.checked; save(); route(); } if(e.target.id==='qConfetti'){ qs().confetti=e.target.checked; save(); } });

/* ---------- router ---------- */
function route(){
  let v=(location.hash||'#home').slice(1);
  if(v==='print-sash'){ printSash(); history.replaceState(null,'','#trophy'); v='trophy'; }
  if(!V[v]) v='home';
  $('#main').innerHTML = V[v]();
  document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('on', a.dataset.v===v));
  const on=document.querySelector('.tabs a.on'); if(on) on.scrollIntoView({block:'nearest',inline:'nearest'});
  renderChip();
}
let lastView='';
window.addEventListener('hashchange', ()=>{ route(); const v=location.hash; if(v!==lastView){ window.scrollTo(0,0); $('#main').focus({preventScroll:true}); } lastView=v; });

/* ---------- events (delegated) ---------- */
document.addEventListener('click', async e=>{
  const t=e.target.closest('button, a'); if(!t) return;
  if(t.dataset.badge){ badgeModal(t.dataset.badge); return; }
  if(t.dataset.f){ bookFilter[t.dataset.f]=t.dataset.v; route(); return; }
  if(t.dataset.dex){ dexBook=t.dataset.dex; route(); return; }
  if(t.dataset.awardCert){ const c=M.certificates.find(x=>x.id===t.dataset.awardCert); (S.certs[c.id]=S.certs[c.id]||[]).push(today()); save(); confetti(); toast(`Certificate: ${c.name}!`); route(); return; }
  if(t.dataset.printCert){ printCert(t.dataset.printCert); return; }
  if(t.dataset.cert){ printCert(t.dataset.cert); return; }
  if(t.dataset.stamp){ const id=t.dataset.stamp, ta=document.querySelector(`[data-pnote="${id}"]`); S.passport[id]={date:today(), note:ta?ta.value:''}; save(); confetti(); toast('Passport stamped!'); route(); return; }
  if(t.dataset.unstamp){ const p=S.passport[t.dataset.unstamp]; if(p) p.date=null; save(); route(); return; }
  if(t.dataset.copy){ copy(t.dataset.copy); return; }
  if(t.id==='printSash'){ printSash(); return; }
  if(t.id==='printPassport'){ printPassport(); return; }
  if(t.id==='tryCode'){ tryCode(); return; }
  if(t.id==='saveName'){ S.name=$('#nm').value.trim(); save(); toast('Saved, Scout '+(S.name||'')); return; }
  if(t.id==='copyBk'){ copy($('#bk').value); return; }
  if(t.id==='restore'){
    try{ const d=JSON.parse(decodeURIComponent(escape(atob($('#rs').value.trim())))); S=Object.assign(blank(), d); save(); document.body.classList.toggle('dys',!!S.dys); toast('Sash restored!'); route(); }
    catch(err){ toast("That code didn't work. Check it copied completely."); }
    return;
  }
});
document.addEventListener('change', e=>{
  if(e.target.id==='dys'){ S.dys=e.target.checked; document.body.classList.toggle('dys',S.dys); save(); }
});
document.addEventListener('input', e=>{
  if(e.target.id==='bsearch'){ bookFilter.q=e.target.value; clearTimeout(window._bs); window._bs=setTimeout(()=>{ route(); const i=$('#bsearch'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length);} },250); return; }
  const id=e.target.dataset && e.target.dataset.pnote; if(!id) return;
  S.passport[id]=S.passport[id]||{date:null}; S.passport[id].note=e.target.value;
  try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(err){}
});
document.addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.id==='code') tryCode(); });

function copy(txt){
  (navigator.clipboard? navigator.clipboard.writeText(txt) : Promise.reject()).then(()=>toast('Copied!'), ()=>{ prompt('Copy this:', txt); });
}
async function sha(s){ const b=await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
async function tryCode(){
  const raw=$('#code').value.trim().toLowerCase(); if(!raw) return;
  const h=await sha(raw);
  if(window.SQS && h===SQS.passHash){ S.pass=true; save(); confetti(); toast('Troop Pass active! Every monthly pack is yours.');
    const m=SQS.missions.filter(x=>passCovers(x.book)).pop(); if(m){ bookFilter.book=m.book; location.hash='#book'; } else route(); return; }
  const hit=M.books.find(pk=>pk.codeHash===h);
  if(hit){ if(!S.unlocked.includes(hit.id)) S.unlocked.push(hit.id); save(); confetti(); toast(`Unlocked: ${hit.name}`); bookFilter.book=hit.id; location.hash='#book'; }
  else $('#codeMsg').textContent="That code didn't match a pack. Check for typos, or email alora2003@neuroscouts.org and we'll sort it out.";
}

/* ---------- printing (ink-light) ---------- */
function doPrint(html){ $('#printArea').innerHTML=html; setTimeout(()=>window.print(),150); }
function printCert(id){
  const c=M.certificates.find(x=>x.id===id); const who=S.name || prompt('Whose name goes on the certificate?','') || 'A Very Brave Scout';
  doPrint(`<div class="pcert"><img src="${P.stampURI(c.icon,'#000000')}" alt="">
    <div>NeuroScouts Certificate of Small Heroics</div>
    <div class="pt">${esc(c.name.toUpperCase())}</div><div>is hereby awarded to</div>
    <div class="who">${esc(who)}</div><div>${esc(c.line)}</div>
    <p style="margin-top:24px">${esc(nice(today()))} &nbsp;·&nbsp; Self-awarding is official.</p></div>`);
}
function printSash(){
  const eb=M.badges.filter(b=>isEarned(b.id));
  if(!eb.length){ toast('Earn a badge first!'); return; }
  doPrint(`<h2 style="font-family:Pixel;font-size:12pt">${esc(S.name||'My')} NeuroScouts Sash</h2>
    <div class="pgrid">${eb.map(b=>`<div><img src="${badgeImg(b)}" alt=""><br>${esc(b.n)}</div>`).join('')}</div>`);
}
function printPassport(){
  doPrint(`<h2 style="font-family:Pixel;font-size:12pt">The NeuroScouts Passport · ${esc(S.name||'')}</h2>
  <div class="ppass">${M.passport.map(p=>{ const st=S.passport[p.id]||{};
    return `<div class="pp"><div class="circ">${st.date?`<img src="${P.stampURI(p.stamp,'#000000')}" alt="">`:''}</div>
      <h4>${esc(p.type.toUpperCase())}: ${esc(p.title)}</h4><div>${esc(p.task)}</div><p><i>${esc(p.prompt)}</i></p>
      ${st.note?`<p>${esc(st.note)}</p>`:'<div class="lines"></div>'}</div>`;}).join('')}</div>`);
}

route(); lastView=location.hash;
})();
