// Tests for transposition, the ABC writer and fingering coverage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SONGS } from '../src/songs/index.js';
import { parseAbc, writeAbc, notesOnly, transposeTokens, parseKey, midiOf } from '../src/lib/music.js';
import { INSTRUMENTS, partFor, bestShift, fingering, shiftForConcertTonic } from '../src/lib/instruments.js';

const FING = Object.fromEntries(readdirSync('src/data/fingering').map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`src/data/fingering/${f}`, 'utf8'))]));

test('midi numbers', () => {
  assert.equal(midiOf(28, 0), 60); // C4
  assert.equal(parseAbc('A', { key: 'C' })[0].midi, 69);
  assert.equal(parseAbc('F', { key: 'G' })[0].midi, 66); // F sharp from key
  assert.equal(parseAbc('^F F =F', { key: 'C' })[2].midi, 65); // accidental carries, natural cancels
});

test('B-flat instruments are written a major second higher, E-flat alto a major sixth, F horn a fifth', () => {
  const song = { key: 'F', tokens: parseAbc('F G A B', { key: 'F' }) };
  const byId = Object.fromEntries(INSTRUMENTS.map((i) => [i.id, i]));
  const c = partFor(song, byId.flute, 0), t = partFor(song, byId.trumpet, 0), a = partFor(song, byId['alto-sax'], 0), h = partFor(song, byId['french-horn'], 0);
  const pc = (p) => notesOnly(p.tokens).map((n) => n.midi % 12);
  assert.deepEqual(pc(t), pc(c).map((x) => (x + 2) % 12));
  assert.deepEqual(pc(a), pc(c).map((x) => (x + 9) % 12));
  assert.deepEqual(pc(h), pc(c).map((x) => (x + 7) % 12));
  assert.equal(t.writtenKey.letter, 'G');
  assert.equal(a.writtenKey.letter, 'D');
  assert.equal(h.writtenKey.letter, 'C');
});

test('class mode: every instrument sounds in the same concert key', () => {
  for (const s of SONGS.slice(0, 8)) {
    const song = { ...s, tokens: parseAbc(s.abc, { key: s.key }) };
    const sh = shiftForConcertTonic(song, 'Bb');
    for (const inst of INSTRUMENTS) {
      const p = partFor(song, inst, sh);
      assert.equal(p.concertKey.letter + p.concertKey.alter, 'B-1', `${s.slug}/${inst.id}`);
      const sounding = notesOnly(p.tokens).map((n) => (n.midi + p.midiTranspose + 120) % 12);
      const concert = notesOnly(transposeTokens(song.tokens, [0, 0])).map((n) => n.midi % 12);
      const off = (sounding[0] - concert[0] + 12) % 12;
      assert.deepEqual(sounding, concert.map((x) => (x + off) % 12), `${s.slug}/${inst.id} melody shape`);
    }
  }
});

test('ABC writer round-trip keeps every pitch and length (all songs, all instruments)', () => {
  for (const s of SONGS) {
    const song = { ...s, tokens: parseAbc(s.abc, { key: s.key }) };
    for (const inst of INSTRUMENTS) {
      const p = partFor(song, inst, bestShift(song, inst));
      const abc = writeAbc(p.tokens, { meter: s.meter, key: p.writtenKey, clef: inst.clef, letters: true, barsPerLine: 4 });
      const body = abc.split('\n').filter((l) => l && !/^[A-Za-z]:/.test(l)).join('\n');
      const back = notesOnly(parseAbc(body, { key: p.writtenKey.letter + (p.writtenKey.alter === 1 ? '#' : p.writtenKey.alter === -1 ? 'b' : '') + (p.writtenKey.mode === 'min' ? 'm' : '') }));
      assert.deepEqual(back.map((n) => [n.midi, n.ticks]), notesOnly(p.tokens).map((n) => [n.midi, n.ticks]), `${s.slug}/${inst.id}`);
    }
  }
});

test('every note in every part has a fingering (within the allowed range)', () => {
  const missing = [];
  for (const s of SONGS) {
    const song = { ...s, tokens: parseAbc(s.abc, { key: s.key }) };
    for (const inst of INSTRUMENTS) {
      const p = partFor(song, inst, bestShift(song, inst));
      for (const n of notesOnly(p.tokens)) if (n.midi >= inst.allowed[0] && n.midi <= inst.allowed[1] && !fingering(inst, n.midi, FING)) missing.push(`${s.slug}/${inst.id}/${n.midi}`);
    }
  }
  assert.deepEqual([...new Set(missing)].slice(0, 20), []);
});

test('no broken character encoding (mojibake) in source files', () => {
  const files = ['tools/build.mjs', 'site/js/app.js', 'site/css/style.css', 'src/lib/music.js', 'src/lib/instruments.js', 'src/lib/fingerchart.js', 'src/data/pdlog.js', ...readdirSync('src/songs').map((f) => 'src/songs/' + f)];
  for (const f of files) assert.ok(!/â€|Ã[\u0080-¿]|﻿/.test(readFileSync(f, 'utf8')), f);
});
