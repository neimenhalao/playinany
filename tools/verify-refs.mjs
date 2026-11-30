// Compares every melody with the reference notations collected for it and writes
//   data/verification.json  – per song and reference: agreement %, coverage %, whether the check is independent
//   data/pd-facts.json      – copyright facts (names, years, sources) from the research files (facts only, no notation)
// The reference files themselves are NOT committed (mixed licences). Run locally:
//   REFS_DIR=<folder with refs> node tools/verify-refs.mjs
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { SONGS } from '../src/songs/index.js';
import { parseAbc, notesOnly } from '../src/lib/music.js';
import { lilyMelodies, abcMelody, midiMelodies, compareMelodies } from './refparse.mjs';

const dir = process.env.REFS_DIR;
if (!dir) { console.error('Set REFS_DIR'); process.exit(1); }
const files = await readdir(dir);
const verification = {};
const facts = {};
const KEEP = ['title', 'melody_name', 'composer', 'lyricist', 'first_published', 'melody_version_note', 'us_pd', 'eu_pd', 'fact_sources', 'pd_scan', 'notes'];

for (const s of SONGS) {
  const ours = notesOnly(parseAbc(s.abc, { key: s.key })).map((n) => ({ midi: n.midi }));
  let meta = null;
  try { meta = JSON.parse(await readFile(path.join(dir, s.slug + '.json'), 'utf8')); } catch { /* no facts file */ }
  if (meta) facts[s.slug] = Object.fromEntries(KEEP.filter((k) => k in meta).map((k) => [k, meta[k]]));
  const out = [];
  for (const f of files.filter((f) => f.startsWith(s.slug + '-') && !f.endsWith('.json'))) {
    const buf = await readFile(path.join(dir, f));
    let cands = [];
    try {
      if (f.endsWith('.ly')) for (const blk of buf.toString('utf8').split(/\n%%%%\n/)) cands.push(...lilyMelodies(blk));
      else if (f.endsWith('.abc')) cands.push({ name: 'abc', notes: abcMelody(buf.toString('utf8')) });
      else if (f.endsWith('.mid')) cands.push(...midiMelodies(buf));
    } catch (e) { /* unreadable reference */ }
    let best = null;
    for (const c of cands) {
      const r = compareMelodies(ours, c.notes);
      const score = r.agreement * Math.min(1, r.coverage + 0.2);
      if (!best || score > best.score) best = { ...r, score, voice: c.name };
    }
    const refMeta = meta?.refs?.find((r) => r.file === f) || {};
    out.push({
      file: f, url: refMeta.url || null, kind: refMeta.kind || path.extname(f).slice(1), what: refMeta.what || '', license: refMeta.license || '',
      independent: !(s.from || []).includes(f),
      agreement: best ? Math.round(best.agreement * 100) : null, coverage: best ? Math.round(best.coverage * 100) : null,
      diffAt: best ? best.diffs.slice(0, 12) : [],
    });
  }
  verification[s.slug] = out;
  const line = out.map((o) => `${o.file}${o.independent ? '' : '*'} ${o.agreement ?? '-'}%/${o.coverage ?? '-'}%`).join(' | ');
  console.log(`${s.slug.padEnd(34)} ${line || 'no reference'}`);
}
await mkdir('data', { recursive: true });
await writeFile('data/verification.json', JSON.stringify({ checked: new Date().toISOString().slice(0, 10), songs: verification }, null, 1));
await writeFile('data/pd-facts.json', JSON.stringify(facts, null, 1));
