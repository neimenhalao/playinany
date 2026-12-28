// Song page: instrument picker, written part, letter names, fingering, playback (abcjs + Web Audio),
// practice loop, print/PDF and the teacher link (one URL, every student picks an instrument, same concert key).
import { parseAbc, writeAbc, keyLabel, noteName, letterLine, bars, TPQ, parseMeter, keyFifths } from './lib/music.js';
import { INSTRUMENTS, BY_ID, partFor, bestShift, bestClassShift, shiftForConcertTonic } from './lib/instruments.js';
import { fingerChart } from './lib/fingerchart.js';
import FING from './fingering.js';

const $ = (id) => document.getElementById(id);
const song = JSON.parse($('song-data').textContent);
song.tokens = parseAbc(song.abc, { key: song.key });
const meter = parseMeter(song.meter);
const compound = meter.d === 8 && meter.n % 3 === 0;
const PROGRAM = { flute: 73, recorder: 74, clarinet: 71, alto_sax: 65, tenor_sax: 66, trumpet: 56, french_horn: 60, trombone: 57, tuba: 58, violin: 40, viola: 41, cello: 42, acoustic_grand_piano: 0, glockenspiel: 9, acoustic_guitar_nylon: 24 };
const SOUNDS = 'https://paulrosen.github.io/midi-js-soundfonts/FluidR3_GM/';
const KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const params = new URLSearchParams(location.search);
const goat = (p) => { try { window.goatcounter?.count({ path: `event-${p}/${song.slug}`, event: true }); } catch { /* no stats */ } };

