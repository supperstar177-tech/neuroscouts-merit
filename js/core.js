/* Word Alchemy core: data registry, saved state, spaced repetition, speech, sound, sync. */
const WA = {
  packs: {},
  registerPack(p) { WA.packs[p.id] = Object.assign({ words: [] }, p); },
  addWords(id, rows) { WA.packs[id].words.push(...rows); }
};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = s => s.toLowerCase().trim().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ');
const today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return today(d); };
const DAY = 864e5;
function rngFrom(str) { let h = 1779033703; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19; return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = a => [...new Set(a)];

const TYPES = { p: 'prefix', r: 'root', s: 'suffix', c: 'form' };
const TYPES_LONG = { p: 'Prefix', r: 'Root or base', s: 'Suffix', c: 'Combining form' };
const POS = { v: 'verb', 'n m': 'noun, masculine', 'n f': 'noun, feminine', 'n mf': 'noun, any gender', adj: 'adjective', adv: 'adverb' };
const COLL = { nd: 'Neurodivergence', ps: 'Psychology', nr: 'Neuroscience', ph: 'Philosophy', po: 'Poetry', li: 'Literature', di: 'Disability', da: 'Disability advocacy and justice', ef: 'Executive functioning', ho: 'Household organization', re: 'Relationships', ac: 'Academic writing', bu: 'Business ownership', ev: 'Everyday life' };
/* roots that belong to one family even though the stem changes */
const KIN = { 'sens-': 'sent-', 'clu-': 'inclu-', 'racion-': 'razón', 'lengua': 'lengu-', 'sc-': 'ciencia', 'organ-': 'organiz-' };

/* ---------- saved state ---------- */
const KEY = 'word-alchemy-v1';
const fresh = () => ({ v: 1, xp: 0, found: {}, srs: {}, notes: [], sents: [], les: {}, chal: {}, weeks: {}, days: {}, ach: {}, fam: {}, craft: {}, games: {}, draft: {}, custom: { parts: [], words: [] }, set: { dys: false, size: 100, motion: false, contrast: false, sound: false, level: 'standard', surprise: true, gloss: true, slow: false }, updated: 0 });
let S = fresh(), storageOK = true;
function hydrate(o) { const f = fresh(); const s = Object.assign(f, o || {}); s.set = Object.assign(fresh().set, (o || {}).set); s.custom = Object.assign({ parts: [], words: [] }, (o || {}).custom); return s; }
try { S = hydrate(JSON.parse(localStorage.getItem(KEY) || 'null')); if (matchMedia('(prefers-reduced-motion:reduce)').matches && !S.updated) S.set.motion = true; } catch (e) { storageOK = false; }
let saveT, cloud = null, cloudT;
function save(now) {
  S.updated = Date.now();
  clearTimeout(saveT);
  const w = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); storageOK = true; } catch (e) { storageOK = false; } };
  now ? w() : saveT = setTimeout(w, 150);
  if (cloud) { clearTimeout(cloudT); cloudT = setTimeout(pushCloud, 4000); }
}
addEventListener('pagehide', () => save(true));
/* Combining two copies never loses a discovery */
function mergeState(a, b) {
  a = hydrate(a); b = hydrate(b);
  const newer = a.updated >= b.updated ? a : b, older = newer === a ? b : a, o = hydrate(JSON.parse(JSON.stringify(newer)));
  o.xp = Math.max(a.xp, b.xp);
  for (const k of ['found', 'ach', 'chal', 'fam']) o[k] = Object.assign({}, older[k], newer[k]);
  for (const k in older.srs) { o.srs[k] = o.srs[k] || {}; for (const s in older.srs[k]) if (!o.srs[k][s] || older.srs[k][s].t > o.srs[k][s].t) o.srs[k][s] = older.srs[k][s]; }
  for (const k in older.les) o.les[k] = Object.assign({}, older.les[k], o.les[k], { best: Math.max((older.les[k] || {}).best || 0, (o.les[k] || {}).best || 0) });
  for (const g of ['weeks', 'days', 'craft', 'games']) for (const k in older[g]) { const x = older[g][k], y = o[g][k]; if (y === undefined) o[g][k] = x; else if (typeof x === 'number') o[g][k] = Math.max(x, y); else for (const f in x) if (typeof x[f] === 'number') y[f] = Math.max(x[f], y[f] || 0); }
  const dead = Object.assign({}, a.dead, b.dead); o.dead = dead;
  for (const l of ['notes', 'sents']) { const m = {}; for (const n of [...older[l], ...newer[l]]) if (!dead[n.id]) m[n.id] = n; o[l] = Object.values(m).sort((x, y) => y.t - x.t); }
  for (const l of ['parts', 'words']) { const m = {}; for (const n of [...older.custom[l], ...newer.custom[l]]) m[n[0]] = n; o.custom[l] = Object.values(m); }
  o.updated = Date.now(); return o;
}
async function pushCloud() { if (!cloud) return; try { await cloud.ref.set({ json: JSON.stringify(S), at: Date.now() }); cloud.ok = true; } catch (e) { cloud.ok = false; } }
async function startCloud() {
  if (!window.claude || !claude.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc('data/users/' + id + '/progress'), snap = await ref.get();
    if (snap.metadata && snap.metadata.fromCache) return;
    if (snap.exists) { const d = snap.data(); if (d && d.json) { S = mergeState(S, JSON.parse(d.json)); applySettings(); indexPack(); } }
    cloud = { ref, ok: true }; save(true); if (snap.exists) refreshQuiet();
  } catch (e) { /* stays local */ }
}

