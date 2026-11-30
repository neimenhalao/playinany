// Instrument definitions, key/octave choice and fingering lookup. Shared by browser and build.
import {
  parseKey, keyFifths, transposeKey, transposeTokens, keyShiftInterval, notesOnly, rangeOf, shiftOctave, midiName,
} from './music.js';

// iv: interval from concert (sounding) pitch to written pitch, [diatonic steps, semitones]
// ideal/allowed: written ranges as MIDI numbers. sf: General MIDI soundfont name (FluidR3_GM).
const WINDS = { 0: 0, '-1': 0, '-2': 0.3, 1: 0.3, '-3': 1, 2: 1, '-4': 2, 3: 2, '-5': 3, 4: 3, 5: 4, '-6': 4, 6: 5 };
const STRINGS = { 2: 0, 1: 0, 3: 0.3, 0: 0.3, 4: 1.5, '-1': 1.5, '-2': 2.5, 5: 3, '-3': 3 };
const RECORDER = { 0: 0, 1: 0.2, '-1': 0.5, 2: 1.5, '-2': 2, 3: 3, '-3': 3.5 };
const KEYS = { 0: 0, 1: 0.3, '-1': 0.3, 2: 1, '-2': 1, 3: 2, '-3': 2 };
const UKE = { 0: 0, 1: 0, '-1': 0.3, 2: 0.5, 3: 1.5, '-2': 1.5 };
const GUITAR = { 1: 0, 0: 0, 2: 0, 3: 0.5, 4: 1.5, '-1': 1.5, '-2': 3 };

