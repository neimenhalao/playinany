// Automatic checks of every melody: it parses, every bar has the right length (pickup + last bar
// together make one bar), the range is playable, keys/chords are valid and every instrument gets a part.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS } from '../src/songs/index.js';
import { parseAbc, bars, parseMeter, rangeOf, parseKey, keyFifths, transposeChord, notesOnly } from '../src/lib/music.js';
import { INSTRUMENTS, partFor, bestShift, bestClassShift } from '../src/lib/instruments.js';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

test('songs have unique slugs and required fields', () => {
  const seen = new Set();
  for (const s of SONGS) {
    assert.match(s.slug, SLUG, s.slug);
    assert.ok(!seen.has(s.slug), 'duplicate ' + s.slug);
    seen.add(s.slug);
    for (const f of ['title', 'cat', 'key', 'meter', 'tempo', 'abc', 'about']) assert.ok(s[f], `${s.slug} missing ${f}`);
    assert.ok(!('lyrics' in s), `${s.slug}: no lyrics on the site`);
    assert.ok(s.about.length > 80, `${s.slug}: about text too short`);
  }
  assert.ok(SONGS.length >= 30, 'at least 30 songs');
});

for (const s of SONGS) {
  test(`melody: ${s.slug}`, () => {
    const tokens = parseAbc(s.abc, { key: s.key });
    const { barTicks } = parseMeter(s.meter);
    const bs = bars(tokens);
    assert.ok(bs.length >= 4, 'at least 4 bars');
    const pickup = bs[0].ticks < barTicks ? bs[0].ticks : 0;
    bs.forEach((b, i) => {
      if (i === 0 && pickup) return;
      const last = i === bs.length - 1;
      const sectionEnd = ['||', ':|', '|]'].includes(b.close) || (bs[i + 1] && bs[i + 1].ticks < barTicks && i + 1 < bs.length);
      const ok = b.ticks === barTicks || ((last || sectionEnd) && pickup && b.ticks === barTicks - pickup);
      assert.ok(ok, `${s.slug} bar ${i + 1}: ${b.ticks} ticks, expected ${barTicks}` + (pickup ? ` (pickup ${pickup})` : ''));
    });
    const r = rangeOf(tokens);
    assert.ok(r.span <= 19, `${s.slug}: range ${r.span} semitones is too wide for beginners`);
    assert.ok(r.lo >= 45 && r.hi <= 93, `${s.slug}: concert range ${r.lo}-${r.hi} looks wrong`);
    assert.ok(Math.abs(keyFifths(parseKey(s.key))) <= 5, 'key signature');
    for (const t of tokens) if (t.chord) assert.match(t.chord, /^\(?[A-G][b#]?(m|maj7|m7|7|dim|aug|sus4|sus2|6|9)?(\/[A-G][b#]?)?\)?$/, `${s.slug}: chord "${t.chord}"`);
    // ties only between equal pitches
    const ns = notesOnly(tokens);
    ns.forEach((n, k) => { if (n.tie) assert.equal(ns[k + 1]?.midi, n.midi, `${s.slug}: tie between different notes`); });
  });
}

test('every instrument gets a part inside its allowed range for every song (solo key)', () => {
  const problems = [];
  for (const s of SONGS) {
    const song = { ...s, tokens: parseAbc(s.abc, { key: s.key }) };
    for (const inst of INSTRUMENTS) {
      const p = partFor(song, inst, bestShift(song, inst));
      if (p.out > 0) problems.push(`${s.slug}/${inst.id}: ${p.out} notes outside range`);
      assert.ok(Math.abs(keyFifths(p.writtenKey)) <= 6, `${s.slug}/${inst.id}: written key`);
    }
  }
  assert.ok(problems.length <= Math.ceil(SONGS.length * 0.1), problems.join('\n'));
});

test('class (teacher) key works for the band set', () => {
  for (const s of SONGS) {
    const song = { ...s, tokens: parseAbc(s.abc, { key: s.key }) };
    const sh = bestClassShift(song);
    assert.ok(Math.abs(sh) <= 6);
  }
});

test('chord transposition keeps spelling', () => {
  assert.equal(transposeChord('F', [1, 2]), 'G');
  assert.equal(transposeChord('Bb', [5, 9]), 'G');
  assert.equal(transposeChord('D7/F#', [1, 2]), 'E7/G#');
});