/* ---------- index the active pack ---------- */
let PACK, P = {}, W = {}, WORDS = [], BYPART = {}, KEYS = {}, LOOSE = {}, FAMS = {}, IMP = {}, CORE = [], BONUS = [], CODE = {};
/* A tile stands for a word family, so a missing ending can be restored: des- + hac- is enough for deshacer */
const ENDS = new Set(['-o', '-a', '-e', '-ar', '-er', '-ir', '-ado', '-ido', '-ia']);
const looseKey = ids => ids.filter((x, i) => !ENDS.has(x) && !(x === '-able' && ids[i - 1] === 'sens-'));
const surf = id => id.replace(/[-\d]/g, ''), label = id => (P[id] && P[id].lab) || id.replace(/\d|-(?=2$)/g, '');
function makeWord(c, own) {
  const seg = c[2].split(/\s+/).filter(Boolean).map(t => { if (t[0] === '~') return { link: true, s: t.slice(1) }; const [id, s] = t.split('='); return { id, s: s || surf(id) }; });
  return { w: c[0], pos: c[1], seg, ids: seg.filter(x => !x.link).map(x => x.id), g: c[3], es: c[4], en: c[5], tags: (c[6] || '').split(' ').filter(Boolean), note: (c[7] || '').replace(/^NEW /, ''), newer: /^NEW /.test(c[7] || ''), own };
}
function indexPack() {
  PACK = WA.packs.es; P = {}; W = {}; WORDS = []; BYPART = {}; KEYS = {}; LOOSE = {}; FAMS = {}; IMP = {}; CODE = {};
  for (const [id, code, t, l, lab, g, n, ex] of PACK.core) { P[id] = { id, code, t, l: +l, lab, g, n, ex, core: true }; CODE[code] = id; }
  for (const [id, t, g, n] of PACK.bonus) P[id] = { id, t, g, n, bonus: true };
  for (const [id, t, g] of PACK.extra) P[id] = { id, t, g };
  for (const [id, t, g] of S.custom.parts) if (!P[id]) P[id] = { id, t, g, own: true };
  CORE = Object.values(P).filter(p => p.core); BONUS = Object.values(P).filter(p => p.bonus);
  const add = (c, own) => { const w = makeWord(c, own); if (W[w.w] || !w.ids.every(i => P[i])) return; W[w.w] = w; WORDS.push(w); for (const i of uniq(w.ids)) (BYPART[i] = BYPART[i] || []).push(w); const k = w.ids.join(' '), lk = looseKey(w.ids); (KEYS[k] = KEYS[k] || []).push(w); if (lk.length > 1 && lk.length < w.ids.length) (LOOSE[lk.join(' ')] = LOOSE[lk.join(' ')] || []).push(w); };
  PACK.words.forEach(c => add(c)); S.custom.words.forEach(c => add(c, true));
  for (const w of WORDS) for (const i of uniq(w.ids.filter(i => P[i].t === 'r' || P[i].t === 'c').map(i => KIN[i] || i))) (FAMS[i] = FAMS[i] || []).push(w);
  for (const k in FAMS) if (FAMS[k].length < 3) delete FAMS[k];
  for (const [k, f, why] of PACK.impostors) IMP[k] = { f, why };
}
const isFound = w => !!S.found[w];
const makeable = set => WORDS.filter(w => w.ids.length > 1 && w.ids.every(i => set.has(i)));

