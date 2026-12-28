// Music core shared by the browser and the build: a small ABC-subset parser, spelled transposition,
// ABC writer (with letter names), range/difficulty analysis. No dependencies.
//
// Supported ABC subset (melodies are stored in this subset, see src/songs/):
//   notes  [^^|^|=|_|__]?[A-Ga-g][,']*  with length  2 3 4 6 8 /2 /4 3/2 ...  (L: default unit, 1/8 by default)
//   rests  z
//   ties   -   (after a note)          tuplets (3
//   chords "G" "D7" "Am/C"  (our own chord symbols)
//   bars   |  ||  |]  [|  |:  :|  :|:  ::      endings  [1  [2  (also |1 |2)
//   line breaks (kept as layout hints)

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = [0, 2, 4, 5, 7, 9, 11];
export const TPQ = 480; // ticks per quarter note

// step = octave*7 + letterIndex, with octave 4 = middle-C octave (C4 = MIDI 60)
export const midiOf = (step, alter) => 12 * (Math.floor(step / 7) + 1) + NAT[((step % 7) + 7) % 7] + alter;
export const letterOf = (step) => LETTERS[((step % 7) + 7) % 7];
export const octaveOf = (step) => Math.floor(step / 7);

// ---------- keys ----------
const MAJOR_FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 };
const MODE_OFFSET = { maj: 0, ion: 0, min: -3, aeo: -3, dor: -2, mix: -1, lyd: 1, phr: -4, loc: -5 };
const ORDER_SHARPS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];