export const INSTRUMENTS = [
  { id: 'flute', name: 'Flute', short: 'flute', pitch: 'C', family: 'woodwind', iv: [0, 0], clef: 'treble', ideal: [62, 88], allowed: [60, 93], sf: 'flute', keys: WINDS, fing: 'flute' },
  { id: 'recorder', name: 'Recorder', long: 'Soprano (descant) recorder', short: 'recorder', pitch: 'C', family: 'woodwind', iv: [-7, -12], clef: 'treble', ideal: [60, 76], allowed: [60, 86], sf: 'recorder', keys: RECORDER, fing: 'recorder', note: 'Written an octave lower than it sounds. Baroque (English) fingering.' },
  { id: 'clarinet', name: 'Clarinet', long: 'B♭ clarinet', short: 'clarinet', pitch: 'B♭', family: 'woodwind', iv: [1, 2], clef: 'treble', ideal: [55, 79], allowed: [52, 89], sf: 'clarinet', keys: WINDS, fing: 'clarinet' },
  { id: 'alto-sax', name: 'Alto Sax', long: 'E♭ alto saxophone', short: 'alto sax', pitch: 'E♭', family: 'woodwind', iv: [5, 9], clef: 'treble', ideal: [62, 81], allowed: [58, 89], sf: 'alto_sax', keys: WINDS, fing: 'saxophone' },
  { id: 'tenor-sax', name: 'Tenor Sax', long: 'B♭ tenor saxophone', short: 'tenor sax', pitch: 'B♭', family: 'woodwind', iv: [8, 14], clef: 'treble', ideal: [62, 81], allowed: [58, 89], sf: 'tenor_sax', keys: WINDS, fing: 'saxophone' },
  { id: 'trumpet', name: 'Trumpet', long: 'B♭ trumpet or cornet', short: 'trumpet', pitch: 'B♭', family: 'brass', iv: [1, 2], clef: 'treble', ideal: [60, 76], allowed: [54, 82], sf: 'trumpet', keys: WINDS, fing: 'trumpet' },
  { id: 'french-horn', name: 'French Horn', long: 'Horn in F', short: 'horn', pitch: 'F', family: 'brass', iv: [4, 7], clef: 'treble', ideal: [55, 74], allowed: [54, 79], sf: 'french_horn', keys: WINDS, fing: 'horn' },
  { id: 'trombone', name: 'Trombone', short: 'trombone', pitch: 'C', family: 'brass', iv: [0, 0], clef: 'bass', ideal: [46, 65], allowed: [40, 70], sf: 'trombone', keys: WINDS, fing: 'trombone' },
  { id: 'euphonium', name: 'Baritone / Euphonium', long: 'Baritone or euphonium (bass clef)', short: 'euphonium', pitch: 'C', family: 'brass', iv: [0, 0], clef: 'bass', ideal: [46, 65], allowed: [40, 70], sf: 'trombone', keys: WINDS, fing: 'euphonium' },
  { id: 'tuba', name: 'Tuba', long: 'BB♭ tuba (concert pitch)', short: 'tuba', pitch: 'C', family: 'brass', iv: [0, 0], clef: 'bass', ideal: [34, 53], allowed: [29, 58], sf: 'tuba', keys: WINDS, fing: 'tuba' },
  { id: 'violin', name: 'Violin', short: 'violin', pitch: 'C', family: 'strings', iv: [0, 0], clef: 'treble', ideal: [55, 83], allowed: [55, 88], sf: 'violin', keys: STRINGS, fing: 'violin' },
  { id: 'viola', name: 'Viola', short: 'viola', pitch: 'C', family: 'strings', iv: [0, 0], clef: 'alto', ideal: [48, 76], allowed: [48, 81], sf: 'viola', keys: STRINGS, fing: 'viola' },
  { id: 'cello', name: 'Cello', short: 'cello', pitch: 'C', family: 'strings', iv: [0, 0], clef: 'bass', ideal: [36, 62], allowed: [36, 69], sf: 'cello', keys: STRINGS, fing: 'cello' },
  { id: 'piano', name: 'Piano', long: 'Piano or keyboard (right hand)', short: 'piano', pitch: 'C', family: 'keys', iv: [0, 0], clef: 'treble', ideal: [60, 81], allowed: [53, 88], sf: 'acoustic_grand_piano', keys: KEYS, fing: 'keyboard' },
  { id: 'bells', name: 'Bells / Glockenspiel', long: 'Orchestra bells (glockenspiel)', short: 'bells', pitch: 'C', family: 'percussion', iv: [-14, -24], clef: 'treble', ideal: [55, 81], allowed: [55, 84], sf: 'glockenspiel', keys: KEYS, fing: 'keyboard', note: 'Written two octaves lower than it sounds.' },
  { id: 'ukulele', name: 'Ukulele', long: 'Ukulele (GCEA, high G)', short: 'ukulele', pitch: 'C', family: 'plucked', iv: [0, 0], clef: 'treble', ideal: [60, 74], allowed: [60, 81], sf: 'acoustic_guitar_nylon', keys: UKE, fing: 'ukulele' },
  { id: 'guitar', name: 'Guitar', long: 'Guitar (standard tuning)', short: 'guitar', pitch: 'C', family: 'plucked', iv: [7, 12], clef: 'treble', ideal: [52, 79], allowed: [52, 84], sf: 'acoustic_guitar_nylon', keys: GUITAR, fing: 'guitar', note: 'Written an octave higher than it sounds.' },
];
export const BY_ID = Object.fromEntries(INSTRUMENTS.map((i) => [i.id, i]));
export const BAND = ['flute', 'clarinet', 'alto-sax', 'trumpet', 'trombone', 'violin'];

const keyCost = (inst, fifths) => (fifths in inst.keys ? inst.keys[fifths] : 2 + Math.abs(fifths));