/* ---------- extended spelling list, fetched once, only for "is this a word?" ---------- */
let LEX = null, lexP;
function loadLex() { return lexP = lexP || fetch('lexicon.txt').then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => LEX = new Set(t.split('\n'))).catch(() => { lexP = null; return null; }); }
const inLex = w => !!(LEX && LEX.has(w.toLowerCase()));
/* Plausible spellings for a pile of pieces, used only to look words up */
function spellings(ids) {
  let out = [''];
  ids.forEach((id, k) => {
    const p = P[id]; let v = uniq([surf(id), ...label(id).split('/').map(x => x.replace(/[-()]/g, ''))]); const next = [];
    if (id === 'in-') v = ['in', 'im', 'i', 'ir']; if (id === 'en-') v = ['en', 'em']; if (id === 'an-') v = ['an', 'a']; if (id === 'co-') v = ['co', 'con', 'com'];
    if (id === '-dad') v = ['dad', 'idad', 'edad']; if (id === '-ción') v = ['ción', 'ión', 'sión']; if (id === '-ante') v = ['ante', 'ente', 'iente']; if (id === 'pos-') v = ['pos', 'post']; if (id === '-izo') v = ['izo', 'dizo']; if (id === '-ito') v = ['ito', 'cito'];
    if (id === '-able' && k < ids.length - 1) v = ['abil', 'ibil'];
    for (const a of out) for (const b of v) {
      const j = [a + b];
      if (a && b[0] === 'r' && /[aeiou]$/.test(a)) j.push(a + 'r' + b);
      if (/^[ie]/.test(b)) { if (/c$/.test(a)) j.push(a.slice(0, -1) + 'qu' + b); if (/g$/.test(a)) j.push(a + 'u' + b); if (/z$/.test(a)) j.push(a.slice(0, -1) + 'c' + b); }
      if (a && p.t === 's' && /^[^aeiouáéíóú]/.test(b)) for (const l of ['a', 'e', 'i']) if (!/[aeiou]$/.test(a)) j.push(a + l + b);
      next.push(...j);
    }
    out = uniq(next).slice(0, 160);
  });
  return out;
}
/* What happens when pieces go in the crucible */
function forge(ids) {
  const k = ids.join(' ');
  if (KEYS[k]) return { kind: 'word', words: KEYS[k] };
  if (LOOSE[k]) return { kind: 'word', words: [...LOOSE[k]].sort((a, b) => a.w.length - b.w.length), restored: true };
  if (IMP[k]) return { kind: 'impostor', ...IMP[k] };
  const sorted = [...ids].sort().join(' '), re = WORDS.find(w => w.ids.length === ids.length && [...w.ids].sort().join(' ') === sorted);
  if (re) return { kind: 'order', w: re };
  const sp = spellings(ids), hit = ids.length > 1 && sp.find(s => s.length > 4 && inLex(s));
  if (hit) return { kind: 'lex', f: hit };
  const root = ids.find(i => P[i].t === 'r') || ids.find(i => P[i].t === 'c') || ids[0];
  const near = (BYPART[root] || []).filter(w => w.ids.length > 1).sort((a, b) => b.ids.filter(i => ids.includes(i)).length - a.ids.filter(i => ids.includes(i)).length || a.ids.length - b.ids.length);
  return { kind: 'none', f: sp[0], root, near };
}

