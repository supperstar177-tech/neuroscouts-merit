{
// Shop link for the printable. Empty it to hide the red band.
const PRINTABLE = 'https://neuroscouts.org/products/encyclopedia-of-unreasonable-accommodations?utm_source=encyclopedia&utm_medium=site';

const E = window.ENC, byId = new Map(E.map(e => [e.id, e])), byTitle = new Map(E.map(e => [e.t, e]));
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const NEEDS = {
  food: 'Feeding myself', sleep: 'Sleep and mornings', start: 'Starting things', focus: 'Staying focused',
  memory: 'Losing and forgetting', time: 'Time and lateness', clean: 'Cleaning and laundry', sensory: 'Too loud, bright, itchy',
  rest: 'Being out of energy', people: 'People', feelings: 'Big feelings', body: 'Body care and doctors',
  out: 'Leaving the house', work: 'Work, school, email', decide: 'Deciding'
};
// Words people type, mapped to words the entries use. "#x" boosts a whole need.
const SYN = {
  start: '#start initiation', begin: '#start', procrastinate: '#start', procrastination: '#start', stuck: '#start #decide', motivation: '#start', motivated: '#start', avoid: '#start dread', avoiding: '#start dread', lazy: '#start shame', executive: '#start',
  focus: '#focus attention', concentrate: '#focus attention', distracted: '#focus tabs', distraction: '#focus', adhd: '#focus #start #memory', bored: '#focus novelty',
  loud: '#sensory noise sound', noise: '#sensory headphones', noisy: '#sensory noise', bright: '#sensory light', lights: '#sensory light', itchy: '#sensory tags scratchy', clothes: 'outfit wearing dressed', texture: '#sensory', overstimulated: '#sensory overload overwhelmed', overwhelmed: '#sensory #feelings overwhelm', overwhelm: '#sensory #feelings overwhelmed', overload: '#sensory', autism: '#sensory', autistic: '#sensory', smell: 'scent smells mask',
  meltdown: 'shutdown overwhelmed nest', shutdown: 'meltdown overwhelmed nonverbal', nonverbal: 'words card script',
  tired: '#rest fatigue energy', exhausted: '#rest fatigue energy', fatigue: '#rest energy', burnout: '#rest depleted recovery', burned: '#rest', energy: '#rest', spoons: '#rest energy', pain: '#rest chronic', pots: '#rest standing dizziness', eds: '#rest hypermobility', dizzy: '#rest dizziness standing', sick: '#rest', depressed: '#rest #feelings hard', depression: '#rest #feelings hard',
  bed: '#sleep morning bedtime wake', wake: '#sleep morning', waking: '#sleep morning', morning: '#sleep mornings', mornings: '#sleep', sleep: '#sleep bedtime', insomnia: '#sleep', night: '#sleep',
  eat: '#food meal eating', eating: '#food meal', food: '#food', hungry: '#food appetite', cook: '#food cooking', cooking: '#food', dinner: '#food', lunch: '#food', breakfast: '#food', groceries: '#food grocery', meals: '#food', appetite: '#food', drink: 'water hydration', thirsty: 'water hydration', dehydrated: 'water hydration',
  shower: 'hygiene bathing', showering: 'shower hygiene', hygiene: 'shower teeth dry', bath: 'shower tub', teeth: 'toothbrush brushing', hair: 'shampoo', doctor: 'appointment medical', doctors: 'appointment medical', meds: 'pill medication', medication: 'pill meds', medicine: 'pill medication meds', pills: 'pill medication',
  lose: '#memory lost searching', losing: '#memory lost', lost: '#memory', keys: 'key', forget: '#memory forgotten', forgetting: '#memory', forgetful: '#memory', remember: '#memory remembering', memory: '#memory', phone: 'calls texts voicemail',
  late: '#time lateness', time: '#time', deadline: '#time', deadlines: '#time deadline', blindness: '#time', schedule: '#time calendar',
  clean: '#clean cleaning tidy', cleaning: '#clean tidy', messy: '#clean', mess: '#clean', laundry: 'folding clothes basket socks', dishes: 'plate dishwashing pan', tidy: '#clean', clutter: '#clean bin', trash: 'garbage', house: 'home',
  people: '#people', social: '#people', party: '#people event leave', friends: '#people friend', talk: '#people', talking: '#people', anxiety: '#feelings anxious dread', anxious: '#feelings anxiety dread', scared: 'dread fear', say: 'script no', crowd: 'crowded crowds', crowds: 'crowded',
  sad: '#feelings crying hard', cry: 'crying', angry: '#feelings frustration yell', mad: '#feelings frustration yell', upset: '#feelings', feelings: '#feelings', guilt: 'shame permission guilty', shame: 'guilt permission', rejection: 'rejections', stress: '#feelings',
  leave: '#out', leaving: '#out', errands: '#out', store: '#out grocery shopping', travel: '#out trip', driving: 'car', car: 'driving parked',
  work: '#work', job: '#work', school: '#work class', class: '#work classrooms', email: 'emails inbox', emails: 'email inbox', meeting: 'meetings call', meetings: 'meeting call', call: 'calls phone', calls: 'call phone', reading: 'read dyslexia', read: 'reading audiobooks', dyslexia: '#work reading', writing: 'draft typing handwriting', bills: 'autopay paperwork', money: 'bills fees', mail: 'letters', paperwork: 'forms',
  decide: '#decide', choose: '#decide choices', choosing: '#decide', decision: '#decide', decisions: '#decide', overthinking: '#decide', stim: 'fidget stimming', fidget: 'stim', bra: 'underwire', migraine: 'light tinted', kids: 'childhood'
};
const STOP = new Set('i im my me a an the to of and or in on at is it its am are do dont does cant can cannot wont not no be too so for with when what how why get out up off have has that this just really very keep feel feeling like need want help being all always never im ive if from about there things thing something stuff go going make making because day everything anything doing hate hates bad hard enough much'.split(' '));
const NOT_LITERAL = new Set(['pots', 'eds']);
const clean = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const stem = w => w.length > 4 ? w.replace(/(ing|ers|er|ies|es|ed|s|y)$/, '') : w.replace(/s$/, '');
const bag = s => clean(s).split(' ').map(stem);
const IDX = E.map(e => ({ e, t: bag(e.t), w: bag(e.w), y: bag(e.y), p: bag(e.p), full: clean(e.t) }));
const VOCAB = [...new Set([...Object.keys(SYN), ...E.flatMap(e => clean(e.t + ' ' + e.w + ' ' + e.y).split(' '))])].filter(w => w.length > 3);

const near = (a, b) => { // edit distance, with neighbouring letters swapped counting once
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
};
const has = (list, w) => list.some(x => x === w || (w.length > 3 && x.startsWith(w)));
const weigh = (x, w) => (has(x.t, w) ? 10 : 0) + (has(x.w, w) ? 4 : 0) + (has(x.y, w) ? 2 : 0) + (has(x.p, w) ? 2 : 0);

function search(raw) {
  const all = clean(raw).split(' ').filter(Boolean);
  let words = all.filter(w => !STOP.has(w)); if (!words.length) words = all;
  const fixed = {};
  words = words.map(w => {
    if (SYN[w] || w.length < 4 || IDX.some(x => weigh(x, stem(w)))) return w;
    let best = null, score = w.length > 6 ? 3 : 2;
    for (const v of VOCAB) if (Math.abs(v.length - w.length) < 3) { const n = near(w, v); if (n < score) { score = n; best = v; } }
    if (best) fixed[w] = best; return best || w;
  });
  const q = clean(raw), hits = [];
  for (const x of IDX) {
    let s = 0, matched = 0;
    for (const w of words) {
      const syn = (SYN[w] || '').split(' ').filter(Boolean), tags = syn.filter(k => k[0] === '#').map(k => k.slice(1));
      // A word that names a whole need counts for less in entries outside that need.
      let n = NOT_LITERAL.has(w) ? 0 : weigh(x, stem(w)) * (!tags.length || tags.some(k => x.e.n.includes(k)) ? 1.5 : .25);
      for (const k of syn) n += k[0] === '#' ? (x.e.n.includes(k.slice(1)) ? 3 : 0) : weigh(x, stem(k)) * .5;
      if (n) matched++; s += n;
    }
    if (q.length > 2 && x.full.includes(q)) s += 40;
    if (s) hits.push([s * (1 + matched / words.length), x.e]);
  }
  hits.sort((a, b) => b[0] - a[0]);
  const floor = hits.length ? hits[0][0] * .16 : 0;
  return { list: hits.filter(h => h[0] >= floor).map(h => h[1]), fixed, words };
}

/* saved marks */
const KEY = 'neuroscouts.encyclopedia.v1';
let S = { tried: [], keep: [], own: [], plain: false };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

/* drawing */
let view = { kind: 'letter', v: 'A' }, items = [], shown = 0, hl = [];
const STEP = 24;
const light = s => {
  const h = esc(s); if (!hl.length) return h;
  return h.replace(/[A-Za-z]+(?![a-z#0-9]*;)/g, w => hl.includes(stem(w.toLowerCase())) ? `<mark>${w}</mark>` : w);
};
const card = (e, one) => `<article class="${one ? 'one' : ''}" data-id="${e.id}"><h3><a href="#${e.id}">${light(e.t)}</a></h3>
<p>${light(e.w)}</p><p class="why">${light(e.y)}</p><p class="ok">${light(e.p)}</p>
<p class="see">See also: ${e.s.map(t => `<a href="#${byTitle.get(t).id}">${esc(t)}</a>`).join(' ')}</p>
<div class="boxes"><label><input type="checkbox" data-k="tried" ${S.tried.includes(e.id) ? 'checked' : ''}>Tried</label><label><input type="checkbox" data-k="keep" ${S.keep.includes(e.id) ? 'checked' : ''}>Keeper</label></div></article>`;
function page(reset) {
  if (reset) { shown = 0; $('list').innerHTML = ''; }
  const next = items.slice(shown, shown + STEP); shown += next.length;
  $('list').insertAdjacentHTML('beforeend', next.map(e => card(e, view.kind === 'entry')).join(''));
  $('more').hidden = shown >= items.length;
  $('more').textContent = `Turn the page (${items.length - shown} more)`;
}
function show(v, move) {
  view = v; hl = []; let title, note = '';
  if (v.kind === 'letter') { items = E.filter(e => e.l === v.v); title = `Volume ${v.v}`; note = items.length === 1 ? '1 entry' : `${items.length} entries`; }
  if (v.kind === 'need') { items = E.filter(e => e.n.includes(v.v)); title = NEEDS[v.v]; note = `${items.length} entries`; }
  if (v.kind === 'entry') { const e = byId.get(v.v); items = [e]; title = `Volume ${e.l}`; note = 'One entry. Pull a volume or search to see more.'; }
  if (v.kind === 'search') {
    const r = search(v.v); items = r.list; hl = r.words.map(stem);
    title = items.length ? `“${v.v}”` : 'Nobody has written that one yet';
    note = items.length ? `${items.length} ${items.length === 1 ? 'entry' : 'entries'}, best match first` : 'Try fewer words, or a plainer one like “food” or “loud.” Or write the entry yourself in My volume, below.';
    const f = Object.values(r.fixed); if (f.length && items.length) note += `. I read that as “${f.join(' ')}”`;
  }
  $('rh').textContent = title; $('note').textContent = note; page(true);
  const L = v.kind === 'letter' ? v.v : v.kind === 'entry' ? items[0].l : '';
  $('shelf').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === L));
  $('needs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', v.kind === 'need' && b.dataset.n === v.v));
  if (move) { $('results').scrollIntoView(); $('rh').focus({ preventScroll: true }); }
}
const go = (v, hash) => { if (hash && location.hash !== '#' + hash) location.hash = hash; else show(v, true); };
function route(move) {
  const h = decodeURIComponent(location.hash.slice(1));
  if (byId.has(h)) show({ kind: 'entry', v: h }, move);
  else if (/^volume-[a-z]$/.test(h)) show({ kind: 'letter', v: h.slice(-1).toUpperCase() }, move);
  else if (h.startsWith('need-') && NEEDS[h.slice(5)]) show({ kind: 'need', v: h.slice(5) }, move);
  else if (!$('list').innerHTML) show({ kind: 'letter', v: 'A' });
}

const COL = [['#e8452c', '#fff'], ['#ffc93c', '#17120e'], ['#f4efe2', '#17120e'], ['#2a2350', '#fff'], ['#f28db2', '#17120e'], ['#3fb5a3', '#17120e'], ['#8c1f3f', '#fff']];
const HT = [168, 150, 176, 158, 142, 172, 160, 178, 148, 165];
$('shelf').innerHTML = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l, i) => {
  const c = E.filter(e => e.l === l).length, k = COL[(i * 3 + (i / 7 | 0)) % 7];
  return `<button type="button" data-l="${l}" aria-pressed="false" aria-label="Volume ${l}, ${c} entries" style="--w:${(10 + c * .55).toFixed(1)};--h:${HT[i * 7 % 10]}px;--c:${k[0]};--t:${k[1]}">${l}</button>`;
}).join('');
$('needs').innerHTML = Object.entries(NEEDS).map(([k, v]) => `<button type="button" data-n="${k}" aria-pressed="false">${v}</button>`).join('');
$('tries').innerHTML = ['everything is too loud', 'I keep losing my keys', 'too tired to shower', 'scared of phone calls'].map(t => `<button type="button">${t}</button>`).join('');

