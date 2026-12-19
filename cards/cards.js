(function(){
const KEY = "ns-cards-v1", P = window.PIX;
const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const todayC = () => new Date(Date.now()-6*3600e3).toISOString().slice(0,10); // Central-ish, for release dates
const today = () => { const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
let S; try { S = Object.assign({unlocked:[], log:[], redraws:{}, dys:false}, JSON.parse(localStorage.getItem(KEY)||"{}")); } catch(e){ S = {unlocked:[], log:[], redraws:{}, dys:false}; }
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };
const DECKS = (window.DECKS||[]).filter(d => !d.opens || d.opens <= todayC());
const D = {}; DECKS.forEach(d => D[d.id]=d);
const isOpen = d => !d.codeHash || S.unlocked.includes(d.id);
const pool = (d, cat) => d.cards.map((c,i)=>({...c, i})).filter(c => (isOpen(d) || c.s) && (!cat || c.c===cat));
let view = {deck:null, cat:null, card:null};

function toast(t){ const el=$('#toast'); el.textContent=t; el.style.display='block'; clearTimeout(toast.t); toast.t=setTimeout(()=>el.style.display='none',2400); }
function icon(d, size){ return P ? `<img class="px" src="${P.shieldURI(d.color, d.icon)}" width="${size}" height="${Math.round(size*1.125)}" alt="">` : ''; }

function shelf(){
  const harvest = S.log.filter(l=>l.date===today()).length;
  return `<h1>Draw a card. Do the thing.</h1>
  <p class="muted">Pick a deck, draw one card, and either do it or redraw. Every card you finish goes in your harvest log. No streaks, no guilt.</p>
  ${harvest?`<p><b>Today's harvest: ${harvest} card${harvest>1?'s':''}.</b> That counts.</p>`:''}
  <div class="shelf">${DECKS.map(d=>`<button class="deck" style="--deck:${d.color}" data-deck="${d.id}">
    ${icon(d,44)}<span class="k">${esc(d.kicker.toUpperCase())}</span><h3>${esc(d.name)}</h3><span>${esc(d.tag)}</span>
    <span class="badge ${isOpen(d)?'open':''}">${isOpen(d)?'UNLOCKED':'3 FREE SAMPLE CARDS'}</span></button>`).join('')}</div>
  <div class="box" id="unlock"><h2>Have a code?</h2><p class="tiny">Your deck code is printed in the PDF you bought from the NeuroScouts shop, on the How To card.</p>
    <div class="row"><input type="text" id="code" placeholder="type your code" autocomplete="off" aria-label="Deck code"><button class="btn" id="codeBtn">Unlock</button></div><p class="tiny" id="codeMsg"></p></div>
  ${S.log.length?`<div class="box"><h2>Harvest log</h2><ul class="log">${S.log.slice(-12).reverse().map(l=>`<li><b>${esc(l.t)}</b> <span class="muted tiny">${esc((D[l.d]||{}).name||'')} · ${esc(l.date)}</span></li>`).join('')}</ul>
  <p class="tiny muted">${S.log.length} cards harvested all time.</p></div>`:''}`;
}

function deckView(){
  const d = D[view.deck]; if(!d) { view.deck=null; return shelf(); }
  const cats = [...new Set(d.cards.map(c=>c.c))];
  const showCats = cats.length > 1 && cats.length < 6;
  const c = view.card!=null ? d.cards[view.card] : null;
  const open = isOpen(d);
  const card = c ? `<div class="card flip" style="--deck:${d.color}"><span class="n">${esc(d.name.toUpperCase())} · ${String(view.card+1).padStart(2,'0')}</span>
      ${showCats?`<div class="cat">${esc(c.c)}</div>`:''}<h2>${esc(c.t)}</h2><p>${esc(c.x)}</p><div class="cf">${esc(d.kicker)}</div></div>`
    : `<div class="card back" style="--deck:${d.color}">${icon(d,96)}<span class="pixel" style="font-size:12px">${esc(d.name.toUpperCase())}</span><span class="muted">Tap Draw a card</span></div>`;
  const rd = S.redraws[today()]||0;
  return `<p><a href="#" data-home="1">&larr; All decks</a></p>
  <h1 style="color:${d.color}">${esc(d.name)}</h1><p class="muted">${esc(d.tag)}</p>
  ${!open?`<div class="box"><b>You're playing the free sample (3 cards).</b> Get the full deck in the NeuroScouts shop. Your code comes in the PDF. <div class="row" style="margin-top:10px"><a class="btn gold" href="${esc(d.shop)}" target="_blank" rel="noopener">Get the full deck</a><a class="btn ghost" href="#unlock" data-home="1">I have a code</a></div></div>`:''}
  ${showCats?`<div class="filters" role="group" aria-label="Pick a section"><button class="chip ${!view.cat?'on':''}" data-cat="">Any</button>${cats.map(x=>`<button class="chip ${view.cat===x?'on':''}" data-cat="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''}
  <div class="stage">${card}</div>
  <div class="row" style="justify-content:center">
    ${c?`<button class="btn gold" id="doneBtn">I did it</button><button class="btn ghost" id="redrawBtn">Redraw${rd>=2?' (free redraws used, go anyway)':''}</button>`:`<button class="btn" id="drawBtn">Draw a card</button>`}
  </div>
  <p class="tiny muted" style="text-align:center;margin-top:14px">Two free redraws a day. After that you can still redraw. It's your deck.</p>`;
}

function route(){ document.body.classList.toggle('dys', !!S.dys); $('#dysBtn').setAttribute('aria-pressed', S.dys?'true':'false');
  $('#main').innerHTML = view.deck ? deckView() : shelf(); }

function draw(){ const d=D[view.deck]; const p=pool(d, view.cat).filter(c=>c.i!==view.card); const list=p.length?p:pool(d,view.cat);
  if(!list.length){ toast('No cards in that section yet.'); return; } view.card = list[Math.floor(Math.random()*list.length)].i; route(); }

async function sha(s){ const b=await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
async function tryCode(){ const raw=($('#code').value||'').trim().toLowerCase(); if(!raw) return;
  const h=await sha(raw); const d=(window.DECKS||[]).find(x=>x.codeHash===h);
  if(d){ if(!S.unlocked.includes(d.id)) S.unlocked.push(d.id); save();
    if(!D[d.id]){ $('#codeMsg').textContent=`Code saved! ${d.name} opens on its release day and will be waiting for you.`; return; }
    toast(`Unlocked: ${d.name}`); view={deck:d.id, cat:null, card:null}; route(); }
  else $('#codeMsg').textContent="That code didn't match a deck. Check for typos, or email alora2003@neuroscouts.org."; }

document.addEventListener('click', e=>{
  const t=e.target.closest('[data-deck],[data-home],[data-cat],#drawBtn,#doneBtn,#redrawBtn,#codeBtn,#dysBtn'); if(!t) return;
  if(t.dataset.deck){ view={deck:t.dataset.deck, cat:null, card:null}; route(); window.scrollTo(0,0); return; }
  if(t.dataset.home){ e.preventDefault(); view={deck:null,cat:null,card:null}; route(); if(t.getAttribute('href')==='#unlock') setTimeout(()=>{ const u=$('#unlock'); if(u) u.scrollIntoView(); },30); return; }
  if(t.dataset.cat!==undefined){ view.cat=t.dataset.cat||null; view.card=null; route(); return; }
  if(t.id==='drawBtn') return draw();
  if(t.id==='redrawBtn'){ S.redraws={[today()]:(S.redraws[today()]||0)+1}; save(); return draw(); }
  if(t.id==='doneBtn'){ const d=D[view.deck], c=d.cards[view.card]; S.log.push({d:d.id, t:c.t, date:today()}); if(S.log.length>500) S.log=S.log.slice(-500); save();
    toast('Harvested! That counts.'); view.card=null; route(); return; }
  if(t.id==='codeBtn') return tryCode();
  if(t.id==='dysBtn'){ S.dys=!S.dys; save(); route(); }
});
document.addEventListener('keydown', e=>{ if(e.key==='Enter' && e.target.id==='code') tryCode(); });
if(P) $('#logo').src = P.shieldURI('#E8B021','star');
route();
})();
