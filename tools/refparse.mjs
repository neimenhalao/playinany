// Tolerant readers for REFERENCE notation (LilyPond from Wikipedia/Mutopia, ABC from tune collections).
// Used only by tools/verify-refs.mjs to compare our melodies against independent sources.
// Output: [{ midi, ticks }] with ties merged, rests dropped (rests are kept as {rest:true} for display).

const NAT = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const LET = ['c', 'd', 'e', 'f', 'g', 'a', 'b'];
const Q = 480;

// ---------------- LilyPond ----------------
function lyPitchName(name, lang) {
  // returns {letter, alter} or null
  let n = name;
  if (lang === 'deutsch') {
    if (n === 'h') return { letter: 'b', alter: 0 };
    if (n === 'b') return { letter: 'b', alter: -1 };
    if (n === 'his') return { letter: 'b', alter: 1 };
    if (n === 'as') return { letter: 'a', alter: -1 };
    if (n === 'es') return { letter: 'e', alter: -1 };
    if (n === 'ases') return { letter: 'a', alter: -2 };
    if (n === 'heses') return { letter: 'b', alter: -2 };
  }
  if (lang === 'english') {
    const m = /^([a-g])(s|f|ss|ff|x|sharp|flat|sharpsharp|flatflat)?$/.exec(n);
    if (m) return { letter: m[1], alter: { s: 1, sharp: 1, ss: 2, x: 2, sharpsharp: 2, f: -1, flat: -1, ff: -2, flatflat: -2 }[m[2]] || 0 };
  }
  const m = /^([a-g])((?:is|es|s)*)$/.exec(n);
  if (!m) return null;
  let alter = 0;
  const suf = m[2];
  if (m[1] === 'a' && suf.startsWith('s')) alter = -1 - (suf.slice(1).match(/es/g) || []).length; // as, ases
  else if (m[1] === 'e' && suf.startsWith('s')) alter = -1 - (suf.slice(1).match(/es/g) || []).length; // es, eses
  else { alter += (suf.match(/is/g) || []).length; alter -= (suf.match(/es/g) || []).length; }
  return { letter: m[1], alter };
}

function stripComments(s) {
  return s.replace(/%\{[\s\S]*?%\}/g, ' ').replace(/%[^\n]*/g, ' ');
}

// find matching brace starting at index of '{'
function block(s, i) {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '"') { j = s.indexOf('"', j + 1); if (j < 0) return s.length; continue; }
    if (s[j] === '{') depth++;
    else if (s[j] === '}') { depth--; if (depth === 0) return j; }
  }
  return s.length;
}

