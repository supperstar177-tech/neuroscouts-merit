/* Tiles, the crucible bench, and every question type. Each question is q(box, item, done) and calls done(score 0..1). */
const SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const spk = t => `<button class="spk" type="button" data-say="${esc(t)}" aria-label="Listen to: ${esc(t.slice(0, 60))}">${SPK}</button>`;
const tileIn = (id, gloss) => { const p = P[id]; return `<span class="ty">${TYPES[p.t]}${p.code ? ` <i>${p.code}</i>` : ''}</span><b class="${label(id).length > 11 ? 'lng' : ''}">${esc(label(id))}</b>${gloss ? `<span class="gl">${esc(p.g)}</span>` : ''}`; };
const tileBtn = (id, o = {}) => `<button type="button" class="tile t-${P[id].t}" data-id="${esc(id)}" ${o.i != null ? `data-i="${o.i}"` : ''} aria-label="${esc(TYPES_LONG[P[id].t])} ${esc(label(id))}, ${esc(P[id].g)}">${tileIn(id, o.gloss)}</button>`;
const tileSpan = (id, gloss) => `<span class="tile flat t-${P[id].t}">${tileIn(id, gloss)}</span>`;
const breakdown = w => `<div class="brk">${w.seg.map(x => x.link ? `<span class="tile flat t-l"><span class="ty">link</span><b>${esc(x.s)}</b><span class="gl">connector</span></span>` : `<span class="tile flat t-${P[x.id].t}"><span class="ty">${TYPES[P[x.id].t]}</span><b>${esc(x.s)}</b><span class="gl">${esc(P[x.id].g)}</span></span>`).join('<i class="plus">+</i>')}</div>`;
function spellNotes(w) {
  const o = [];
  for (const x of w.seg) if (!x.link && x.s !== surf(x.id)) o.push(`<b>${esc(label(x.id))}</b> shows up here as <b>${esc(x.s)}</b>`);
  const l = w.seg.filter(x => x.link).map(x => x.s); if (l.length) o.push(`<b>${l.map(esc).join(', ')}</b> connects the pieces and has no meaning of its own`);
  return o.length ? `<p class="fine">${o.join('. ')}.</p>` : '';
}
function markWord(s, w) { const i = s.toLowerCase().search(new RegExp('(^|[^a-záéíóúüñ])' + w + '([^a-záéíóúüñ]|$)')); if (i < 0) return esc(s); const j = s.toLowerCase().indexOf(w, i); return esc(s.slice(0, j)) + '<mark>' + esc(s.slice(j, j + w.length)) + '</mark>' + esc(s.slice(j + w.length)); }
const blankWord = (s, w) => { const j = s.toLowerCase().indexOf(w); return esc(s.slice(0, j)) + '<span class="blank">' + '&nbsp;'.repeat(8) + '</span>' + esc(s.slice(j + w.length)); };
function wordCard(w, o = {}) {
  return `<article class="wcard ${o.isNew ? 'isnew' : ''}">
  <header><h3 lang="es">${esc(w.w)}</h3>${spk(w.w)}${o.isNew ? '<span class="chip gold">New discovery, +10</span>' : isFound(w.w) ? '<span class="chip">In your dictionary</span>' : ''}${w.own ? '<span class="chip warn">Your own entry, unverified</span>' : ''}${w.newer ? '<span class="chip">Newer word, widely used</span>' : ''}</header>
  <p class="mean">${esc(w.g)} <span class="pos">${esc(POS[w.pos] || w.pos)}</span></p>${breakdown(w)}${spellNotes(w)}
  <blockquote><p lang="es">${markWord(w.es, w.w)} ${spk(w.es)}</p><p class="en">${esc(w.en)}</p></blockquote>
  ${w.note ? `<p class="tip">${esc(w.note)}</p>` : ''}
  <div class="row"><button type="button" class="btn sm" data-word="${esc(w.w)}">Open entry</button><button type="button" class="btn sm" data-write="${esc(w.w)}">Use it in a sentence</button></div></article>`;
}
const LV = () => S.set.level, showGloss = () => S.set.gloss && LV() !== 'deep';
const fb = (cls, html) => `<div class="fb ${cls}" role="status">${html}</div>`;
const nextBtn = (t = 'Next') => `<button type="button" class="btn gold next">${t}</button>`;

