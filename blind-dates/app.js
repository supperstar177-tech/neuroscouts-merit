{
const $ = s => document.querySelector(s), main = $('#main'), root = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const by = id => DATES.find(d => d.id === id);
const KEY = 'ibd.v1';
let S = { book: [], known: [], cur: null, plain: false };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
S.book = S.book.filter(b => by(b.id)); if (S.cur && !by(S.cur.id)) S.cur = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const COURSES = ['Drinks', 'Small plates', 'The main', 'Dessert', 'The reveal'];
const VERDICTS = { second: 'Second date', friends: 'Just friends', window: 'Out the bathroom window' };
let view = 'host', pair = [];

// booth wallpaper and tufting
let w = ''; for (let y = 0; y < 4; y++) for (let x = 0; x < 21; x++) w += `<path d="M${x * 60 + (y % 2) * 30} ${y * 44 + 10}l9 13-9 13-9-13z"/>`;
$('#wallp').innerHTML = w;
let t = ''; for (let x = 252; x < 1000; x += 87) t += `<path d="M${x} 154Q${x - 7} 270 ${x} 400"/>`;
$('#tufts').innerHTML = t;

function go(v) { view = v; draw(); main.focus({ preventScroll: true }); (v === 'host' ? $('header') : main).scrollIntoView(); }
function scene() {
  const met = view === 'date' && S.cur && S.cur.step === 4;
  document.body.className = (view === 'host' ? '' : 'small') + (met ? ' met' : '');
  $('#whot').textContent = met ? by(S.cur.id).name : '';
  $('#scene').setAttribute('aria-label', met ? 'The menu is down. Your date is ' + by(S.cur.id).name + '.' : 'A red restaurant booth under a hanging lamp. Someone sits across the table, hidden behind a tall menu.');
}
function pool(mood) {
  const met = new Set([...S.book.map(b => b.id), ...S.known]);
  return DATES.filter(d => !met.has(d.id) && (!mood || d.moods.includes(mood)));
}
function seat(mood) {
  let p = pool(mood); if (!p.length) p = pool(); if (!p.length) return;
  S.cur = { id: p[Math.floor(Math.random() * p.length)].id, step: 0, r: null, era: null, place: null, note: '', mood: mood || '' };
  save(); go('date');
}

function host() {
  const left = pool().length;
  return `<h2>${left ? 'Somebody brilliant is already sitting down.' : 'You have met everybody in the house.'}</h2>
  <p style="margin-top:12px">${left ? 'You get their ideas first and their name last. Four courses, then the menu drops. What are you in the mood for?' : 'All ' + DATES.length + ' of them. Go seat two together in your little black book and watch what happens.'}</p>
  ${S.cur ? '<div class="row"><button class="btn" data-a="resume">Go back to your table</button></div>' : ''}
  ${left ? `<div class="moods">${MOODS.map(([k, n, s]) => { const c = pool(k).length; return c ? `<button data-seat="${k}"><b>${n}</b>${s}</button>` : ''; }).join('')}
  <button class="any" data-seat=""><b>Surprise me</b>${left} ${left === 1 ? 'stranger' : 'strangers'} left to meet</button></div>` : '<button class="btn" data-a="book">Open the book</button>'}`;
}

function date() {
  const c = S.cur, d = by(c.id), rail = `<ol class="courses">${COURSES.map((n, i) => `<li class="${i < c.step ? 'done' : i === c.step ? 'on' : ''}"${i === c.step ? ' aria-current="step"' : ''}>${n}</li>`).join('')}</ol>`;
  const nav = (label, ok = true) => `<div class="row">${ok ? `<button class="btn" data-a="next">${label}</button>` : ''}${c.step ? '<button class="btn alt" data-a="back">Back a course</button>' : ''}</div>`;
  const s = [
    () => `<h2>${esc(d.hook)}</h2><p>That is the first thing they say to you. No hello.</p><h3>The ad they placed</h3><p>${esc(d.ad)}</p>${nav('Order something and stay')}`,
    () => `<h2>They lean in.</h2><p class="say">${esc(d.small)}</p><h3>${esc(d.ask)}</h3>
      <div class="opts">${d.r.map((r, i) => `<button data-r="${i}" aria-pressed="${c.r === i}">${esc(r[0])}</button>`).join('')}</div>
      <div aria-live="polite">${c.r !== null ? `<p class="reply">${esc(d.r[c.r][1])}</p>` : ''}</div>${nav('Bring the main', c.r !== null)}`,
    () => `<h2>The big idea, still steaming.</h2><p class="say">${esc(d.big)}</p><h3>To take home</h3><p>${esc(d.home)}</p>${nav('See the dessert menu')}`,
    () => `<h2>The honest part.</h2><p>Over dessert, they tell you what is wrong with them.</p><p class="say">${esc(d.trouble)}</p>
      <h3>Before the menu drops, place your bets</h3><b>When did they live?</b><div class="pick">${ERAS.map((e, i) => `<button data-era="${i}" aria-pressed="${c.era === i}">${e}</button>`).join('')}</div>
      <b>Where were they from?</b><div class="pick">${PLACES.map(p => `<button data-place="${p}" aria-pressed="${c.place === p}">${p}</button>`).join('')}</div>${nav('Lower the menu')}`,
    () => reveal(c, d),
  ][c.step]();
  return rail + `<section class="card">${s}</section>`;
}
function eraOk(d, e) { return Math.floor(d.era) === e || Math.ceil(d.era) === e; }
function bets(c, d) {
  if (c.era === null && !c.place) return '';
  const e = c.era === null ? null : eraOk(d, c.era), p = c.place ? d.place.includes(c.place) : null;
  const n = (e ? 1 : 0) + (p ? 1 : 0), of = (e === null ? 0 : 1) + (p === null ? 0 : 1);
  return `<p><b>${n === of ? (of === 2 ? 'You called both.' : 'You called it.') : n ? 'You called one of two.' : 'You were nowhere near it, and that is delicious.'}</b> ${c.era !== null ? 'You said ' + ERAS[c.era].replace(/^Before/, 'before') + (c.place ? ', ' : '.') : 'You said '}${c.place ? c.place.replace(/^The/, 'the') + '.' : ''}</p>`;
}
function reveal(c, d) {
  const b = S.book.find(x => x.id === d.id);
  return `<h2>${esc(d.name)}</h2><p><b>${esc(d.years)}. ${esc(d.from)}.</b></p>${bets(c, d)}<p>${esc(d.bio)}</p>
  <div class="flags"><div><h3>Green flag</h3>${esc(d.green)}</div><div><h3>Red flag</h3>${esc(d.red)}</div></div>
  <h3>Start here</h3><p>${esc(d.read)}. Or <a href="https://plato.stanford.edu/search/searcher.py?query=${encodeURIComponent(d.name)}">look them up in the Stanford Encyclopedia of Philosophy</a>.</p>
  <label for="note">What are you still chewing on?</label><textarea id="note" placeholder="The idea that got you, or the one you want to fight">${esc(c.note || (b && b.note) || '')}</textarea>
  <h3>So? How was it?</h3><div class="row" style="margin-top:8px">${Object.entries(VERDICTS).map(([k, v]) => `<button class="btn${k === 'second' ? '' : ' alt'}" data-v="${k}">${v}</button>`).join('')}<button class="btn alt" data-a="known">We already knew each other</button></div>`;
}

function book() {
  const seconds = S.book.filter(b => b.verdict === 'second'), tally = {};
  seconds.forEach(b => by(b.id).moods.forEach(m => tally[m] = (tally[m] || 0) + 1));
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1]), best = top.filter(x => x[1] === (top[0] || [])[1]);
  const type = seconds.length >= 3 && best.length <= 2 ? `<p>You have a type: people who will not shut up about <b>${best.map(x => MOODS.find(m => m[0] === x[0])[1].toLowerCase()).join(' and ')}</b>.</p>` : '';
  let h = `<section class="card"><h2>Little black book</h2>`;
  if (!S.book.length) return h + `<p>Nobody in here yet. Go on one date and come back with a name.</p><button class="btn" data-a="host">Find me a date</button></section>`;
  h += `<p>${S.book.length} of ${DATES.length} met. ${seconds.length} called for a second date.</p>${type}`;
  h += S.book.slice().reverse().map(b => { const d = by(b.id); return `<div class="entry"><h3>${esc(d.name)}</h3><p><b>${VERDICTS[b.verdict]}.</b> ${esc(d.hook)}</p>${b.note ? `<p>Your note: ${esc(b.note)}</p>` : ''}<div class="row" style="margin-top:8px"><button class="btn alt" data-again="${d.id}">Relive the date</button><button class="btn alt" data-copy="${d.id}">Copy to share</button></div></div>`; }).join('') + '</section>';
  h += `<section class="card"><h2>Double date</h2>`;
  if (S.book.length < 2) return h + '<p>Meet one more person and you can seat two of them at the same table.</p></section>';
  if (!pair.length || pair.some(id => !S.book.find(b => b.id === id))) pair = S.book.slice(-2).map(b => b.id);
  const sel = i => `<div><label for="p${i}">${i ? 'Across from' : 'Seat'}</label><select id="p${i}">${S.book.map(b => `<option value="${b.id}"${pair[i] === b.id ? ' selected' : ''}>${esc(by(b.id).name)}</option>`).join('')}</select></div>`;
  h += `<p>Two of your dates, one table. You play both of them.</p><div class="duo">${sel(0)}${sel(1)}</div>`;
  if (pair[0] === pair[1]) h += '<p style="margin-top:16px">That is one person having dinner alone, which is also valid. Pick somebody else to hear an argument.</p>';
  else h += [[0, 1], [1, 0]].map(([a, z]) => { const A = by(pair[a]), Z = by(pair[z]); return `<h3>${esc(A.name)} asks:</h3><p class="say">${esc(A.bring)}</p><p><b>How does ${esc(Z.name)} answer?</b> Remember, this is somebody who says: ${esc(Z.hook)}</p>`; }).join('');
  return h + '</section>';
}