export function lilyMelodies(text) {
  // returns list of candidate melodies [{name, notes}]
  const src = stripComments(text);
  const lang = /\\language\s+"deutsch"/.test(src) ? 'deutsch' : /\\language\s+"english"/.test(src) ? 'english' : 'nederlands';
  const out = [];
  const re = /(?:([A-Za-z]+)\s*=\s*)?\\relative\s*([a-g][',]*)?\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    const start = src.indexOf('{', m.index + m[0].length - 1);
    const end = block(src, start);
    const body = src.slice(start + 1, end);
    try {
      const notes = parseLyBody(body, lang, m[2] || "c'", true);
      if (notes.filter((n) => !n.rest).length >= 4) out.push({ name: m[1] || '', notes });
    } catch (e) { /* ignore unparsable block */ }
  }
  // absolute-mode melody variables (Mutopia hymn files): Soprano = { ... }, melody = { ... }
  const av = /(?:^|\n)\s*(soprano|Soprano|sopranoMusic|melody|Melody|melodia|tune|violinOne|violin)\s*=\s*\{/g;
  while ((m = av.exec(src))) {
    const start = src.indexOf('{', m.index + m[0].length - 1);
    try { const notes = parseLyBody(src.slice(start + 1, block(src, start)), lang, null, false); if (notes.filter((n) => !n.rest).length >= 4) out.push({ name: m[1], notes }); } catch (e) { /* skip */ }
  }
  if (!out.length) {
    // absolute-mode fallback: first { ... } after \new Voice or \score
    const i = src.search(/\\new\s+(Voice|Staff)[^{]*\{/);
    if (i >= 0) {
      const start = src.indexOf('{', i);
      const notes = parseLyBody(src.slice(start + 1, block(src, start)), lang, null, false);
      if (notes.length >= 4) out.push({ name: 'absolute', notes });
    }
  }
  return out;
}

function octaveFromMarks(marks) { let o = 0; for (const c of marks || '') o += c === "'" ? 1 : -1; return o; }

function parseLyBody(body, lang, relArg, relative) {
  const notes = [];
  // reference pitch as diatonic step (octave*7 + letter)
  let ref = null;
  if (relative) {
    const rm = /^([a-g])([',]*)$/.exec(relArg);
    ref = (3 + octaveFromMarks(rm[2])) * 7 + LET.indexOf(rm[1]);
  }
  let dur = Q;
  let tupletStack = [];
  let tieNext = false;
  const s = body;
  let i = 0;
  const skipBlock = () => { const j = s.indexOf('{', i); if (j < 0) return; i = block(s, j) + 1; };
  while (i < s.length) {
    const rest = s.slice(i);
    let mm;
    if ((mm = /^\s+/.exec(rest))) { i += mm[0].length; continue; }
    if ((mm = /^"[^"]*"/.exec(rest))) { i += mm[0].length; continue; }
    if ((mm = /^\\(markup|header|paper|layout|midi|lyricmode|lyricsto|addlyrics|grace|acciaccatura|appoggiatura|slashedGrace|afterGrace)\b/.exec(rest))) {
      i += mm[0].length;
      if (mm[1] === 'lyricsto') { i = s.indexOf('{', i) >= 0 ? s.indexOf('{', i) : s.length; i = block(s, i) + 1; continue; }
      // skip next {...} or single token
      const nxt = /^\s*(\{|[^\s]+)/.exec(s.slice(i));
      if (nxt && nxt[1] === '{') { const j = s.indexOf('{', i); i = block(s, j) + 1; }
      else if (nxt) i += nxt[0].length;
      continue;
    }
    if ((mm = /^\\new\s+Lyrics\b/.exec(rest))) { i += mm[0].length; skipBlock(); continue; }
    if ((mm = /^\\(times|tuplet)\s+(\d+)\/(\d+)\s*(\d+(?:\/\d+)?)?\s*\{/.exec(rest))) {
      const [a, b] = mm[1] === 'times' ? [Number(mm[2]), Number(mm[3])] : [Number(mm[3]), Number(mm[2])];
      const j = i + mm[0].length - 1;
      tupletStack.push({ end: block(s, j), f: a / b });
      i += mm[0].length;
      continue;
    }
    if ((mm = /^\\(key)\s+\\?[a-z]+\s*\\[a-z]+/.exec(rest))) { i += mm[0].length; continue; }
    if ((mm = /^\\(time|partial|clef|bar|mark|tempo|set|override|unset|once|revert|tweak)\b[^\n\\{}]*/.exec(rest))) { i += mm[0].length; continue; }
    if ((mm = /^\\relative\s*[a-g]?[',]*/.exec(rest))) { i += mm[0].length; continue; }
    if ((mm = /^\\transpose\s+[a-g][a-z]*[',]*\s+[a-g][a-z]*[',]*/.exec(rest))) { i += mm[0].length; continue; }
    if ((mm = /^\\[A-Za-z]+/.exec(rest))) { i += mm[0].length; continue; }
    if ((mm = /^<<|^>>/.exec(rest))) { i += 2; continue; }
    if ((mm = /^<([^>]*)>(\d+\.*)?/.exec(rest))) {
      // chord: take the first pitch for relative reference, highest for melody
      const parts = mm[1].trim().split(/\s+/).filter((p) => /^[a-g]/.test(p));
      let first = null, top = null, localRef = ref;
      for (const p of parts) {
        const pm = /^([a-z]+)([',]*)/.exec(p);
        const pn = lyPitchName(pm[1], lang); if (!pn) continue;
        const st = placeStep(pn.letter, pm[2], localRef, relative);
        localRef = st;
        const midi = stepMidi(st, pn.alter);
        if (first === null) first = st;
        if (!top || midi > top.midi) top = { midi };
      }
      if (mm[2]) dur = lyDur(mm[2]);
      if (first !== null) ref = first;
      if (top) pushNote(top.midi);
      i += mm[0].length;
      continue;
    }
    if ((mm = /^([a-z]+)([',]*)(!|\?)?(=[',]*)?(\d+\.*)?(\*\d+(?:\/\d+)?)?/.exec(rest))) {
      const name = mm[1];
      if (name === 'r' || name === 's' || name === 'R') {
        if (mm[5]) dur = lyDur(mm[5]);
        if (name !== 's') notes.push({ rest: true, ticks: scale(dur) });
        i += mm[0].length; continue;
      }
      const pn = lyPitchName(name, lang);
      if (!pn) { i += mm[0].length; continue; }
      const st = placeStep(pn.letter, mm[2], ref, relative);
      if (relative) ref = st;
      if (mm[5]) dur = lyDur(mm[5]);
      pushNote(stepMidi(st, pn.alter));
      i += mm[0].length;
      continue;
    }
    if (rest[0] === '~') { tieNext = true; i++; continue; }
    if (rest[0] === '}') { i++; continue; }
    i++;
    while (tupletStack.length && i > tupletStack[tupletStack.length - 1].end) tupletStack.pop();
  }
  function scale(d) { return Math.round(tupletStack.reduce((x, t) => x * t.f, d)); }
  function pushNote(midi) {
    while (tupletStack.length && i > tupletStack[tupletStack.length - 1].end) tupletStack.pop();
    const t = scale(dur);
    const last = notes[notes.length - 1];
    if (tieNext && last && !last.rest && last.midi === midi) last.ticks += t;
    else notes.push({ midi, ticks: t });
    tieNext = false;
  }
  return notes;
}
function lyDur(str) {
  const m = /^(\d+)(\.*)$/.exec(str);
  let d = (4 * Q) / Number(m[1]);
  let add = d / 2;
  for (let k = 0; k < m[2].length; k++) { d += add; add /= 2; }
  return d;
}
function placeStep(letter, marks, ref, relative) {
  const li = LET.indexOf(letter);
  if (!relative) return (3 + octaveFromMarks(marks)) * 7 + li;
  // closest step to ref with this letter
  let best = null;
  for (let o = 0; o < 10; o++) {
    const st = o * 7 + li;
    if (best === null || Math.abs(st - ref) < Math.abs(best - ref)) best = st;
  }
  return best + 7 * octaveFromMarks(marks);
}
function stepMidi(st, alter) { return 12 * (Math.floor(st / 7) + 1) + NAT[LET[st % 7]] + alter; }

// ---------------- ABC (tolerant) ----------------
const ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const MAJ = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 };
const MODES = { '': 0, m: -3, min: -3, maj: 0, ion: 0, mix: -1, dor: -2, aeo: -3, phr: -4, lyd: 1, loc: -5 };
function abcKeyFifths(k) {
  const m = /^\s*([A-G])([b#]?)\s*([a-zA-Z]*)/.exec(k || 'C');
  if (!m) return 0;
  const mode = (m[3] || '').toLowerCase().slice(0, 3);
  return MAJ[m[1]] + (m[2] === '#' ? 7 : m[2] === 'b' ? -7 : 0) + (MODES[mode === 'm' ? 'm' : mode] ?? 0);
}
function sigAlter(f, L) {
  if (f > 0) return ORDER.slice(0, f).includes(L) ? 1 : 0;
  if (f < 0) return ORDER.slice().reverse().slice(0, -f).includes(L) ? -1 : 0;
  return 0;
}

export function abcMelody(text) {
  const tunes = text.split(/\n(?=X:)/);
  const tune = tunes.find((t) => /^X:/m.test(t)) || text;
  const lines = tune.split(/\r?\n/);
  let unit = null, meter = '4/4', fifths = 0;
  let body = [];
  let inFirstVoice = true, firstVoiceId = null;
  for (const ln of lines) {
    const h = /^([A-Za-z]):\s*(.*)$/.exec(ln);
    if (h) {
      const [, f, v] = h;
      if (f === 'L') unit = v.trim();
      else if (f === 'M') meter = v.trim();
      else if (f === 'K') { fifths = abcKeyFifths(v); body.push({ key: fifths }); }
      else if (f === 'V') { const id = v.trim().split(/\s/)[0]; if (firstVoiceId === null) firstVoiceId = id; inFirstVoice = id === firstVoiceId; }
      continue;
    }
    if (/^%/.test(ln) || /^w:/i.test(ln)) continue;
    if (inFirstVoice) body.push(ln);
  }
  if (!unit) {
    const [n, d] = meter.split('/').map(Number);
    unit = n / d < 0.75 ? '1/16' : '1/8';
  }
  const [un, ud] = unit.split('/').map(Number);
  const unitT = (4 * Q * un) / ud;
  const notes = [];
  let barAcc = {};
  let tie = false;
  let tuplet = null;
  let broken = null;
  for (const item of body) {
    if (typeof item === 'object') { fifths = item.key; continue; }
    let s = item.replace(/"[^"]*"/g, ' ').replace(/![^!]*!/g, ' ').replace(/\+[^+\s]*\+/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/\[[A-Za-z]:[^\]]*\]/g, (m) => { if (/^\[K:/.test(m)) { fifths = abcKeyFifths(m.slice(3)); } return ' '; });
    let i = 0;
    while (i < s.length) {
      const r = s.slice(i);
      let m;
      if ((m = /^\|/.exec(r)) || (m = /^:/.exec(r))) { barAcc = {}; i += 1; continue; }
      if ((m = /^\((\d)(:\d)?(:\d)?/.exec(r))) { const p = Number(m[1]); tuplet = { p, left: p, f: p === 3 ? 2 / 3 : p === 2 ? 1.5 : p === 4 ? 0.75 : (p - 1) / p }; i += m[0].length; continue; }
      if ((m = /^\[([^\]|]+)\]([\d/]*)/.exec(r)) && /[A-Ga-g]/.test(m[1]) && !/^\d/.test(m[1])) {
        // chord: take the highest note
        const inner = [...m[1].matchAll(/(\^\^|\^|=|__|_)?([A-Ga-g])([,']*)([\d/]*)/g)];
        let top = null;
        for (const x of inner) { const nn = noteOf(x[1], x[2], x[3]); if (!top || nn > top) top = nn; }
        const len = m[2] || (inner[0] && inner[0][4]) || '';
        addNote(top, len);
        i += m[0].length; continue;
      }
      if ((m = /^\[\d/.exec(r))) { i += 2; continue; }
      if ((m = /^(\^\^|\^|=|__|_)?([A-Ga-gzxZ])([,']*)([\d]*\/*[\d]*)/.exec(r))) {
        if (/[zxZ]/.test(m[2])) { addRest(m[4]); }
        else addNote(noteOf(m[1], m[2], m[3]), m[4]);
        i += m[0].length; continue;
      }
      if (r[0] === '-') { tie = true; i++; continue; }
      if (r[0] === '>' || r[0] === '<') { broken = r[0]; i++; continue; }
      i++;
    }
  }
  function noteOf(acc, l, oct) {
    const L = l.toUpperCase();
    let o = l === L ? 4 : 5;
    for (const c of oct) o += c === "'" ? 1 : -1;
    const key = L + o;
    let alter;
    if (acc) { alter = { '^^': 2, '^': 1, '=': 0, _: -1, __: -2 }[acc]; barAcc[key] = alter; }
    else alter = key in barAcc ? barAcc[key] : sigAlter(fifths, L);
    return 12 * (o + 1) + NAT[L.toLowerCase()] + alter;
  }
  function lenOf(str) {
    if (!str) return 1;
    const m = /^(\d*)(\/*)(\d*)$/.exec(str);
    const num = m[1] ? Number(m[1]) : 1;
    let den = 1;
    if (m[2]) den = m[3] ? Number(m[3]) : 2 ** m[2].length;
    return num / den;
  }
  function ticksFor(str) {
    let t = lenOf(str) * unitT;
    if (tuplet) { t *= tuplet.f; if (--tuplet.left <= 0) tuplet = null; }
    return t;
  }
  function applyBroken(t) {
    const prev = notes[notes.length - 1];
    if (broken && prev) {
      if (broken === '>') { prev.ticks += prev.ticks / 2; t = t / 2; } else { prev.ticks -= prev.ticks / 2; t = t * 1.5; }
    }
    broken = null;
    return t;
  }
  function addNote(midi, len) {
    let t = applyBroken(ticksFor(len));
    const last = notes[notes.length - 1];
    if (tie && last && !last.rest && last.midi === midi) last.ticks += t;
    else notes.push({ midi, ticks: t });
    tie = false;
  }
  function addRest(len) { notes.push({ rest: true, ticks: applyBroken(ticksFor(len)) }); tie = false; }
  return notes.map((n) => ({ ...n, ticks: Math.round(n.ticks) }));
}

// ---------------- comparison ----------------
// Compare two pitch sequences transposition-invariantly using the intervals between consecutive notes.
// Semi-global alignment: all of OUR melody is aligned against the best-matching stretch of the reference
// (references often contain extra verses, introductions or other voices). Octave jumps are ignored (interval mod 12
// compared when the reference parser may have misplaced an octave).
export function compareMelodies(ours, ref) {
  const a = ours.filter((n) => !n.rest).map((n) => n.midi);
  const b = ref.filter((n) => !n.rest).map((n) => n.midi);
  const ia = a.slice(1).map((x, k) => x - a[k]);
  const ib = b.slice(1).map((x, k) => x - b[k]);
  const n = ia.length, m = ib.length;
  if (!n || !m) return { coverage: 0, agreement: 0, diffs: [], ourLen: a.length, refLen: b.length };
  const eq = (x, y) => (((x - y) % 12) + 12) % 12 === 0;
  // D[i][j] = edit distance aligning ia[0..i) ending at ib position j (free start in ib)
  const D = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = 1; i <= n; i++) D[i][0] = i;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    D[i][j] = Math.min(D[i - 1][j - 1] + (eq(ia[i - 1], ib[j - 1]) ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
  }
  let bj = 0;
  for (let j = 1; j <= m; j++) if (D[n][j] < D[n][bj]) bj = j;
  const dist = D[n][bj];
  // traceback to list our positions that differ
  const diffs = [];
  let i = n, j = bj;
  while (i > 0) {
    if (j > 0 && D[i][j] === D[i - 1][j - 1] + (eq(ia[i - 1], ib[j - 1]) ? 0 : 1)) { if (!eq(ia[i - 1], ib[j - 1])) diffs.push(i); i--; j--; }
    else if (D[i][j] === D[i - 1][j] + 1) { diffs.push(i); i--; }
    else j--;
  }
  const agreement = Math.max(0, 1 - dist / n);
  return { coverage: Math.min(1, m / n), agreement, diffs: diffs.reverse(), ourLen: a.length, refLen: b.length };
}

// ---------------- MIDI (format 0/1) ----------------
// Returns melodies per track/channel: [{name, notes:[{midi,ticks}]}]; overlapping notes keep the highest.
export function midiMelodies(buf) {
  const u8 = new Uint8Array(buf);
  let p = 0;
  const rd32 = () => (u8[p++] << 24) | (u8[p++] << 16) | (u8[p++] << 8) | u8[p++];
  const rd16 = () => (u8[p++] << 8) | u8[p++];
  const vlq = () => { let v = 0, b; do { b = u8[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
  if (String.fromCharCode(...u8.slice(0, 4)) !== 'MThd') return [];
  p = 8; rd16(); const ntr = rd16(); const div = rd16();
  p = 14;
  const events = {}; // key track:channel -> [{on, off, midi}]
  for (let t = 0; t < ntr && p < u8.length; t++) {
    const id = String.fromCharCode(...u8.slice(p, p + 4)); p += 4;
    const len = rd32(); const end = p + len;
    if (id !== 'MTrk') { p = end; continue; }
    let time = 0, status = 0; const open = {};
    while (p < end) {
      time += vlq();
      let b = u8[p];
      if (b & 0x80) { status = b; p++; }
      const type = status & 0xf0, ch = status & 0x0f;
      if (status === 0xff) { p++; const l = vlq(); p += l; continue; }
      if (status === 0xf0 || status === 0xf7) { const l = vlq(); p += l; continue; }
      const d1 = u8[p++];
      const d2 = (type === 0xc0 || type === 0xd0) ? 0 : u8[p++];
      const key = `${t}:${ch}`;
      if (type === 0x90 && d2 > 0) { (open[key] ||= {})[d1] = time; }
      else if (type === 0x80 || (type === 0x90 && d2 === 0)) {
        const st = open[key]?.[d1];
        if (st !== undefined) { (events[key] ||= []).push({ on: st, off: time, midi: d1 }); delete open[key][d1]; }
      }
    }
    p = end;
  }
  const out = [];
  for (const [key, evs] of Object.entries(events)) {
    evs.sort((a, b) => a.on - b.on || b.midi - a.midi);
    const notes = [];
    let lastOn = -1;
    for (const e of evs) {
      if (e.on === lastOn) continue; // chord: keep highest (sorted first)
      const prev = notes[notes.length - 1];
      if (prev && !prev.rest && e.on - prev._on - prev._len > 0 && e.on - prev._on - prev._len <= div / 3) { prev.ticks = Math.round(((e.on - prev._on) * 480) / div); prev._len = e.on - prev._on; }
      if (prev && prev._on + prev._len < e.on) notes.push({ rest: true, ticks: Math.round(((e.on - prev._on - prev._len) * 480) / div), _on: 0, _len: 0 });
      if (prev && !prev.rest && e.on < prev._on + prev._len) prev.ticks = Math.round(((e.on - prev._on) * 480) / div);
      notes.push({ midi: e.midi, ticks: Math.round(((e.off - e.on) * 480) / div), _on: e.on, _len: e.off - e.on });
      lastOn = e.on;
    }
    out.push({ name: 'midi ' + key, notes: notes.map(({ midi, ticks, rest }) => (rest ? { rest, ticks } : { midi, ticks })) });
  }
  return out;
}
