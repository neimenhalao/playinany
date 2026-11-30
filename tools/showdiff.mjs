// node tools/showdiff.mjs <slug> <reffile>  – prints our melody and the best-matching reference voice as note names (transposed to our key)
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { SONGS } from '../src/songs/index.js';
import { parseAbc, notesOnly } from '../src/lib/music.js';
import { lilyMelodies, abcMelody, midiMelodies, compareMelodies } from './refparse.mjs';
const [slug, file] = process.argv.slice(2);
const s = SONGS.find((x) => x.slug === slug);
const ours = notesOnly(parseAbc(s.abc, { key: s.key })).map((n) => ({ midi: n.midi, ticks: n.ticks }));
const buf = await readFile(path.join(process.env.REFS_DIR, file));
let cands = file.endsWith('.ly') ? buf.toString().split(/\n%%%%\n/).flatMap((b) => lilyMelodies(b)) : file.endsWith('.mid') ? midiMelodies(buf) : [{ name: 'abc', notes: abcMelody(buf.toString()) }];
let best = null;
for (const c of cands) { const r = compareMelodies(ours, c.notes); if (!best || r.agreement > best.r.agreement) best = { r, c }; }
const N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const refN = best.c.notes.filter((n) => !n.rest);
// transpose ref so its most common pitch class lines up: use first matching interval offset
const shift = (() => { const cnt = {}; for (let k = 0; k < 12; k++) cnt[k] = 0; const a = ours.map((n) => n.midi % 12); const b = refN.map((n) => n.midi % 12); for (let k = 0; k < 12; k++) { const set = new Set(b.map((x) => (x + k) % 12)); cnt[k] = a.filter((x) => set.has(x)).length; } return +Object.entries(cnt).sort((x, y) => y[1] - x[1])[0][0]; })();
const nm = (n, sh = 0) => N[(n.midi + sh) % 12] + (n.ticks / 240);
console.log('OURS:', ours.map((n) => nm(n)).join(' '));
console.log('REF :', refN.map((n) => nm(n, shift)).join(' '));
console.log('diff at our interval indexes', best.r.diffs.join(','));