function draw() {
  if (view === 'date' && !S.cur) view = 'host';
  main.innerHTML = { host, date, book }[view](); scene();
  root.classList.toggle('plain', S.plain); $('#font').textContent = S.plain ? 'OpenDyslexic' : 'Plain font'; $('#font').setAttribute('aria-pressed', S.plain);
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const q = b.dataset, c = S.cur;
  if (b.id === 'navhost') return go('host');
  if (b.id === 'navbook') return go('book');
  if (b.id === 'font') { S.plain = !S.plain; save(); return draw(); }
  if ('seat' in q) return seat(q.seat);
  if (q.a === 'host' || q.a === 'book') return go(q.a);
  if (q.a === 'resume') return go('date');
  if (q.a === 'next') { c.step++; save(); return go('date'); }
  if (q.a === 'back') { c.step--; save(); return go('date'); }
  let sel = '';
  if (q.r) { c.r = +q.r; sel = `[data-r="${q.r}"]`; }
  else if (q.era) { c.era = c.era === +q.era ? null : +q.era; sel = `[data-era="${q.era}"]`; }
  else if (q.place) { c.place = c.place === q.place ? null : q.place; sel = `[data-place="${q.place}"]`; }
  if (sel) { save(); draw(); return $(sel).focus({ preventScroll: true }); }
  if (q.v) {
    const old = S.book.find(x => x.id === c.id), rec = { id: c.id, verdict: q.v, note: $('#note').value.trim() };
    if (old) Object.assign(old, rec); else S.book.push(rec);
    S.cur = null; pair = []; save(); return go('book');
  }
  if (q.a === 'known') { if (!S.known.includes(c.id)) S.known.push(c.id); const m = c.mood; S.cur = null; save(); return pool().length ? seat(m) : go('host'); }
  if (q.again) { const o = S.book.find(x => x.id === q.again); S.cur = { id: q.again, step: 0, r: null, era: null, place: null, note: o.note, mood: '' }; save(); return go('date'); }
  if (q.copy) {
    const d = by(q.copy), o = S.book.find(x => x.id === q.copy);
    const txt = `I went on an intellectual blind date with ${d.name} (${d.years}).\nTheir whole deal: ${d.hook}\nGreen flag: ${d.green}\nRed flag: ${d.red}\nVerdict: ${VERDICTS[o.verdict]}.`;
    try { await navigator.clipboard.writeText(txt); b.textContent = 'Copied'; } catch (x) { b.textContent = 'Copy was blocked'; }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'note' && S.cur) { S.cur.note = e.target.value; save(); } });
document.addEventListener('change', e => { const m = /^p([01])$/.exec(e.target.id); if (m) { pair[+m[1]] = e.target.value; draw(); $('#' + e.target.id).focus({ preventScroll: true }); } });

const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ view, S }));
const start = d => { if (d && d.S) { S = Object.assign(S, d.S); view = d.view; } else if (S.cur && S.cur.step) view = 'date'; draw(); };
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
}