// Best written octave for an instrument. Returns {k, out, soft, tokens, range}
export function fitOctave(tokens, inst) {
  let best = null;
  const notes = notesOnly(tokens);
  const n = notes.length || 1;
  const [ilo, ihi] = inst.ideal;
  const [alo, ahi] = inst.allowed;
  for (let k = -4; k <= 4; k++) {
    let out = 0, soft = 0, sum = 0;
    for (const t of notes) {
      const m = t.midi + 12 * k;
      if (m < alo || m > ahi) out++;
      if (m < ilo || m > ihi) soft++;
      sum += m;
    }
    const centre = (ilo + ihi) / 2;
    const cost = out * 100 + (soft / n) * 20 + Math.abs(sum / n - centre) * 0.15;
    if (!best || cost < best.cost) best = { k, out, soft, cost };
  }
  const shifted = shiftOctave(tokens, best.k);
  return { ...best, tokens: shifted, range: rangeOf(shifted) };
}

// Written part for an instrument when the concert key is shifted by `shift` semitones.
export function partFor(song, inst, shift = 0) {
  const concertKey = parseKey(song.key);
  const kiv = keyShiftInterval(concertKey, shift);
  const ck = transposeKey(concertKey, kiv);
  const concertTokens = shift ? transposeTokens(song.tokens, kiv) : song.tokens;
  const wk = transposeKey(ck, inst.iv);
  let wtokens = transposeTokens(concertTokens, inst.iv);
  let wkey = wk;
  // respell enharmonically if the written key would be too sharp/flat
  const f = keyFifths(wk);
  if (Math.abs(f) > 6 || Math.abs(wk.alter) > 1) {
    const re = f > 0 ? [1, 0] : [-1, 0];
    wkey = transposeKey(wk, re);
    wtokens = transposeTokens(wtokens, re);
  }
  const fit = fitOctave(wtokens, inst);
  return {
    inst, shift, concertKey: ck, writtenKey: wkey, tokens: fit.tokens, octave: fit.k, out: fit.out, soft: fit.soft,
    range: fit.range, midiTranspose: -(inst.iv[1]) , cost: fit.cost,
  };
}

const SHIFTS = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, 6];
// Best concert-key shift for a solo player on this instrument.
export function bestShift(song, inst) {
  let best = null;
  for (const s of SHIFTS) {
    const p = partFor(song, inst, s);
    const cf = Math.abs(keyFifths(p.concertKey));
    if (cf > 6) continue;
    const cost = p.out * 100 + (p.soft / Math.max(1, notesOnly(p.tokens).length)) * 12 + keyCost(inst, keyFifths(p.writtenKey)) * 1.2 + Math.abs(s) * 0.12 + (s === 0 ? -0.3 : 0);
    if (!best || cost < best.cost - 1e-9) best = { s, cost };
  }
  return best.s;
}

// Best common concert key for a mixed group (teacher link default)
export function bestClassShift(song, ids = BAND) {
  let best = null;
  for (const s of SHIFTS) {
    let cost = Math.abs(s) * 0.1;
    for (const id of ids) {
      const inst = BY_ID[id];
      const p = partFor(song, inst, s);
      cost += p.out * 100 + (p.soft / Math.max(1, notesOnly(p.tokens).length)) * 10 + keyCost(inst, keyFifths(p.writtenKey));
    }
    if (!best || cost < best.cost) best = { s, cost };
  }
  return best.s;
}