$('shelf').onclick = e => { const b = e.target.closest('button'); if (b) go({ kind: 'letter', v: b.dataset.l }, 'volume-' + b.dataset.l.toLowerCase()); };
$('needs').onclick = e => { const b = e.target.closest('button'); if (b) go({ kind: 'need', v: b.dataset.n }, 'need-' + b.dataset.n); };
$('tries').onclick = e => { if (e.target.matches('button')) { $('q').value = e.target.textContent; find(true); } };
const find = move => {
  const q = $('q').value.trim(); if (!q) return;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  show({ kind: 'search', v: q }, move);
};
$('look').onsubmit = e => { e.preventDefault(); find(true); };
let wait; $('q').oninput = () => { clearTimeout(wait); wait = setTimeout(() => $('q').value.trim().length > 2 && find(false), 220); };
$('more').onclick = () => page();
$('lucky').onclick = () => { const e = E[Math.random() * E.length | 0]; go({ kind: 'entry', v: e.id }, e.id); };
addEventListener('hashchange', () => route(true));

function mine() {
  $('keep').innerHTML = S.keep.filter(i => byId.has(i)).map(i => `<li><a href="#${i}">${esc(byId.get(i).t)}</a><br><b>${esc(byId.get(i).p)}</b></li>`).join('') || '<li>Nothing yet. Check “Keeper” on any entry and it lands here.</li>';
  $('count').textContent = S.tried.length ? `You have tried ${S.tried.length} of 302.` : '';
  $('ownlist').innerHTML = S.own.map((o, i) => `<article><h3>${esc(o.t)}</h3><p>${esc(o.w)}</p>${o.y ? `<p class="why">${esc(o.y)}</p>` : ''}${o.p ? `<p class="ok">${esc(o.p)}</p><br>` : ''}<button type="button" data-del="${i}">Remove</button></article>`).join('');
}
$('list').onchange = e => {
  const k = e.target.dataset.k; if (!k) return; const id = e.target.closest('article').dataset.id;
  S[k] = S[k].filter(x => x !== id); if (e.target.checked) S[k].push(id); save(); mine();
};
$('own').onsubmit = e => {
  e.preventDefault(); S.own.push({ t: $('o1').value.trim(), w: $('o2').value.trim(), y: $('o3').value.trim(), p: $('o4').value.trim() });
  save(); e.target.reset(); mine(); $('said').textContent = 'Filed.';
};
let gone; $('ownlist').onclick = e => {
  const i = e.target.dataset.del; if (i === undefined) return;
  gone = [+i, S.own.splice(i, 1)[0]]; save(); mine();
  $('said').innerHTML = 'Removed. <button type="button" id="undo">Put it back</button>';
  $('undo').onclick = () => { S.own.splice(gone[0], 0, gone[1]); save(); mine(); $('said').textContent = 'Back on the shelf.'; };
};
$('copy').onclick = async () => {
  const rows = [...S.keep.map(i => byId.get(i)).filter(Boolean), ...S.own].map(e => [e.t, e.w, e.y, e.p].filter(Boolean).join('\n'));
  try { await navigator.clipboard.writeText('My Unreasonable Accommodations\n\n' + rows.join('\n\n')); $('said').textContent = 'Copied.'; } catch (e) { $('said').textContent = 'Your browser blocked the copy. Printing still works.'; }
};
$('print').onclick = () => print();
const face = () => { document.body.classList.toggle('plain', S.plain); $('font').setAttribute('aria-pressed', S.plain); };
$('font').onclick = () => { S.plain = !S.plain; save(); face(); };
if (PRINTABLE) { $('paper').hidden = false; $('buy').href = PRINTABLE; }
face(); mine(); route(!!location.hash);
}