export function parseKey(k) {
  const m = /^([A-G])([b#]?)\s*(m|min|maj|dor|mix|aeo|ion|lyd|phr|loc)?$/i.exec(k.trim());
  if (!m) throw new Error('Bad key: ' + k);
  const letter = m[1].toUpperCase();
  const alter = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  let mode = (m[3] || 'maj').toLowerCase();
  if (mode === 'm') mode = 'min';
  mode = mode.slice(0, 3);
  return { letter, alter, mode };
}
export function keyFifths(key) {
  const k = typeof key === 'string' ? parseKey(key) : key;
  return MAJOR_FIFTHS[k.letter] + 7 * k.alter + MODE_OFFSET[k.mode];
}
export function keyName(k) {
  const acc = k.alter === 1 ? '#' : k.alter === -1 ? 'b' : k.alter === 2 ? '##' : k.alter === -2 ? 'bb' : '';
  const mode = k.mode === 'maj' ? '' : k.mode === 'min' ? 'm' : k.mode;
  return k.letter + acc + mode;
}
export function keyLabel(k) {
  const acc = k.alter === 1 ? '♯' : k.alter === -1 ? '♭' : '';
  const mode = { maj: 'major', min: 'minor', dor: 'Dorian', mix: 'Mixolydian' }[k.mode] || k.mode;
  return `${k.letter}${acc} ${mode}`;
}
// alteration that the key signature gives a letter
export function keySigAlter(fifths, letter) {
  if (fifths > 0) return ORDER_SHARPS.slice(0, fifths).includes(letter) ? 1 : 0;
  if (fifths < 0) return ORDER_SHARPS.slice().reverse().slice(0, -fifths).includes(letter) ? -1 : 0;
  return 0;
}

// ---------- intervals ----------
// an interval is [diatonic steps, semitones]
export function transposeStep(step, alter, [d, s]) {
  const ns = step + d;
  const target = midiOf(step, alter) + s;
  const na = target - midiOf(ns, 0);
  return [ns, na];
}
export function transposeKey(k, iv) {
  const step = LETTERS.indexOf(k.letter) + 28;
  const [ns, na] = transposeStep(step, k.alter, iv);
  return { letter: letterOf(ns), alter: na, mode: k.mode };
}
// interval from semitone count with a chosen spelling, used for key changes
export const SEMI_TO_DIA = { '-6': -4, '-5': -3, '-4': -2, '-3': -2, '-2': -1, '-1': -1, 0: 0, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3 };

// Spell a key-change of s semitones so that the resulting key has the fewest accidentals.
export function keyShiftInterval(key, s) {
  let best = null;
  for (const d of [-1, 0, 1].map((x) => SEMI_TO_DIA[s] + x)) {
    const iv = [d, s];
    const nk = transposeKey(key, iv);
    if (Math.abs(nk.alter) > 1) continue;
    const f = Math.abs(keyFifths(nk));
    if (f > 7) continue;
    if (!best || f < best.f) best = { iv, f };
  }
  return best ? best.iv : [SEMI_TO_DIA[s], s];
}

// ---------- parsing ----------
function frac(str) {
  // "", "2", "/2", "3/2", "/" -> multiplier of the unit length
  if (!str) return 1;
  if (str === '/') return 0.5;
  const m = /^(\d*)(\/(\d*))?$/.exec(str);
  if (!m) throw new Error('Bad length ' + str);
  const num = m[1] ? Number(m[1]) : 1;
  const den = m[2] ? (m[3] ? Number(m[3]) : 2) : 1;
  return num / den;
}

export function parseMeter(meter) {
  const [n, d] = meter.split('/').map(Number);
  return { n, d, barTicks: (n * 4 * TPQ) / d };
}

export function parseAbc(body, { key = 'C', unit = '1/8' } = {}) {
  const k = parseKey(key);
  const fifths = keyFifths(k);
  const [un, ud] = unit.split('/').map(Number);
  const unitTicks = (4 * TPQ * un) / ud;
  const tokens = [];
  let barAcc = {};
  let pendingChord = null;
  let tuplet = null; // {p, left}
  let i = 0;
  const s = body;
  while (i < s.length) {
    const c = s[i];
    if (c === '\n') { tokens.push({ t: 'nl' }); i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '%') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '"') {
      const j = s.indexOf('"', i + 1);
      pendingChord = s.slice(i + 1, j);
      i = j + 1;
      continue;
    }
    // bar lines and endings
    const bm = /^(:\|:|::|:\|\]|:\||\|:|\|\]|\[\||\|\||\|)([12])?/.exec(s.slice(i));
    if (bm && !(c === '[' && /\[[12]/.test(s.slice(i, i + 2)))) {
      let v = bm[1];
      if (v === '::') v = ':|:';
      if (v === ':|]') v = ':|';
      tokens.push({ t: 'bar', v });
      barAcc = {};
      i += bm[1].length;
      if (bm[2]) { tokens.push({ t: 'ending', n: Number(bm[2]) }); i += 1; }
      continue;
    }
    const em = /^\[([12])/.exec(s.slice(i));
    if (em) { tokens.push({ t: 'ending', n: Number(em[1]) }); i += 2; continue; }
    const tm = /^\((\d)/.exec(s.slice(i));
    if (tm) { tuplet = { p: Number(tm[1]), left: Number(tm[1]) }; tokens.push({ t: 'tuplet', p: tuplet.p }); i += 2; continue; }
    const nm = /^(\^\^|\^|=|__|_)?([A-Ga-gz])([,']*)(\d*\/?\d*)(-?)/.exec(s.slice(i));
    if (nm) {
      const [all, acc, l, oct, len, tie] = nm;
      let mult = frac(len);
      let ticks = mult * unitTicks;
      const nominal = ticks;
      if (tuplet) { ticks = (ticks * (tuplet.p === 3 ? 2 : tuplet.p === 2 ? 3 : tuplet.p - 1)) / tuplet.p; if (--tuplet.left === 0) tuplet = null; }
      if (Math.abs(ticks - Math.round(ticks)) > 1e-6) throw new Error('Unsupported length at ' + s.slice(i, i + 10));
      ticks = Math.round(ticks);
      if (l === 'z') {
        tokens.push({ t: 'rest', ticks, nominal, chord: pendingChord });
      } else {
        const letter = l.toUpperCase();
        let octave = l === letter ? 4 : 5;
        for (const ch of oct) octave += ch === "'" ? 1 : -1;
        const step = octave * 7 + LETTERS.indexOf(letter);
        let alter;
        if (acc) {
          alter = { '^^': 2, '^': 1, '=': 0, _: -1, __: -2 }[acc];
          barAcc[step] = alter;
        } else alter = step in barAcc ? barAcc[step] : keySigAlter(fifths, letter);
        tokens.push({ t: 'note', step, alter, midi: midiOf(step, alter), ticks, nominal, tie: !!tie, chord: pendingChord });
      }
      pendingChord = null;
      i += all.length;
      continue;
    }
    throw new Error(`Cannot parse ABC near "${s.slice(i, i + 12)}"`);
  }
  return tokens;
}

// Split tokens into bars: [{ticks, notes:[...], start, end, ending}]
export function bars(tokens) {
  const out = [];
  let cur = { ticks: 0, items: [], open: null, close: null, ending: null };
  const push = (closeV) => {
    if (cur.items.length) { cur.close = closeV; out.push(cur); }
    cur = { ticks: 0, items: [], open: closeV, close: null, ending: null };
  };
  for (const tk of tokens) {
    if (tk.t === 'bar') push(tk.v);
    else if (tk.t === 'ending') cur.ending = tk.n;
    else if (tk.t === 'note' || tk.t === 'rest') { cur.items.push(tk); cur.ticks += tk.ticks; }
  }
  push('end');
  return out;
}

export function notesOnly(tokens) { return tokens.filter((t) => t.t === 'note'); }

// ---------- transposition of a token list ----------
export function transposeTokens(tokens, iv) {
  return tokens.map((t) => {
    if (t.t !== 'note' && !(t.chord)) return t;
    const o = { ...t };
    if (t.t === 'note') {
      const [ns, na] = transposeStep(t.step, t.alter, iv);
      o.step = ns; o.alter = na; o.midi = midiOf(ns, na);
    }
    if (t.chord) o.chord = transposeChord(t.chord, iv);
    return o;
  });
}

export function transposeChord(ch, iv) {
  // root, quality, optional /bass; parentheses kept
  return ch.replace(/([A-G])([b#]?)/g, (m, l, a) => {
    const alter = a === '#' ? 1 : a === 'b' ? -1 : 0;
    const [ns, na] = transposeStep(LETTERS.indexOf(l) + 28, alter, iv);
    return letterOf(ns) + (na === 1 ? '#' : na === -1 ? 'b' : na === 2 ? '##' : na === -2 ? 'bb' : '');
  });
}

// ---------- names ----------
export function noteName(step, alter, { octave = false, unicode = true } = {}) {
  const acc = alter === 1 ? (unicode ? '♯' : '#') : alter === -1 ? (unicode ? '♭' : 'b') : alter === 2 ? (unicode ? '𝄪' : '##') : alter === -2 ? (unicode ? '𝄫' : 'bb') : '';
  return letterOf(step) + acc + (octave ? octaveOf(step) : '');
}
// Written letter names bar by bar, e.g. "E D C | E D C". A note tied to the one before it is shown as "–".
export function letterLine(tokens) {
  let tied = false;
  return bars(tokens).map((b) => b.items.filter((t) => t.t === 'note').map((t) => { const s = tied ? '–' : noteName(t.step, t.alter); tied = t.tie; return s; }).join(' ')).join(' | ');
}
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const midiName = (m) => SHARP_NAMES[m % 12] + (Math.floor(m / 12) - 1);

// ---------- ABC writer ----------
function lenStr(ticks, unitTicks) {
  const r = ticks / unitTicks;
  if (r === 1) return '';
  if (Number.isInteger(r)) return String(r);
  for (const d of [2, 4, 8, 16]) {
    const n = r * d;
    if (Number.isInteger(n)) return (n === 1 ? '' : String(n)) + '/' + (d === 2 ? '' : d);
  }
  throw new Error('Cannot write length ' + ticks);
}
function abcNote(step, alter, accStr) {
  const letter = letterOf(step);
  const oct = octaveOf(step);
  let s = oct >= 5 ? letter.toLowerCase() + "'".repeat(oct - 5) : letter + ','.repeat(4 - oct);
  return accStr + s;
}

/**
 * Write tokens as an ABC tune.
 * opts: { title, meter, key (parsed), clef, tempo, letters (bool), barsPerLine, startBar, endBar }
 * Returns { abc, noteMap } where noteMap[i] = index of the note token for the i-th written note.
 */
export function writeAbc(tokens, opts) {
  const unitTicks = TPQ / 2; // L:1/8
  const fifths = keyFifths(opts.key);
  const clef = opts.clef && opts.clef !== 'treble' ? ` clef=${opts.clef}` : '';
  const head = [`X:1`, `T:${opts.title || ''}`, `M:${opts.meter}`, `L:1/8`];
  const met = parseMeter(opts.meter);
  if (opts.tempo) head.push(met.d === 8 && met.n % 3 === 0 ? `Q:3/8=${opts.tempo}` : `Q:1/${met.d === 2 ? 2 : 4}=${opts.tempo}`);
  head.push(`K:${keyName(opts.key)}${clef}`);
  let lines = [];
  let music = '';
  let words = [];
  let barAcc = {};
  let barCount = 0;
  let lineBars = 0;
  let tieOpen = false;
  const flush = () => {
    if (!music.trim()) return;
    lines.push(music.trim());
    if (opts.letters && words.length) lines.push('w: ' + words.join(' '));
    music = ''; words = []; lineBars = 0;
  };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.t === 'nl') { if (!opts.barsPerLine) flush(); continue; }
    if (t.t === 'bar') {
      music += ' ' + (t.v === ':|:' ? ':|:' : t.v) + ' ';
      barAcc = {}; barCount++; lineBars++;
      if (opts.letters) words.push('|');
      if (opts.barsPerLine && lineBars >= opts.barsPerLine && !/^\[|^\|?[12]/.test(nextNonSpace(tokens, i))) flush();
      continue;
    }
    if (t.t === 'ending') { music += `[${t.n} `; continue; }
    if (t.t === 'tuplet') { music += `(${t.p}`; continue; }
    if (t.chord) music += `"${t.chord}"`;
    if (t.t === 'rest') { music += 'z' + lenStr(t.nominal, unitTicks) + ' '; continue; }
    const expected = t.step in barAcc ? barAcc[t.step] : keySigAlter(fifths, letterOf(t.step));
    let acc = '';
    if (t.alter !== expected) {
      acc = { 2: '^^', 1: '^', 0: '=', '-1': '_', '-2': '__' }[t.alter];
      barAcc[t.step] = t.alter;
    }
    music += abcNote(t.step, t.alter, acc) + lenStr(t.nominal, unitTicks) + (t.tie ? '-' : '') + ' ';
    if (opts.letters) words.push(tieOpen ? '*' : noteName(t.step, t.alter).replace('♯', '#').replace('♭', 'b'));
    tieOpen = t.tie;
  }
  flush();
  return head.join('\n') + '\n' + lines.join('\n') + '\n';
}
function nextNonSpace(tokens, i) {
  for (let j = i + 1; j < tokens.length; j++) {
    if (tokens[j].t === 'ending') return '[' + tokens[j].n;
    if (tokens[j].t !== 'nl') return '';
  }
  return '';
}

// ---------- analysis ----------
export function rangeOf(tokens) {
  const ns = notesOnly(tokens);
  let lo = Infinity, hi = -Infinity;
  for (const n of ns) { lo = Math.min(lo, n.midi); hi = Math.max(hi, n.midi); }
  return { lo, hi, span: hi - lo };
}
export function shiftOctave(tokens, k) {
  return k === 0 ? tokens : transposeTokens(tokens, [7 * k, 12 * k]);
}

export function biggestLeap(tokens) {
  let prev = null, best = { size: 0 }, barNo = 1;
  for (const t of tokens) {
    if (t.t === 'bar') barNo++;
    if (t.t !== 'note') continue;
    if (prev) {
      const size = Math.abs(t.midi - prev.midi);
      if (size > best.size) best = { size, from: prev, to: t, bar: barNo };
    }
    prev = t;
  }
  return best;
}

export function shortestNote(tokens) {
  return Math.min(...tokens.filter((t) => t.t === 'note').map((t) => t.ticks));
}

// accidentals outside the key signature in a written part
export function chromaticNotes(tokens, key) {
  const f = keyFifths(key);
  return notesOnly(tokens).filter((n) => n.alter !== keySigAlter(f, letterOf(n.step))).length;
}

export const INTERVAL_NAMES = ['unison', 'minor 2nd', 'major 2nd', 'minor 3rd', 'major 3rd', 'perfect 4th', 'tritone', 'perfect 5th', 'minor 6th', 'major 6th', 'minor 7th', 'major 7th', 'octave', 'minor 9th', 'major 9th', 'minor 10th', 'major 10th', 'perfect 11th', 'augmented 11th', 'perfect 12th'];