/* ---------- the bench: drag, tap, or keyboard ---------- */
function Bench(box, o) {
  let slots = [], rack = o.rack, filter = '', type = '';
  box.innerHTML = `<div class="bench"><div class="crucible"><div class="slots" role="list" aria-label="Crucible"></div><div class="pre" aria-live="polite"></div></div>
  <div class="row mid"><button type="button" class="btn gold go">${o.go || 'Transmute'}</button><button type="button" class="btn clr">Clear</button>${o.extra || ''}</div>
  <div class="out" aria-live="polite"></div>
  <div class="rackbar">${rack.length > 14 ? `<input type="search" class="find" placeholder="Find a tile or meaning" aria-label="Find a tile or meaning">` : ''}<div class="types" role="group" aria-label="Show tile type"><button type="button" data-t="" aria-pressed="true">All</button>${Object.keys(TYPES).filter(t => rack.some(i => P[i].t === t)).map(t => `<button type="button" data-t="${t}" aria-pressed="false"><i class="dot t-${t}"></i>${TYPES[t]}</button>`).join('')}</div></div>
  <div class="rack" role="group" aria-label="Tiles. Tap or press Enter to add. Drag to place."></div></div>`;
  const sl = $('.slots', box), rk = $('.rack', box), out = $('.out', box), api = {};
  const order = { p: 0, r: 1, c: 2, s: 3 };
  const drawRack = () => { const f = strip(filter); rk.innerHTML = [...rack].sort((a, b) => order[P[a].t] - order[P[b].t]).filter(i => (!type || P[i].t === type) && (!f || strip(label(i)).includes(f) || strip(P[i].g).includes(f))).map(i => tileBtn(i, { gloss: showGloss() })).join('') || '<p class="fine">No tile matches that.</p>'; if (api.dim) api.dimNow(); };
  const draw = focus => { sl.innerHTML = slots.length ? slots.map((id, i) => tileBtn(id, { i })).join('') : '<p class="ph">Tap tiles or drag them here</p>'; $('.pre', box).textContent = slots.length ? slots.map(label).join(' + ') : ''; if (focus != null) { const b = $$('.tile', sl)[Math.min(focus, slots.length - 1)]; (b || $('.tile', rk) || box).focus(); } if (api.dim) api.dimNow(); o.onChange && o.onChange(slots); };
  const add = (id, at = slots.length) => { if (slots.length > 7) return; slots.splice(at, 0, id); out.innerHTML = ''; sfx('tap'); draw(); };
  api.get = () => slots; api.set = a => { slots = [...a]; draw(); }; api.clear = () => { slots = []; draw(); }; api.out = out; api.setRack = r => { rack = r; drawRack(); }; api.add = add;
  api.dimNow = () => { const ok = new Set(); for (const w of WORDS) if (slots.every((s, i) => w.ids[i] === s) && w.ids[slots.length]) ok.add(w.ids[slots.length]); $$('.tile', rk).forEach(b => b.classList.toggle('dim', slots.length > 0 && !ok.has(b.dataset.id))); };
  $('.go', box).onclick = () => slots.length ? o.onGo(slots, out, api) : out.innerHTML = fb('soft', 'Add at least one tile first.');
  $('.clr', box).onclick = () => { api.clear(); out.innerHTML = ''; };
  const fi = $('.find', box); if (fi) fi.oninput = () => { filter = fi.value; drawRack(); };
  $$('.types button', box).forEach(b => b.onclick = () => { type = b.dataset.t; $$('.types button', box).forEach(x => x.setAttribute('aria-pressed', x === b)); drawRack(); });
  /* pointer drag; a finger needs a short hold so scrolling still works */
  let d = null;
  const end = (e, drop) => { if (!d) return; clearTimeout(d.tm); const was = d; d = null; document.body.classList.remove('dragging'); if (was.g) { was.g.remove(); if (drop) { const r = $('.crucible', box).getBoundingClientRect(); const inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top - 20 && e.clientY < r.bottom + 20; const at = $$('.tile', sl).filter(t => { const q = t.getBoundingClientRect(); return e.clientY > q.bottom || (e.clientY >= q.top - 6 && e.clientX > q.left + q.width / 2); }).length; if (was.from != null) { const [id] = slots.splice(was.from, 1); if (inside) slots.splice(at > was.from ? at - 1 : at, 0, id); draw(); } else if (inside) add(was.id, at); } api.justDragged = true; setTimeout(() => api.justDragged = false, 60); } };
  const start = e => { d.g = d.el.cloneNode(true); d.g.className += ' ghost'; d.g.style.width = d.el.offsetWidth + 'px'; document.body.append(d.g); document.body.classList.add('dragging'); move(e); };
  const move = e => { if (d && d.g) { d.g.style.transform = `translate(${e.clientX - d.ox}px,${e.clientY - d.oy}px) rotate(-3deg)`; } };
  box.addEventListener('pointerdown', e => { const t = e.target.closest('.tile'); if (!t || !t.dataset.id || e.button) return; const r = t.getBoundingClientRect(); d = { el: t, id: t.dataset.id, from: t.dataset.i != null ? +t.dataset.i : null, x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, touch: e.pointerType === 'touch' }; if (d.touch) d.tm = setTimeout(() => d && start(e), 220); });
  const pm = e => { if (!d) return; if (!box.isConnected) { d.g && d.g.remove(); d = null; document.body.classList.remove('dragging'); return; } const far = Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7; if (!d.g && far) { if (d.touch) { clearTimeout(d.tm); d = null; return; } start(e); } move(e); };
  const off = new AbortController(), sg = { signal: off.signal };
  addEventListener('pointermove', e => box.isConnected ? pm(e) : off.abort(), sg); addEventListener('pointerup', e => end(e, true), sg); addEventListener('pointercancel', e => end(e, false), sg);
  box.addEventListener('touchmove', e => { if (d && d.g) e.preventDefault(); }, { passive: false });
  box.addEventListener('contextmenu', e => { if (e.target.closest('.tile')) e.preventDefault(); });
  rk.onclick = e => { const t = e.target.closest('.tile'); if (t && !api.justDragged) add(t.dataset.id); };
  sl.onclick = e => { const t = e.target.closest('.tile'); if (t && !api.justDragged) { slots.splice(+t.dataset.i, 1); draw(+t.dataset.i); } };
  sl.onkeydown = e => { const t = e.target.closest('.tile'); if (!t) return; const i = +t.dataset.i; if (/^(Delete|Backspace)$/.test(e.key)) { e.preventDefault(); slots.splice(i, 1); draw(i); } if (/^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const j = i + (e.key === 'ArrowLeft' ? -1 : 1); if (j >= 0 && j < slots.length) { [slots[i], slots[j]] = [slots[j], slots[i]]; draw(j); } } };
  rk.onkeydown = e => { if (e.key === 'Backspace' && slots.length) { e.preventDefault(); slots.pop(); draw(); } };
  drawRack(); draw(); return api;
}
/* Explains a pile of tiles that isn't a verified word */
function explainMiss(r, ids) {
  if (r.kind === 'impostor') return fb('soft', `<b lang="es">${esc(r.f)}</b> is a very logical guess. ${esc(r.why)}`);
  if (r.kind === 'order') return fb('soft', `Right ingredients, different order. Try ${r.w.ids.map(i => TYPES[P[i].t]).join(', then ')}.`);
  if (r.kind === 'lex') return fb('soft', `<span class="chip warn">Unverified</span> The Spanish spelling list recognizes <b lang="es">${esc(r.f)}</b>, but it isn't in my verified collection, so I can't promise what it means or that these are its true pieces. Worth a dictionary check, and you can save it. <button type="button" class="btn sm" data-note="${esc(r.f)}">Add to my notebook</button>`);
  const why = ids.length === 1 ? 'One tile is a start. Add another piece.' : !ids.some(i => P[i].t === 'r' || P[i].t === 'c') ? 'There is no root or base in there yet, so the pieces have nothing to hold on to.' : P[ids[0]].t === 's' ? 'Suffixes go at the end. Try starting with a prefix or a root.' : `I can't verify <b lang="es">${esc(ids.map(surf).join(''))}</b> as Spanish. Each root chooses its own partners.`;
  const m = r.near.slice(0, 3), dif = uniq(m.flatMap(w => w.ids.filter(i => !ids.includes(i)))).slice(0, 3);
  return fb('soft', `${why}${m.length && ids.length > 1 ? ` <br><b>${esc(label(r.root))}</b> does get along with ${dif.map(i => tileSpan(i)).join(' ')}` : ''}`);
}