/* ---------- progress ---------- */
const SKILL = { r: 'Recognition', c: 'Construction', m: 'Meaning recall', x: 'Context' };
const STEP = [0, 1, 3, 7, 14, 30, 60];
function track(key, skill, ok) {
  const it = S.srs[key] = S.srs[key] || {}, s = it[skill] = it[skill] || { b: 0, due: 0, ok: 0, no: 0, t: 0 };
  if (ok) { s.ok++; s.b = Math.min(6, s.b + 1); } else { s.no++; s.b = Math.max(0, s.b - 2); }
  s.t = Date.now(); s.due = ok ? s.t + STEP[s.b] * DAY - 6e6 : s.t; save();
}
const trackWord = (w, skill, ok) => { track('w:' + w.w, skill, ok); for (const i of uniq(w.ids)) if ((P[i].core || P[i].bonus) && skill === 'c' && ok) { const x = S.srs['p:' + i] = S.srs['p:' + i] || {}; x.used = Date.now(); } };
function week() { const k = weekKey(); return S.weeks[k] = S.weeks[k] || { xp: 0, words: 0 }; }
const LEVELS = ['Apprentice', 'Label Reader', 'Tile Sorter', 'Root Finder', 'Potion Mixer', 'Suffix Whisperer', 'Word Surgeon', 'Family Botanist', 'Accent Tamer', 'Master Alchemist', 'Grand Alquimista'];
const levelAt = n => 60 * n * (n + 1) / 2 + 40 * n;
function level() { let n = 0; while (S.xp >= levelAt(n + 1)) n++; return { n: n + 1, name: LEVELS[Math.min(n, LEVELS.length - 1)], from: levelAt(n), to: levelAt(n + 1) }; }
function gain(n) { n = Math.round(n); if (!n) return; const a = level().n; S.xp += n; week().xp += n; save(); const b = level(); if (b.n > a) { toast(`<b>Level ${b.n}: ${b.name}</b>`, 'gold'); sfx('level'); } paintXP(); checkAch(); }
function discover(w, via) {
  if (isFound(w.w)) return false;
  S.found[w.w] = { t: Date.now(), via }; week().words++; save(); gain(10); return true;
}
/* 0 new, 1 met, 2 recognized, 3 used, 4 mastered */
function mastery(id) {
  const x = S.srs['p:' + id] || {}, f = (BYPART[id] || []).filter(w => isFound(w.w)).length;
  if (x.r && x.r.b >= 3 && x.used && f >= 3) return 4; if (x.used) return 3; if (x.r && x.r.ok) return 2; if (x.r || f || S.les['met' + P[id].l]) return 1; return 0;
}
const MLABEL = ['New', 'Met', 'Recognized', 'Used', 'Mastered'];
const recognized = () => CORE.filter(p => mastery(p.id) >= 2).length;
const nFound = () => Object.keys(S.found).filter(w => W[w]).length;
const famDone = k => FAMS[k].filter(w => isFound(w.w)).length;
const ACH = [
  ['w1', 'First reaction', 'Discover your first word', () => nFound() >= 1], ['w10', 'Ten little miracles', 'Discover 10 words', () => nFound() >= 10], ['w25', 'Shelf of wonders', 'Discover 25 words', () => nFound() >= 25], ['w50', 'Half a hundred', 'Discover 50 words', () => nFound() >= 50], ['w100', 'Centenaria', 'Discover 100 words', () => nFound() >= 100], ['w250', 'Walking lexicon', 'Discover 250 words', () => nFound() >= 250], ['w500', 'La gran biblioteca', 'Discover 500 words', () => nFound() >= 500],
  ['p20', 'Good eye', 'Recognize 20 word parts', () => recognized() >= 20], ['p50', 'Pattern hunter', 'Recognize 50 word parts', () => recognized() >= 50], ['p100', 'Full set', 'Recognize all 100 word parts', () => recognized() >= CORE.length],
  ['m1', 'Transmuted', 'Master one word part', () => CORE.some(p => mastery(p.id) === 4)], ['m10', 'Gold standard', 'Master 10 word parts', () => CORE.filter(p => mastery(p.id) === 4).length >= 10],
  ['f1', 'Family reunion', 'Complete one word family', () => Object.keys(FAMS).some(k => famDone(k) === FAMS[k].length)], ['f10', 'Genealogist', 'Start 10 word families', () => Object.keys(FAMS).filter(k => famDone(k) > 1).length >= 10],
  ['long', 'Deep breath', 'Discover a word of 15 letters or more', () => Object.keys(S.found).some(w => w.length >= 15)], ['ch12', 'Challenger', 'Solve 12 challenge cards', () => PACK.cards.filter(c => S.chal[c[0]]).length >= 12], ['ch48', 'All forty-eight', 'Solve every challenge card', () => PACK.cards.every(c => S.chal[c[0]])],
  ['nd', 'Mi cerebro, mi idioma', 'Discover 10 neurodivergence words', () => WORDS.filter(w => w.tags.includes('nd') && isFound(w.w)).length >= 10], ['po', 'Poet in the lab', 'Discover 20 poetry words', () => WORDS.filter(w => w.tags.includes('po') && isFound(w.w)).length >= 20],
  ['note', 'Field collector', 'Add a word to your notebook', () => S.notes.length >= 1], ['sent', 'In your own words', 'Write 5 original sentences', () => S.sents.length >= 5], ['daily', 'Alchemist of the day', 'Finish a Daily Alchemy', () => Object.keys(S.days).length >= 1], ['daily7', 'Seven mornings', 'Finish 7 daily puzzles, on any days you like', () => Object.keys(S.days).length >= 7], ['craft10', 'Boiling over', 'Make 10 words in one Cognitive Crafting round', () => Math.max(S.craft.timed || 0, S.craft.free || 0) >= 10], ['all', 'Tour of the lab', 'Try all ten games', () => GAMES.every(g => S.games[g.id])]
];
function checkAch() { for (const [id, n, d, t] of ACH) if (!S.ach[id] && t()) { S.ach[id] = Date.now(); save(); toast(`<b>${n}</b> ${d}`, 'gold'); sfx('level'); } }

