// Which song × instrument combinations get their own indexable page (phase 1).
// Everything else is reachable on the canonical song page with ?i=<instrument> (canonical = song page).
// Chosen from the concept research (search patterns like "jingle bells trumpet sheet music free") and the
// school-band instruments where free alternatives are thinnest. Revise with Search Console data: add pages for
// combinations that get impressions, remove pages that get none after 4 months.
const CHRISTMAS_TOP = ['jingle-bells', 'silent-night', 'deck-the-halls', 'o-come-all-ye-faithful', 'joy-to-the-world', 'hark-the-herald-angels-sing', 'o-christmas-tree', 'we-three-kings', 'the-first-noel', 'away-in-a-manger'];
const BAND = ['trumpet', 'clarinet', 'alto-sax', 'flute', 'violin'];
const BEGINNER = ['ode-to-joy', 'twinkle-twinkle-little-star', 'hot-cross-buns', 'mary-had-a-little-lamb', 'amazing-grace'];
const BEGINNER_INST = ['recorder', 'flute', 'trumpet', 'clarinet', 'violin', 'alto-sax'];
export const INDEXED = [
  ...CHRISTMAS_TOP.flatMap((s) => BAND.map((i) => [s, i])),
  ...BEGINNER.flatMap((s) => BEGINNER_INST.map((i) => [s, i])),
  ['jingle-bells', 'piano'], ['silent-night', 'piano'], ['ode-to-joy', 'piano'], ['twinkle-twinkle-little-star', 'piano'],
];