/* ---------- distractors ---------- */
const glossKey = g => g.split(/[,(]/)[0].trim();
function wrongGlosses(w, n, r) { const kin = shuffle(WORDS.filter(x => x !== w && x.pos === w.pos && glossKey(x.g) !== glossKey(w.g) && !x.ids.some(i => P[i].t === 'r' && w.ids.includes(i))), r); const near = kin.filter(x => x.ids.some(i => w.ids.includes(i))).slice(0, 1); return uniq([...near, ...kin].map(x => x.g)).slice(0, n); }
function choices(box, opts, right, cb) {
  box.innerHTML = `<div class="opts">${opts.map((o, i) => `<button type="button" class="opt" data-i="${i}">${o.html || esc(o)}</button>`).join('')}</div>`;
  let tries = 0; $$('.opt', box).forEach(b => b.onclick = () => { const ok = +b.dataset.i === right; tries++; if (ok) { b.classList.add('ok'); b.insertAdjacentHTML('beforeend', ' <span class="mk">Yes</span>'); $$('.opt', box).forEach(x => x.disabled = true); sfx('ok'); cb(tries); } else { b.classList.add('no'); b.insertAdjacentHTML('beforeend', ' <span class="mk">Not this one</span>'); b.disabled = true; sfx('no'); } });
}
const scoreTries = t => t === 1 ? 1 : t === 2 ? .5 : .25;
const accents = `<div class="acc" role="group" aria-label="Accent keys">${[...'áéíóúüñ'].map(c => `<button type="button" data-ac="${c}" aria-label="Insert ${c}">${c}</button>`).join('')}</div>`;
function typed(v, answers) { const x = v.toLowerCase().trim().replace(/^(el|la|los|las|un|una) /, ''); if (answers.includes(x)) return ['ok', x]; const a = answers.find(a => strip(a) === strip(x)); if (a) return ['accent', a]; if (W[x]) return ['word', x]; if (inLex(x)) return ['lex', x]; return ['none', x]; }

/* ---------- question types ---------- */
const Q = {
  /* the 48 printed cards, scored like the printed game: 1 word, 1 tiles, 1 explanation */
  card(box, it, done) {
    const [code, round, kind, clue, word, tiles, key] = it.c, want = tiles.split(' ').map(c => CODE[c]), w = W[word], pool = PACK.rounds[round - 1][2].split(', ').map(c => CODE[c]);
    const rack = shuffle(uniq([...want, ...shuffle(pool).slice(0, { gentle: 4, standard: 9, deep: 30 }[LV()])])), kick = `${code}, ${kind}, round ${round}: ${PACK.rounds[round - 1][1]}`, n = `${want.length} word-part tiles`;
    const explain = pts => { box.innerHTML = `<p class="kick">${kick}</p><h3 class="ask" lang="es">${esc(word)}</h3><p class="c">Answer key: <b>${esc(key)}</b></p>${breakdown(w)}<p class="c">Say out loud what each part contributes. That is the third point.</p><div class="row mid"><button type="button" class="btn gold" data-x="1">I explained it</button><button type="button" class="btn" data-x="0">Skip</button></div>`; $$('[data-x]', box).forEach(b => b.onclick = () => { const p = pts + +b.dataset.x; if (p) { S.chal[code] = Math.max(S.chal[code] || 0, p); save(); } done(p / 3); }); };
    if (kind === 'build') return Q.build(box, { w: word, rack, prompt: clue, kick: kick + '. Use ' + n, hint: `The tiles are a ${want.map(i => TYPES[P[i].t]).join(' + ')}. One of them is ${label(want[0])}.`, nextLabel: 'Now explain it' }, s => explain(s ? s >= .5 ? 2 : 1 : 0));
    box.innerHTML = `<p class="kick">${kick}</p><h3 class="ask" lang="es">${esc(word)} ${spk(word)}</h3><p class="c">Guess the meaning first.</p><div class="m"></div><div class="res"></div>`;
    const o = shuffle([clue, ...wrongGlosses(w, LV() === 'gentle' ? 2 : 3)]);
    choices($('.m', box), o, o.indexOf(clue), t => { let pts = t === 1 ? 1 : 0, miss = 0; trackWord(w, 'm', t === 1); $('.res', box).innerHTML = `<p class="kick">Now find its ${n}</p><div class="b"></div>`;
      const go = () => { discover(w, 'card'); want.forEach(i => track('p:' + i, 'r', miss < 2)); explain(pts + (miss < 2 ? 1 : 0)); };
      Bench($('.b', box), { rack, go: 'Check the tiles', extra: '<button type="button" class="btn show">Show me</button>', onGo(ids, out) { if (looseKey(ids).join() === want.join() || ids.join() === want.join() || ids.join(' ') === w.ids.join(' ')) { sfx('ok'); return go(); } miss++; sfx('no'); const good = ids.filter(i => want.includes(i)); out.innerHTML = fb('soft', `${good.length ? `${good.map(i => tileSpan(i)).join(' ')} ${good.length === 1 ? 'belongs' : 'belong'} here. ` : 'None of those yet. '}Look again at <b lang="es">${esc(word)}</b>.`); } });
      $('.show', box).onclick = () => { miss = 9; go(); }; });
  },
  /* build a word from its meaning */
  build(box, it, done) {
    const w = W[it.w], ans = it.answers || [w.w], n = { gentle: 4, standard: 7, deep: 11 }[LV()], all = CORE.map(p => p.id).filter(i => !w.ids.includes(i));
    const extraR = shuffle(Object.keys(P).filter(i => P[i].t === 'r' && !w.ids.includes(i))).slice(0, Math.ceil(n / 3));
    const rack = it.rack || shuffle(uniq([...w.ids, ...extraR, ...shuffle(all).slice(0, n - extraR.length)])); let miss = 0, shown = 0;
    box.innerHTML = `<p class="kick">${it.kick || 'Build the word that means'}</p><h3 class="ask">${esc(it.prompt || w.g)}</h3><p class="fine">${it.prompt ? '' : esc(POS[w.pos] || '')}</p><div class="b"></div><div class="res"></div>`;
    const res = $('.res', box), fin = (u, html) => { res.innerHTML = html + wordCard(u, { isNew: discover(u, 'built') }) + (it.why ? `<p class="tip">${esc(it.why)}</p>` : '') + nextBtn(it.nextLabel); const s = shown ? 0 : Math.max(.25, 1 - miss * .25); trackWord(u, 'c', s >= .5); $('.next', res).onclick = () => done(s); $('.next', res).focus({ preventScroll: true }); res.scrollIntoView({ block: 'nearest', behavior: S.set.motion ? 'auto' : 'smooth' }); };
    const b = Bench($('.b', box), {
      rack, go: 'Check it', extra: '<button type="button" class="btn hint">Hint</button><button type="button" class="btn show">Show me</button>',
      onGo(ids, out, api) {
        const r = forge(ids);
        if (r.kind === 'word') { const u = r.words.find(x => ans.includes(x.w)) || r.words.find(x => x.g === w.g); if (u) { sfx('ok'); $('.b', box).remove(); return fin(u, r.restored ? '<p class="fine">Your tiles named the family, and the lab restored the everyday ending.</p>' : ''); } const u2 = r.words[0], nw = discover(u2, 'built'); out.innerHTML = fb('ok', `That's a real word: <b lang="es">${esc(u2.w)}</b>, ${esc(u2.g)}. ${nw ? 'It goes in your dictionary. ' : ''}This definition wants a different one, so keep going.`); return; }
        miss++; sfx('no'); out.innerHTML = explainMiss(r, ids);
      }
    });
    let h = 0; $('.hint', box).onclick = () => { h++; miss += .5; b.out.innerHTML = fb('soft', it.hint && h === 1 ? esc(it.hint) : h % 2 ? `It has ${w.ids.length} tiles: ${w.ids.map(i => TYPES[P[i].t]).join(' + ')}. Example: <span lang="es">${blankWord(w.es, w.w)}</span>` : `It begins with ${tileSpan(w.ids[0])}`); };
    $('.show', box).onclick = () => { shown = 1; $('.b', box).remove(); fin(w, '<p class="fine">Here it is. Seeing it counts too, and it will come back around in review.</p>'); };
  },
  /* cut a word into its parts, then guess the meaning */
  autopsy(box, it, done) {
    const w = W[it.w]; let pos = 0; const zones = []; w.seg.forEach((x, i) => { if (i) { if (x.link) zones.push([pos, pos + x.s.length]); else if (!w.seg[i - 1].link) zones.push([pos]); } pos += x.s.length; });
    const cuts = new Set(), L = [...w.w];
    box.innerHTML = `<p class="kick">On the table</p><div class="spec" lang="es">${L.map((c, i) => (i ? `<button type="button" class="cut" data-c="${i}" aria-pressed="false" aria-label="Cut between ${L[i - 1]} and ${c}"></button>` : '') + `<b>${c}</b>`).join('')}</div>
    <div class="row mid">${spk(w.w)}<button type="button" class="btn gold go">Make the cuts</button><button type="button" class="btn nohelp">I'm not sure, open it up</button></div><p class="fine c">Tap between letters to cut. ${LV() === 'gentle' ? `This one needs ${zones.length} ${zones.length === 1 ? 'cut' : 'cuts'}.` : 'Partial credit is real credit.'}</p><div class="res"></div>`;
    $$('.cut', box).forEach(b => b.onclick = () => { const i = +b.dataset.c, on = !cuts.has(i); on ? cuts.add(i) : cuts.delete(i); b.setAttribute('aria-pressed', on); sfx('tap'); });
    const open = skip => {
      const hit = zones.filter(z => z.some(p => cuts.has(p))).length, extra = [...cuts].filter(c => !zones.some(z => z.includes(c))).length, s1 = skip ? 0 : Math.max(0, hit - extra * .5) / Math.max(1, zones.length);
      $$('.cut,.go,.nohelp', box).forEach(b => b.disabled = true); w.ids.forEach(i => P[i].core && track('p:' + i, 'r', s1 >= .5));
      const r = $('.res', box); r.innerHTML = fb(s1 >= .99 ? 'ok' : 'soft', skip ? 'Here is how it comes apart. Use the pieces to guess the meaning.' : s1 >= .99 ? 'Clean cuts. Every joint found.' : hit ? `You found ${hit} of ${zones.length} joints${extra ? `, plus ${extra} extra ${extra === 1 ? 'cut' : 'cuts'}` : ''}. Compare with the pieces below.` : 'The joints are somewhere else. Compare with the pieces below.') + breakdown(w) + '<p class="kick">So what does the whole word mean?</p><div class="m"></div><div class="fin"></div>';
      const end = s2 => { trackWord(w, 'm', s2 >= .5); $('.fin', r).innerHTML = wordCard(w, { isNew: discover(w, 'autopsy') }) + nextBtn(it.nextLabel); $('.next', r).onclick = () => done(skip ? s2 * .5 : (s1 + s2) / 2); };
      if (LV() === 'deep') { $('.m', r).innerHTML = `<form class="tf"><label>Your definition, in your own words <input type="text" autocomplete="off"></label><button class="btn gold">Compare</button></form>`; $('form', r).onsubmit = e => { e.preventDefault(); $('.m', r).innerHTML = `<p>You wrote: <b>${esc($('input', r).value || 'nothing yet')}</b><br>The entry says: <b>${esc(w.g)}</b></p><p class="fine">I can't grade free writing, so you be the judge.</p><div class="row"><button type="button" class="btn" data-s="1">Got it</button><button type="button" class="btn" data-s=".5">Close</button><button type="button" class="btn" data-s="0">Not yet</button></div>`; $$('[data-s]', r).forEach(b => b.onclick = () => { $('.m .row', r).remove(); end(+b.dataset.s); }); }; }
      else { const o = shuffle([w.g, ...wrongGlosses(w, LV() === 'gentle' ? 2 : 3)]); choices($('.m', r), o, o.indexOf(w.g), t => end(scoreTries(t))); }
    };
    $('.go', box).onclick = () => cuts.size ? open() : $('.res', box).innerHTML = fb('soft', 'Tap at least one gap between letters.'); $('.nohelp', box).onclick = () => open(true);
  },
  /* what does this piece mean */
  part(box, it, done) {
    const p = P[it.id], ex = (BYPART[p.id] || []).slice(0, 2), o = shuffle([p.g, ...uniq(shuffle(CORE.filter(x => x.g !== p.g && x.t === p.t && glossKey(x.g) !== glossKey(p.g))).map(x => x.g)).slice(0, LV() === 'gentle' ? 2 : 3)]);
    box.innerHTML = `<p class="kick">What does this piece bring to a word?</p><div class="big">${tileSpan(p.id)}</div>${LV() === 'gentle' ? `<p class="fine c">Think of <b lang="es">${ex.map(w => esc(w.w)).join(', ')}</b></p>` : ''}<div class="m"></div><div class="res"></div>`;
    choices($('.m', box), o, o.indexOf(p.g), t => { const s = scoreTries(t); track('p:' + p.id, 'r', s === 1); $('.res', box).innerHTML = `<p class="tip">${esc(p.n || p.g)}</p><p class="fine">You can hear it in ${ex.map(w => `<button type="button" class="lk" data-word="${esc(w.w)}" lang="es">${esc(w.w)}</button> (${esc(w.g)})`).join(' and ')}.</p>` + nextBtn(it.nextLabel); $('.next', box).onclick = () => done(s); });
  },
  meaning(box, it, done) {
    const w = W[it.w];
    box.innerHTML = `<p class="kick">What does it mean?</p><h3 class="ask" lang="es">${esc(w.w)} ${spk(w.w)}</h3><div class="m"></div><div class="res"></div>`;
    const end = s => { trackWord(w, 'm', s >= .5 && s !== .5 || s === 1); $('.res', box).innerHTML = wordCard(w, { isNew: discover(w, 'meaning') }) + nextBtn(it.nextLabel); $('.next', box).onclick = () => done(s); };
    if (LV() === 'deep' || w.own) { $('.m', box).innerHTML = '<button type="button" class="btn gold rv">Say it to yourself, then reveal</button>'; $('.rv', box).onclick = () => { $('.m', box).innerHTML = `<p class="ask">${esc(w.g)}</p><div class="row mid"><button type="button" class="btn" data-s="1">Knew it</button><button type="button" class="btn" data-s=".5">Almost</button><button type="button" class="btn" data-s="0">Not yet</button></div>`; $$('[data-s]', box).forEach(b => b.onclick = () => { $('.m .row', box).remove(); end(+b.dataset.s); }); }; }
    else { const o = shuffle([w.g, ...wrongGlosses(w, LV() === 'gentle' ? 2 : 3)]); choices($('.m', box), o, o.indexOf(w.g), t => end(scoreTries(t))); }
  },
  cloze(box, it, done) {
    const w = W[it.w], o = shuffle([w.w, ...shuffle(WORDS.filter(x => x !== w && x.pos === w.pos && x.w[0] !== 0 && !x.g.includes(glossKey(w.g)))).sort((a, b) => Math.abs(a.w.length - w.w.length) - Math.abs(b.w.length - w.w.length)).slice(0, LV() === 'gentle' ? 2 : 3).map(x => x.w)]);
    box.innerHTML = `<p class="kick">Which word belongs in the gap?</p><p class="ask" lang="es">${blankWord(w.es, w.w)}</p>${LV() === 'deep' ? '' : `<p class="en">${esc(w.en)}</p>`}<div class="m"></div><div class="res"></div>`;
    choices($('.m', box), o.map(x => ({ html: `<span lang="es">${esc(x)}</span>` })), o.indexOf(w.w), t => { const s = scoreTries(t); trackWord(w, 'x', s === 1); $('.res', box).innerHTML = wordCard(w, { isNew: discover(w, 'context') }) + nextBtn(it.nextLabel); $('.next', box).onclick = () => done(s); });
  },
  detective(box, it, done) {
    const c = it.c, target = c[1].match(/\[(.+?)\]/)[1], o = shuffle([c[3], c[4], c[5]].filter(Boolean)), hl = s => esc(s).replace(/\[(.+?)\]/, '<mark>$1</mark>'), w = W[target] || W[target.replace(/a$/, 'o')] || W[target.replace(/ona$/, 'ón')]; let hint = 0;
    box.innerHTML = `<p class="kick">Case file: ${esc(c[0])}</p><blockquote class="case"><p lang="es">${hl(c[1])} ${spk(c[1].replace(/[\[\]]/g, ''))}</p></blockquote><p>What is <b lang="es">${esc(target)}</b> here?</p><div class="m"></div><div class="row"><button type="button" class="btn hint">Show the morphology clue</button></div><div class="res"></div>`;
    $('.hint', box).onclick = e => { hint = 1; e.target.outerHTML = `<p class="tip">${w ? breakdown(w) : esc(c[6])}</p>`; };
    choices($('.m', box), o, o.indexOf(c[3]), t => { const s = scoreTries(t) * (hint ? .8 : 1); if (w) trackWord(w, 'x', t === 1); $('.res', box).innerHTML = fb('ok', esc(c[6])) + `<p class="en">${hl(c[2])}</p>` + (w ? wordCard(w, { isNew: discover(w, 'detective') }) : '') + nextBtn(it.nextLabel); $('.next', box).onclick = () => done(s); });
  },
  friend(box, it, done) {
    const f = it.f, [k, es, looks, means, instead, ex, en] = f, op = k === 'opaque';
    box.innerHTML = `<p class="kick">${op ? 'Can you trust the pieces?' : 'Friend or trap?'}</p><h3 class="ask" lang="es">${esc(es)} ${spk(es)}</h3><p class="c">${op ? `The pieces suggest: <b>${esc(looks)}</b>` : `It looks like English <b>${esc(looks)}</b>`}</p><div class="m"></div><div class="res"></div>`;
    const o = op ? ['The pieces give me the meaning', 'The pieces will mislead me'] : ['A true friend, I trust it', 'A trap, it means something else'];
    let s = 0; const fin = () => { const w = W[es]; if (w && s >= .5) discover(w, 'friends'); track('f:' + es, 'm', s === 1); $('.res', box).innerHTML = `<div class="wcard"><h3 lang="es">${esc(es)}</h3><p class="mean">${esc(means)}</p>${instead ? `<p>For English "${esc(looks)}", say <b lang="es">${esc(instead)}</b>.</p>` : ''}<blockquote><p lang="es">${esc(ex)} ${spk(ex)}</p><p class="en">${esc(en)}</p></blockquote></div>` + nextBtn(it.nextLabel); $('.next', box).onclick = () => done(s); };
    choices($('.m', box), o, k === 'safe' ? 0 : 1, t => { s = scoreTries(t); if (k === 'safe') return fin(); const r = $('.res', box), op2 = shuffle([means, ...shuffle(PACK.friends.filter(x => x[3] !== means && x[0] !== 'safe')).slice(0, op ? 2 : 1).map(x => x[3]), ...(op ? [] : [looks])]); r.innerHTML = '<p class="kick">Good instinct. So what does it really mean?</p><div class="m2"></div>'; choices($('.m2', r), op2, op2.indexOf(means), t2 => { s = (s + scoreTries(t2)) / 2; fin(); }); });
  },
  transform(box, it, done) {
    const [ty, base, an, note] = it.t, ans = an.split(';'); let miss = 0;
    box.innerHTML = `<p class="kick">${TRANS[ty]}</p><h3 class="ask" lang="es">${esc(base)} ${spk(base)}</h3><form class="tf"><label>Transform it <input type="text" lang="es" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn gold">Transform</button></form>${accents}<div class="out" aria-live="polite"></div><div class="row"><button type="button" class="btn hint">Hint</button><button type="button" class="btn show">Show me</button></div><div class="res"></div>`;
    const inp = $('input', box), out = $('.out', box), fin = (a, s) => { $$('form,.acc,.row', box).forEach(x => x.remove()); const w = W[a] || W[ans.find(x => W[x])]; if (w) { trackWord(w, 'c', s >= .5); } $('.res', box).innerHTML = fb('ok', `${ans.length > 1 ? `Accepted answers: <b lang="es">${ans.map(esc).join(', ')}</b>. ` : ''}${esc(note)}`) + (w ? wordCard(w, { isNew: discover(w, 'transformed') }) : '') + nextBtn(it.nextLabel); $('.next', box).onclick = () => done(s); };
    loadLex();
    $('form', box).onsubmit = e => {
      e.preventDefault(); if (!inp.value.trim()) return; const [r, a] = typed(inp.value, ans), s = Math.max(.25, 1 - miss * .25);
      if (r === 'ok') { out.innerHTML = ''; sfx('ok'); return fin(a, s); }
      if (r === 'accent') { sfx('ok'); fin(a, s * .9); $('.res', box).insertAdjacentHTML('afterbegin', fb('ok', `Yes. In writing it's <b lang="es">${esc(a)}</b>, so watch the accent mark or ñ.`)); return; }
      miss++; sfx('no');
      out.innerHTML = r === 'word' ? fb('soft', `<b lang="es">${esc(a)}</b> is a real word (${esc(W[a].g)}), but it isn't this transformation.`) : r === 'lex' ? fb('soft', `<span class="chip warn">Unverified</span> <b lang="es">${esc(a)}</b> is on the Spanish spelling list, but I can't confirm that it fits here. My verified answer is different. <button type="button" class="btn sm" data-note="${esc(a)}">Save to notebook</button>`) : fb('soft', `<span class="chip warn">Unverified</span> I can't find <b lang="es">${esc(a)}</b> in my verified words or the spelling list${LEX ? '' : ' (the spelling list is still loading)'}. Check the ending, or try a hint.`);
    };
    $('.hint', box).onclick = () => { miss += .5; out.innerHTML = fb('soft', esc(note) + ` It starts with <b>${esc(ans[0].slice(0, 3))}</b>.`); }; $('.show', box).onclick = () => { miss = 9; fin(ans[0], 0); };
  },
  quest(box, it, done) {
    const [need, word, model, bad, note] = it.q, want = model.split(' / '), pool = shuffle([...want, ...bad.split(';')]); let got = [], miss = 0;
    box.innerHTML = `<p class="kick">The word just left the building</p><h3 class="ask">${esc(need)}</h3><p class="fine">Say it with words you already have. Tap the pieces in order.</p><div class="line" aria-live="polite" lang="es"></div><div class="chips" lang="es"></div><div class="row mid"><button type="button" class="btn gold go">Say it</button><button type="button" class="btn clr">Clear</button><button type="button" class="btn show">Show one way</button></div><div class="out"></div>
    <details><summary>Or write it your own way</summary><form class="tf"><label>Your phrase in Spanish <input type="text" lang="es" autocomplete="off"></label><button class="btn">Compare</button></form>${accents}</details><div class="res"></div>`;
    const draw = () => { $('.line', box).innerHTML = got.length ? got.map((g, i) => `<button type="button" class="ch on" data-g="${i}">${esc(pool[g])}</button>`).join('') : '<span class="ph">Your sentence grows here</span>'; $('.chips', box).innerHTML = pool.map((c, i) => `<button type="button" class="ch" data-p="${i}" ${got.includes(i) ? 'disabled' : ''}>${esc(c)}</button>`).join(''); }; draw();
    box.addEventListener('click', e => { const p = e.target.closest('[data-p]'), g = e.target.closest('[data-g]'); if (p) { got.push(+p.dataset.p); sfx('tap'); draw(); } if (g) { got.splice(+g.dataset.g, 1); draw(); } });
    const say1 = want.join(' ') + '.', fin = (s, html) => { $$('.line,.chips,.row,details,.out', box).forEach(x => x.remove()); const w = word.split(', ').map(x => x.replace(/^(la|el|un|una) /, '')).map(x => W[x]).find(Boolean); $('.res', box).innerHTML = html + `<blockquote class="case"><p lang="es">${esc(say1)} ${spk(say1)}</p></blockquote><p>The exact term, if you ever want it: <b lang="es">${esc(word)}</b></p><p class="tip">${esc(note)}</p>` + (w ? wordCard(w, { isNew: s > 0 && discover(w, 'quest') }) : '') + nextBtn(it.nextLabel); $('.next', box).onclick = () => done(s); };
    $('.clr', box).onclick = () => { got = []; draw(); };
    $('.go', box).onclick = () => { const said = got.map(i => pool[i]).join(' / '); if (said === model) { sfx('ok'); return fin(Math.max(.25, 1 - miss * .25), fb('ok', 'They understood you. That is the whole skill.')); } miss++; sfx('no'); let k = 0; while (got[k] != null && pool[got[k]] === want[k]) k++; $('.out', box).innerHTML = fb('soft', got.some(i => !want.includes(pool[i])) ? 'One of those pieces sends the listener the wrong way. Take it out and try again.' : got.length < want.length ? 'Good so far. It needs a bit more.' : `The pieces are right. Look at the order${k ? ` after "${esc(want[k - 1])}"` : ' from the start'}.`); };
    $('.show', box).onclick = () => fin(0, '');
    $('form', box).onsubmit = e => { e.preventDefault(); const v = $('form input', box).value.trim(); if (v) { fin(.75, fb('soft', `<span class="chip warn">Unverified</span> You said: <b lang="es">${esc(v)}</b>. I can't grade free writing, so compare it with this verified version. If a listener would know what you need, it worked.`)); } };
  },
  challenge(box, it, done) {
    const [, k, prompt, an, hint, why] = it.c, i = it.i, end = s => { if (s > 0) { S.chal['b' + i] = Math.max(S.chal['b' + i] || 0, s); save(); } done(s); };
    if (k === 'build') return Q.build(box, { w: an.split(';')[0], answers: an.split(';'), prompt, hint, why, kick: `Bonus challenge ${i + 1} of ${PACK.extraCards.length}`, nextLabel: it.nextLabel }, end);
    if (k === 'type') { const ans = an.split(';'); let miss = 0; box.innerHTML = `<p class="kick">Bonus challenge ${i + 1} of ${PACK.extraCards.length}</p><h3 class="ask">${esc(prompt)}</h3><form class="tf"><label>Your answer <input type="text" lang="es" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn gold">Check it</button></form>${accents}<div class="out" aria-live="polite"></div><div class="row"><button type="button" class="btn hint">Hint</button><button type="button" class="btn show">Show me</button></div><div class="res"></div>`; const fin = s => { $$('form,.acc,.row,.out', box).forEach(x => x.remove()); const w = W[ans[0]]; if (w && s) trackWord(w, 'c', s >= .5); $('.res', box).innerHTML = fb('ok', `<b lang="es">${esc(ans[0])}</b>. ${esc(why)}`) + (w ? wordCard(w, { isNew: discover(w, 'challenge') }) : '') + nextBtn(it.nextLabel); $('.next', box).onclick = () => end(s); }; $('form', box).onsubmit = e => { e.preventDefault(); const v = $('input', box).value; if (!v.trim()) return; const [r, a] = typed(v, ans); if (r === 'ok') { sfx('ok'); return fin(Math.max(.25, 1 - miss * .25)); } miss++; sfx('no'); $('.out', box).innerHTML = fb('soft', r === 'accent' ? `So close. Same letters, but check the accent marks on <b lang="es">${esc(v)}</b>.` : `Not quite. ${esc(hint)}`); }; $('.hint', box).onclick = () => { miss += .5; $('.out', box).innerHTML = fb('soft', esc(hint)); }; $('.show', box).onclick = () => fin(0); return; }
    const raw = an.split(';'), right = raw[0].slice(1), o = shuffle([right, ...raw.slice(1)]);
    box.innerHTML = `<p class="kick">Bonus challenge ${i + 1} of ${PACK.extraCards.length}</p><h3 class="ask">${esc(prompt)}</h3><div class="m"></div><details><summary>Hint</summary><p class="tip">${esc(hint)}</p></details><div class="res"></div>`;
    choices($('.m', box), o, o.indexOf(right), t => { $('.res', box).innerHTML = fb('ok', esc(why)) + nextBtn(it.nextLabel); $('.next', box).onclick = () => end(scoreTries(t)); });
  }
};
const TRANS = { vn: 'Verb to noun', aa: 'Adjective to adverb', na: 'Noun to adjective', pn: 'Positive to negative', ap: 'Action to the person who does it', ca: 'Concrete to abstract quality' };
/* Runs an endless or fixed series of questions */
function runner(box, nextItem, o = {}) {
  let n = 0, sum = 0; const step = () => {
    const it = nextItem(n); if (!it) return o.end && o.end(sum, n);
    box.innerHTML = `${o.total ? `<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${o.total}" aria-valuenow="${n}" aria-label="Progress"><i style="width:${n / o.total * 100}%"></i></div><p class="fine c">${n + 1} of ${o.total}</p>` : ''}<div class="q"></div>`;
    Q[it.type]($('.q', box), it, s => { n++; sum += s; if (s) gain((o.xp || 6) * s * (o.mult || 1)); o.each && o.each(s, it); step(); if (box.getBoundingClientRect().top < 0) box.scrollIntoView(); surprise(); });
  }; step();
}
