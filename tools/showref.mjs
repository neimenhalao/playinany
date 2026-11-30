// Print the melodies found in reference files for a song (for manual checking): node tools/showref.mjs <slug> [REFS_DIR]
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { lilyMelodies, abcMelody, midiMelodies } from './refparse.mjs';

const slug = process.argv[2];
const dir = process.argv[3] || process.env.REFS_DIR;
const N = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const fmt = (ns) => ns.map((n) => (n.rest ? 'z' : N[n.midi % 12] + (Math.floor(n.midi / 12) - 1)) + (n.ticks === 240 ? '' : ':' + n.ticks / 240)).join(' ');
for (const f of (await readdir(dir)).filter((f) => f.startsWith(slug + '-'))) {
  const txt = await readFile(path.join(dir, f), 'utf8').catch(() => '');
  if (f.endsWith('.ly')) {
    for (const blk of txt.split(/\n%%%%\n/)) {
      for (const m of lilyMelodies(blk)) console.log(`${f} [${m.name}] ${fmt(m.notes).slice(0, 1500)}\n`);
    }
  } else if (f.endsWith('.mid')) { for (const m of midiMelodies(await readFile(path.join(dir, f)))) console.log(`${f} [${m.name}] ${fmt(m.notes).slice(0, 2400)}
`); } else if (f.endsWith('.abc')) console.log(`${f}: ${fmt(abcMelody(txt)).slice(0, 1500)}\n`);
}