/* ---------- speech ---------- */
let tts = null, voices = [];
const loadVoices = () => { try { voices = speechSynthesis.getVoices(); } catch (e) { } }; loadVoices(); try { speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) { }
async function say(text) {
  const mx = voices.find(v => /es[-_]MX/i.test(v.lang)), es = mx || voices.find(v => /es[-_]US/i.test(v.lang)) || voices.find(v => /^es/i.test(v.lang)), rate = S.set.slow ? .7 : .92;
  const local = v => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = rate; speechSynthesis.speak(u); };
  try { if (mx) return local(mx); if (tts) return await tts.speak(text, { language: 'es-MX', rate }); if (es) return local(es); } catch (e) { if (e && e.code === 'viewer_stopped') return; if (es) return local(es); }
  toast('This browser has no Spanish voice available right now.');
}
/* ---------- optional sound effects, made on the spot ---------- */
let ac;
function sfx(k) {
  if (!S.set.sound) return;
  try {
    ac = ac || new (window.AudioContext || webkitAudioContext)(); const t = ac.currentTime;
    const n = { tap: [[520, 0, .05]], ok: [[523, 0, .1], [659, .08, .1], [784, .16, .18]], no: [[300, 0, .12], [262, .1, .16]], level: [[523, 0, .1], [659, .09, .1], [784, .18, .1], [1047, .27, .3]] }[k] || [];
    for (const [f, d, l] of n) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.09, t + d + .01); g.gain.exponentialRampToValueAtTime(.001, t + d + l); o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + l + .02); }
  } catch (e) { }
}
/* ---------- files out ---------- */
let dl = null;
async function saveFile(filename, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (dl) { try { await dl.save({ filename, data: blob }); return true; } catch (e) { toast('Save was cancelled or blocked.'); return false; } }
  if (window.claude && claude.use) { toast('Downloads are not ready in this view yet. Try again in a few seconds.'); return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
function toast(html, cls = '') { const t = document.createElement('div'); t.className = 'toast ' + cls; t.innerHTML = html; $('#toasts').append(t); setTimeout(() => t.remove(), cls === 'gold' ? 5200 : 3800); return t; }
