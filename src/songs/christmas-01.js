// Christmas melodies, part 1. Melody only (no lyrics). `from` = reference files consulted while writing.
export default [
  {
    slug: "jingle-bells",
    title: "Jingle Bells",
    cat: "christmas",
    key: "G",
    meter: "4/4",
    tempo: 120,
    from: ["jingle-bells-jcabc.abc"],
    abc: `"G"D2 B2 A2 G2 | D6 DD | D2 B2 A2 G2 | "C"E8 | "Am"E2 c2 B2 A2 | "D7"F6 d2 | e2 d2 c2 A2 | "G"B8 |
"G"D2 B2 A2 G2 | D6 DD | D2 B2 A2 G2 | "C"E6 E2 | "Am"E2 c2 B2 A2 | "G"d2 d2 d2 d2 | "D7"e2 d2 c2 A2 | "G"G4 z4 ||
"G"B2 B2 B4 | B2 B2 B4 | B2 d2 G3 A | B8 | "C"c2 c2 c3 c | "G"c2 B2 B2 BB | "A7"B2 A2 A2 B2 | "D7"A4 d4 |
"G"B2 B2 B4 | B2 B2 B4 | B2 d2 G3 A | B8 | "C"c2 c2 c3 c | "G"c2 B2 B2 BB | "D7"d2 d2 c2 A2 | "G"G8 |]`,
    about: "James Lord Pierpont published this song in Boston in 1857 as \"The One Horse Open Sleigh\". It was written for sleigh rides, not for Christmas, but it became the best-known winter song in English. The chorus uses only five notes, so it is often the first holiday tune beginners learn.",
  },
  {
    slug: "silent-night",
    title: "Silent Night",
    aka: "Stille Nacht",
    cat: "christmas",
    key: "C",
    meter: "6/8",
    tempo: 48,
    from: ["silent-night-wp.ly"],
    abc: `"C"G3/2 A/2 G E3 | G3/2 A/2 G E3 | "G7"d2 d B3 | "C"c2 c G3 |
"F"A2 A c3/2 B/2 A | "C"G3/2 A/2 G E3 | "F"A2 A c3/2 B/2 A | "C"G3/2 A/2 G E3 |
"G7"d2 d f3/2 d/2 B | "C"c3 e3 | c3/2 G/2 E "G7"G3/2 F/2 D | "C"C6 |]`,
    about: "Franz Xaver Gruber composed the tune in 1818 for words by Joseph Mohr, first sung in Oberndorf near Salzburg. The English words are by John Freeman Young (1859). The gentle 6/8 rhythm and small range make it a good first carol for most instruments.",
  },
  {
    slug: "deck-the-halls",
    title: "Deck the Halls",
    cat: "christmas",
    key: "F",
    meter: "4/4",
    tempo: 112,
    from: ["deck-the-halls-jcabc.abc"],
    abc: `"F"c3 B A2 G2 | F2 G2 A2 F2 | "C7"G A B G "F"A3 G | F2 "C7"E2 "F"F4 |
"F"c3 B A2 G2 | F2 G2 A2 F2 | "C7"G A B G "F"A3 G | F2 "C7"E2 "F"F4 |
"C7"G3 A B2 G2 | "F"A3 B c2 G2 | A =B c2 d e f2 | "C"e2 d2 c4 |
"F"c3 B A2 G2 | F2 G2 A2 F2 | "Bb"d d d d "F"c3 B | A2 "C7"G2 "F"F4 |]`,
    about: "The melody is the Welsh New Year tune \"Nos Galan\", printed in the 1790s. The English words were written by the Scottish musician Thomas Oliphant in 1862. The \"fa la la\" answers make it easy to split between two groups.",
  },
  {
    slug: "o-come-all-ye-faithful",
    title: "O Come, All Ye Faithful",
    aka: "Adeste Fideles",
    cat: "christmas",
    key: "G",
    meter: "4/4",
    tempo: 96,
    from: ["o-come-all-ye-faithful-wp.ly", "o-come-all-ye-faithful-mutopia.ly"],
    abc: `G2 | "G"G4 D2 G2 | "D"A4 D4 | "G"B2 A2 B2 c2 | "D"B4 A2 G2 | "G"G4 F2 E2 | "D"F2 G2 A2 B2 | "A7"F4 E3 D | "D"D6 d2 |
"G"d4 c2 B2 | "C"c4 "G"B4 | A2 B2 G2 A2 | "D"F3 E D2 B2 | "G"B2 A2 B2 c2 | B4 A2 B2 | B2 A2 B2 c2 | B4 A2 B2 |
"C"c2 B2 A2 G2 | "D"F4 G2 c2 | "G"B4 "D7"A3 G | "G"G6 |]`,
    about: "The Latin hymn \"Adeste Fideles\" is usually credited to John Francis Wade, who copied it around 1751. Frederick Oakeley made the English translation in 1841. The refrain climbs a little higher each time, so it is a good exercise in building up the sound.",
  },
  {
    slug: "joy-to-the-world",
    title: "Joy to the World",
    cat: "christmas",
    key: "D",
    meter: "2/4",
    tempo: 84,
    from: ["joy-to-the-world-wp.ly"],
    abc: `"D"d2 c3/2 B/2 | "G"A3 G | "A7"F2 E2 | "D"D3 A | "G"B3 B | "A7"c3 c | "D"d3 d | d c B A |
A3/2 G/2 F F | F F F F/G/ | A3 G/F/ | "A7"E E E E/F/ | G3 F/E/ | "D"F d2 B |
A3/2 G/2 F G | "A7"F2 E2 | "D"D4 |]`,
    about: "The words are by Isaac Watts (1719). The tune \"Antioch\" was arranged by Lowell Mason and published in 1839. The opening is a full D major scale going down, which makes it a handy scale exercise for any instrument.",
  },
];