let instId = params.get('i') && BY_ID[params.get('i')] ? params.get('i') : (document.body.dataset.inst || readPref() || 'flute');
let classTonic = params.get('k') && /^[A-G][b#]?$/.test(params.get('k')) ? params.get('k') : null;
let tempo = Math.min(240, Math.max(30, Number(params.get('t')) || song.tempo));
let letters = params.get('names') !== '0';
let part = null, visual = null;

function readPref() { try { return localStorage.getItem('pia-inst'); } catch { return null; } }
function savePref(v) { try { localStorage.setItem('pia-inst', v); } catch { /* private mode */ } }

function shiftNow(inst) { return classTonic ? shiftForConcertTonic(song, classTonic) : bestShift(song, inst); }

// Phones: two bars per line, so the notes and the letters under them are big enough to read. Print always uses the wide layout.
const phone = window.matchMedia('(max-width: 600px)');
let printing = false;

function drawScore() {
  const inst = BY_ID[instId];
  const narrow = phone.matches && !printing;
  const abc = writeAbc(part.tokens, { title: '', meter: song.meter, key: part.writtenKey, clef: inst.clef, tempo, letters, barsPerLine: narrow ? 2 : 4 });
  const opts = { responsive: 'resize', add_classes: true, paddingtop: 0, paddingbottom: 10, clickListener: onNoteClick, staffwidth: narrow ? 380 : 740 };
  if (inst.id === 'guitar') opts.tablature = [{ instrument: 'guitar', label: '' }];
  visual = window.ABCJS.renderAbc('score', abc, opts)[0];
}

function render() {
  const inst = BY_ID[instId];
  part = partFor(song, inst, shiftNow(inst));
  drawScore();
  $('letters').textContent = letterLine(part.tokens);
  $('letters-title').textContent = `${song.title} letter notes for ${inst.short}`;
  $('letterBox').hidden = !letters;
  const ck = keyLabel(part.concertKey), wk = keyLabel(part.writtenKey);
  $('keyinfo').innerHTML = inst.pitch === 'C' && inst.iv[1] % 12 === 0
    ? `Key: <b>${wk}</b>` : `Written key for ${inst.short}: <b>${wk}</b> <span class="muted">(sounds in ${ck}, concert pitch)</span>`;
  $('fing').innerHTML = fingerChart(inst, part.tokens, FING, (t) => noteName(t.step, t.alter, { octave: true }));
  $('fing-title').textContent = `${inst.name} fingering for the notes in this song`;
  $('inst-note').textContent = [inst.long && inst.long !== inst.name ? inst.long + '.' : '', inst.note || '', part.out ? `${part.out} note(s) fall outside the usual beginner range.` : ''].join(' ').trim();
  fillLoop();
  updateTeacher();
  document.querySelectorAll('[data-inst-name]').forEach((el) => { el.textContent = inst.name; });
}

function onNoteClick(abcElem) {
  if (!abcElem || abcElem.el_type !== 'note' || !abcElem.midiPitches?.length) return;
  const m = abcElem.midiPitches[0].pitch - part.midiTranspose;
  document.querySelectorAll('.fcell').forEach((c) => c.classList.toggle('hit', Number(c.dataset.midi) === m));
  const hit = document.querySelector('.fcell.hit');
  if (hit) hit.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
}

// ---------- loop & playback ----------
function fillLoop() {
  const n = bars(part.tokens).length;
  for (const id of ['loopFrom', 'loopTo']) {
    const sel = $(id), keep = sel.value;
    sel.innerHTML = Array.from({ length: n }, (_, k) => `<option value="${k + 1}">${k + 1}</option>`).join('');
    sel.value = keep && Number(keep) <= n ? keep : id === 'loopFrom' ? '1' : String(Math.min(n, 4));
  }
}
let synth = null, ctx = null, timers = [], playing = false;
const qpm = () => (compound ? tempo * 1.5 : meter.d === 2 ? tempo * 2 : tempo);

// Notes and rests of the notation staff only (guitar tablature adds a second staff), in playing order.
function noteEls() {
  const out = [];
  for (const line of visual?.lines || []) {
    const voice = line.staff?.[0]?.voices?.[0] || [];
    for (const el of voice) if (el.el_type === 'note' && el.abselem) out.push({ classList: { add: (c) => el.abselem.elemset.forEach((e) => e.classList.add(c)), remove: (c) => el.abselem.elemset.forEach((e) => e.classList.remove(c)) } });
  }
  return out;
}

function segment() {
  // tokens of the selected bars (whole tune when the loop is off)
  const all = part.tokens.filter((t) => t.t === 'note' || t.t === 'rest' || t.t === 'bar');
  if (!$('loopOn').checked) return { tokens: part.tokens, first: 0 };
  const a = Number($('loopFrom').value), b = Math.max(a, Number($('loopTo').value));
  let bar = 1, idx = 0, first = -1;
  const out = [];
  for (const t of all) {
    if (t.t === 'bar') { if (bar >= a && bar <= b && out.length) out.push(t); bar++; continue; }
    if (bar >= a && bar <= b) { if (first < 0) first = idx; out.push(t); }
    idx++;
  }
  if (out.length && out[out.length - 1].t !== 'bar') out.push({ t: 'bar', v: '|]' });
  return { tokens: out, first: Math.max(0, first) };
}

async function play() {
  if (playing) return stop();
  const inst = BY_ID[instId];
  const seg = segment();
  const abc = writeAbc(seg.tokens, { title: '', meter: song.meter, key: part.writtenKey, clef: inst.clef, tempo, letters: false });
  const vo = window.ABCJS.renderAbc('*', abc)[0];
  if (!window.ABCJS.synth.supportsAudio()) { $('status').textContent = 'Audio is not supported in this browser.'; return; }
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  await ctx.resume();
  $('play').disabled = true; $('status').textContent = 'Loading sounds…';
  try {
    synth = new window.ABCJS.synth.CreateSynth();
    await synth.init({ visualObj: vo, audioContext: ctx, millisecondsPerMeasure: (meter.barTicks / TPQ) * (60000 / qpm()), options: { program: PROGRAM[inst.sf] ?? 0, midiTranspose: part.midiTranspose, soundFontUrl: SOUNDS, qpm: qpm(), chordsOff: true } });
    await synth.prime();
  } catch (e) { $('status').textContent = 'Could not load the sounds (check your connection).'; $('play').disabled = false; return; }
  $('status').textContent = '';
  $('play').disabled = false;
  playing = true; $('play').textContent = '■ Stop'; $('play').setAttribute('aria-pressed', 'true');
  goat('play');
  run(seg);
}
function run(seg) {
  const els = noteEls();
  const ms = 60000 / qpm() / TPQ;
  let t = 0, k = seg.first;
  synth.start();
  for (const tok of seg.tokens) {
    if (tok.t !== 'note' && tok.t !== 'rest') continue;
    const el = els[k++], start = t;
    timers.push(setTimeout(() => { els.forEach((e) => e.classList.remove('now')); if (el) { el.classList.add('now'); } }, start));
    t += tok.ticks * ms;
  }
  timers.push(setTimeout(() => {
    clearTimers();
    if ($('loopOn').checked && playing) { synth.stop(); run(seg); }
    else stop();
  }, t + 30));
}
function clearTimers() { timers.forEach(clearTimeout); timers = []; }
function stop() {
  clearTimers();
  try { synth?.stop(); } catch { /* already stopped */ }
  playing = false;
  $('play').textContent = '▶ Play'; $('play').setAttribute('aria-pressed', 'false');
  document.querySelectorAll('#score .now').forEach((e) => e.classList.remove('now'));
}

// ---------- teacher link & class set ----------
function classShift() { return bestClassShift(song); }
function updateTeacher() {
  const sel = $('tKey');
  if (!sel.options.length) {
    const def = partFor(song, BY_ID.flute, classShift()).concertKey;
    const defName = def.letter + (def.alter === 1 ? '#' : def.alter === -1 ? 'b' : '');
    sel.innerHTML = KEYS.map((k) => `<option value="${k}"${k === (classTonic || defName) ? ' selected' : ''}>${k.replace('b', '♭').replace('#', '♯')}</option>`).join('');
  }
  const base = location.origin + location.pathname.replace(/[^/]+\/$/, (m) => (BY_ID[m.slice(0, -1)] ? '' : m));
  const url = `${base}?k=${encodeURIComponent(sel.value)}&t=${tempo}`;
  $('tLink').value = url;
  // concert-key fit per instrument
  const s = shiftForConcertTonic(song, sel.value);
  $('tFit').innerHTML = INSTRUMENTS.map((i) => { const p = partFor(song, i, s); return `<li class="${p.out ? 'warn' : 'ok'}">${i.name}: ${keyLabel(p.writtenKey)}${p.out ? ` – ${p.out} note(s) out of range` : ''}</li>`; }).join('');
}
function printParts(ids) {
  const s = shiftForConcertTonic(song, $('tKey').value);
  const box = $('printParts');
  box.innerHTML = '';
  for (const id of ids) {
    const inst = BY_ID[id]; if (!inst) continue;
    const p = partFor(song, inst, s);
    const div = document.createElement('section');
    div.className = 'ppart';
    div.innerHTML = `<h2>${song.title} – ${inst.long || inst.name}</h2><p class="muted">Written key ${keyLabel(p.writtenKey)} · concert ${keyLabel(p.concertKey)}</p><div></div>`;
    box.appendChild(div);
    window.ABCJS.renderAbc(div.lastElementChild, writeAbc(p.tokens, { title: '', meter: song.meter, key: p.writtenKey, clef: inst.clef, letters, barsPerLine: 4 }), { staffwidth: 680 });
  }
  document.body.classList.add('printing-parts');
  goat('print-class');
  setTimeout(() => { window.print(); }, 300);
}
window.addEventListener('beforeprint', () => { if (phone.matches && part) { stop(); printing = true; drawScore(); } });
window.addEventListener('afterprint', () => {
  document.body.classList.remove('printing-parts');
  if (printing) { printing = false; drawScore(); }
});

// ---------- wiring ----------
function init() {
  const sel = $('inst');
  sel.innerHTML = INSTRUMENTS.map((i) => `<option value="${i.id}">${i.name}${i.pitch !== 'C' ? ` (${i.pitch})` : ''}</option>`).join('');
  sel.value = instId;
  sel.addEventListener('change', () => { stop(); instId = sel.value; savePref(instId); render(); syncUrl(); goat('instrument-' + instId); });
  $('names').checked = letters;
  $('names').addEventListener('change', () => { letters = $('names').checked; render(); syncUrl(); });
  $('tempo').value = tempo; $('tempoOut').textContent = tempo;
  $('tempo').addEventListener('input', () => { tempo = Number($('tempo').value); $('tempoOut').textContent = tempo; });
  $('tempo').addEventListener('change', () => { stop(); render(); syncUrl(); });
  $('play').addEventListener('click', play);
  for (const id of ['loopOn', 'loopFrom', 'loopTo']) $(id).addEventListener('change', () => { if (playing) stop(); });
  $('print').addEventListener('click', () => { goat('print'); window.print(); });
  $('tKey').addEventListener('change', updateTeacher);
  $('tCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('tLink').value); $('tCopy').textContent = 'Copied!'; } catch { $('tLink').select(); }
    goat('teacher-link'); setTimeout(() => { $('tCopy').textContent = 'Copy link'; }, 1800);
  });
  $('tPrint').addEventListener('click', () => {
    const ids = [...document.querySelectorAll('#tParts input:checked')].map((c) => c.value);
    if (ids.length) printParts(ids);
  });
  $('tParts').innerHTML = INSTRUMENTS.map((i) => `<label><input type="checkbox" value="${i.id}"${['flute', 'clarinet', 'alto-sax', 'trumpet', 'trombone'].includes(i.id) ? ' checked' : ''}> ${i.name}</label>`).join('');
  if (classTonic) {
    $('classBanner').hidden = false;
    $('classKey').textContent = classTonic.replace('b', '♭').replace('#', '♯');
    if (!params.get('i')) sel.focus();
  }
  render();
  phone.addEventListener('change', () => { if (!printing) { stop(); drawScore(); } });
}
function syncUrl() {
  const p = new URLSearchParams(location.search);
  p.set('i', instId);
  if (tempo !== song.tempo) p.set('t', tempo); else p.delete('t');
  if (!letters) p.set('names', '0'); else p.delete('names');
  history.replaceState(null, '', `${location.pathname}?${p}`);
}

if (window.ABCJS) init();
else window.addEventListener('load', init);
