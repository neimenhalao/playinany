// Letter names on the beginner songs, checked against an answer key worked out independently of src/lib:
// scale degrees written by hand, our own table of major scales and the textbook transposition of each instrument.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SONGS } from '../src/songs/index.js';
import { parseAbc, writeAbc, letterLine } from '../src/lib/music.js';
import { BY_ID, INSTRUMENTS, partFor, bestShift, shiftForConcertTonic } from '../src/lib/instruments.js';

const DEGREES = {
  'hot-cross-buns': '3 2 1 | 3 2 1 | 1 1 1 1 2 2 2 2 | 3 2 1',
  'mary-had-a-little-lamb': '3 2 1 2 | 3 3 3 | 2 2 2 | 3 5 5 | 3 2 1 2 | 3 3 3 3 | 2 2 3 2 | 1',
  'twinkle-twinkle-little-star': '1 1 5 5 | 6 6 5 | 4 4 3 3 | 2 2 1 | 5 5 4 4 | 3 3 2 | 5 5 4 4 | 3 3 2 | 1 1 5 5 | 6 6 5 | 4 4 3 3 | 2 2 1',
};
const SCALE = {
  C: 'C D E F G A B', G: 'G A B C D E F♯', D: 'D E F♯ G A B C♯', A: 'A B C♯ D E F♯ G♯', E: 'E F♯ G♯ A B C♯ D♯', B: 'B C♯ D♯ E F♯ G♯ A♯', 'F♯': 'F♯ G♯ A♯ B C♯ D♯ E♯',
  F: 'F G A B♭ C D E', 'B♭': 'B♭ C D E♭ F G A', 'E♭': 'E♭ F G A♭ B♭ C D', 'A♭': 'A♭ B♭ C D♭ E♭ F G', 'D♭': 'D♭ E♭ F G♭ A♭ B♭ C', 'G♭': 'G♭ A♭ B♭ C♭ D♭ E♭ F',
};
const PC = { C: 0, 'D♭': 1, D: 2, 'E♭': 3, E: 4, F: 5, 'F♯': 6, 'G♭': 6, G: 7, 'A♭': 8, A: 9, 'B♭': 10, B: 11 };
// written pitch above sounding pitch, in semitones (octaves ignored); all other instruments read concert pitch
const UP = { clarinet: 2, trumpet: 2, 'tenor-sax': 2, 'alto-sax': 9, 'french-horn': 7 };

const load = (slug) => { const s = SONGS.find((x) => x.slug === slug); return { ...s, tokens: parseAbc(s.abc, { key: s.key }) }; };
const tonic = (k) => k.letter + (k.alter === 1 ? '♯' : k.alter === -1 ? '♭' : '');
const answer = (slug, key) => { const sc = SCALE[key].split(' '); return DEGREES[slug].replace(/\d/g, (d) => sc[d - 1]); };
// the letters printed under the staff (the "w:" lines of the ABC that is drawn on screen and in print)
const underNotes = (p, song, inst, barsPerLine) => writeAbc(p.tokens, { meter: song.meter, key: p.writtenKey, clef: inst.clef, letters: true, barsPerLine })
  .split('\n').filter((l) => l.startsWith('w: ')).map((l) => l.slice(3)).join(' ').replace(/\s*\|\s*$/, '').replace(/#/g, '♯').replace(/([A-G])b/g, '$1♭');

test('letters match the answer key: every beginner song, instrument and concert key', () => {
  for (const slug of Object.keys(DEGREES)) {
    const song = load(slug);
    for (const inst of INSTRUMENTS) {
      const shifts = [bestShift(song, inst), ...['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].map((k) => shiftForConcertTonic(song, k))];
      for (const sh of shifts) {
        const p = partFor(song, inst, sh);
        const at = `${slug}/${inst.id}/${tonic(p.concertKey)}`;
        const written = tonic(p.writtenKey);
        assert.equal(PC[written], (PC[tonic(p.concertKey)] + (UP[inst.id] || 0)) % 12, at + ' written key');
        assert.equal(letterLine(p.tokens), answer(slug, written), at);
        for (const n of [2, 4]) assert.equal(underNotes(p, song, inst, n), answer(slug, written), `${at} under the notes, ${n} bars per line`);
      }
    }
  }
});

test('known parts written out by hand', () => {
  const song = load('hot-cross-buns');
  const first = (id, concert) => letterLine(partFor(song, BY_ID[id], shiftForConcertTonic(song, concert)).tokens).split(' | ')[0];
  assert.equal(first('clarinet', 'Bb'), 'E D C');
  assert.equal(first('trumpet', 'C'), 'F♯ E D');
  assert.equal(first('alto-sax', 'Bb'), 'B A G');
  assert.equal(first('alto-sax', 'C'), 'C♯ B A');
  assert.equal(first('french-horn', 'Bb'), 'A G F');
  assert.equal(first('violin', 'D'), 'F♯ E D');
  assert.equal(first('flute', 'Eb'), 'G F E♭');
});

test('built beginner pages: letters are in the HTML and match the title and the answer key', () => {
  const out = mkdtempSync(path.join(os.tmpdir(), 'pia-letters-'));
  try {
    execFileSync(process.execPath, ['tools/build.mjs'], { env: { ...process.env, OUT_DIR: out }, stdio: 'pipe' });
    for (const slug of Object.keys(DEGREES)) for (const id of ['violin', 'clarinet', 'trumpet', 'alto-sax', 'flute', 'recorder']) {
      const html = readFileSync(path.join(out, 'songs', slug, id, 'index.html'), 'utf8');
      const song = load(slug);
      const key = tonic(partFor(song, BY_ID[id], bestShift(song, BY_ID[id])).writtenKey);
      assert.equal(/id="letters">([^<]*)</.exec(html)[1], answer(slug, key), `${slug}/${id}`);
      assert.match(html, /<title>[^<]*with Letters – Free PDF<\/title>/);
      assert.ok(html.includes(`with letters under every note (${answer(slug, key).split(' | ').slice(0, 2).join(' | ')} …)`), `${slug}/${id} description`);
    }
    // every module import carries the build version, so a new app.js never runs with an old cached module
    for (const f of ['app.js', 'lib/instruments.js', 'lib/fingerchart.js']) assert.doesNotMatch(readFileSync(path.join(out, 'js', f), 'utf8'), /from\s+'\.[^'?]+\.js'/, f);
    assert.match(readFileSync(path.join(out, 'js/app.js'), 'utf8'), /from '\.\/lib\/music\.js\?v=\w+'/);
    // the song page links to every instrument, and every link target exists
    for (const slug of Object.keys(DEGREES)) {
      const html = readFileSync(path.join(out, 'songs', slug, 'index.html'), 'utf8');
      for (const inst of INSTRUMENTS) {
        const m = new RegExp(`href="[^"]*(/songs/${slug}/(?:${inst.id}/|\\?i=${inst.id}))"`).exec(html);
        assert.ok(m, `${slug} links to ${inst.id}`);
        readFileSync(path.join(out, m[1].split('?')[0], 'index.html'));
      }
    }
  } finally { rmSync(out, { recursive: true, force: true }); }
});