// Shift (semitones from the song's own key) that gives a concert key with this tonic letter/alter
export function shiftForConcertTonic(song, tonic) {
  const k = parseKey(song.key);
  const NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const m = /^([A-G])([b#]?)$/.exec(tonic);
  if (!m) return 0;
  const target = NAT[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const from = NAT[k.letter] + k.alter;
  let s = (((target - from) % 12) + 12) % 12;
  if (s > 6) s -= 12;
  return s;
}

// ---------- fingering ----------
// Trumpet (B♭, 3 valves), written MIDI -> valves
const TRUMPET = {
  54: '123', 55: '13', 56: '23', 57: '12', 58: '1', 59: '2', 60: '0', 61: '123', 62: '13', 63: '23', 64: '12', 65: '1', 66: '2',
  67: '0', 68: '23', 69: '12', 70: '1', 71: '2', 72: '0', 73: '12', 74: '1', 75: '2', 76: '0', 77: '1', 78: '2', 79: '0',
  80: '23', 81: '12', 82: '1', 83: '2', 84: '0',
};
// Trombone slide positions, concert MIDI
const TROMBONE = {
  40: '7', 41: '6', 42: '5', 43: '4', 44: '3', 45: '2', 46: '1', 47: '7', 48: '6', 49: '5', 50: '4', 51: '3', 52: '2', 53: '1',
  54: '5', 55: '4', 56: '3', 57: '2', 58: '1', 59: '4', 60: '3', 61: '2', 62: '1', 63: '3', 64: '2', 65: '1', 66: '3', 67: '2',
  68: '3', 69: '2', 70: '1',
};
const STRING_TUNING = {
  violin: { strings: [55, 62, 69, 76], names: ['G', 'D', 'A', 'E'], fingers: ['open', '1 (low)', '1', '2 (low)', '2 (high)', '3', '4 (low)', '4'] },
  viola: { strings: [48, 55, 62, 69], names: ['C', 'G', 'D', 'A'], fingers: ['open', '1 (low)', '1', '2 (low)', '2 (high)', '3', '4 (low)', '4'] },
  cello: { strings: [36, 43, 50, 57], names: ['C', 'G', 'D', 'A'], fingers: ['open', '1 (back ext.)', '1', '2', '3', '4', '4 (fwd ext.)'] },
};

export function fingering(inst, writtenMidi, FING) {
  const f = inst.fing;
  if (f === 'trumpet') return TRUMPET[writtenMidi] ? { type: 'valves', valves: TRUMPET[writtenMidi] } : null;
  if (f === 'euphonium') return TRUMPET[writtenMidi + 14] ? { type: 'valves', valves: TRUMPET[writtenMidi + 14] } : null;
  if (f === 'tuba') return TRUMPET[writtenMidi + 26] ? { type: 'valves', valves: TRUMPET[writtenMidi + 26] } : null;
  if (f === 'trombone') return TROMBONE[writtenMidi] ? { type: 'slide', position: TROMBONE[writtenMidi] } : null;
  if (STRING_TUNING[f]) {
    const T = STRING_TUNING[f];
    for (let s = T.strings.length - 1; s >= 0; s--) {
      const off = writtenMidi - T.strings[s];
      if (off < 0) continue;
      if (off < T.fingers.length && (off <= 6 || s === T.strings.length - 1)) return { type: 'string', string: T.names[s], finger: T.fingers[off] };
      if (s === T.strings.length - 1) return { type: 'string', string: T.names[s], finger: 'shift up (above 1st position)' };
    }
    return null;
  }
  if (f === 'ukulele' || f === 'guitar') {
    const strings = f === 'ukulele' ? [[67, 'G'], [60, 'C'], [64, 'E'], [69, 'A']] : [[40, 'E (6th)'], [45, 'A'], [50, 'D'], [55, 'G'], [59, 'B'], [64, 'E (1st)']];
    const sounding = f === 'guitar' ? writtenMidi - 12 : writtenMidi;
    let best = null;
    for (const [open, name] of strings) {
      const fret = sounding - open;
      if (fret < 0 || fret > 12) continue;
      if (!best || fret < best.fret) best = { type: 'fret', string: name, fret };
    }
    return best;
  }
  if (f === 'keyboard') return { type: 'key', midi: writtenMidi };
  const data = FING && FING[f];
  if (!data) return null;
  const e = data.notes[midiName(writtenMidi)];
  if (!e) return null;
  if (f === 'horn') return { type: 'valves', valves: e.valves.F, double: e.valves.double, alt: e.alt, horn: true };
  return { type: 'holes', holes: data.holes, closed: e.closed, half: e.half || [], extra: e.extra || [], octave: !!e.octave, alt: e.alt || '', medium: e.confidence === 'medium' };
}
