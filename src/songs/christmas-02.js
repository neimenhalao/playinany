// Christmas melodies, part 2. Melody only (no lyrics). `from` = reference files consulted while writing.
export default [
  {
    slug: "hark-the-herald-angels-sing",
    title: "Hark! The Herald Angels Sing",
    cat: "christmas",
    key: "F",
    meter: "4/4",
    tempo: 100,
    from: ["hark-the-herald-angels-sing-wp.ly"],
    abc: `"F"C2 F2 F3 E | F2 A2 A2 G2 | c2 c2 c3 B | A2 G2 A4 |
"F"C2 F2 F3 E | F2 A2 A2 G2 | "C"c2 G2 G3 E | E2 D2 C4 |
"F"c2 c2 c2 F2 | "Bb"B2 A2 "C"A2 G2 | "F"c2 c2 c2 F2 | "Bb"B2 A2 "C"A2 G2 |
"Bb"d2 d2 d2 c2 | B2 A2 B4 | "C"G2 A B c3 F | F2 G2 "F"A4 |
"Bb"d3 d d2 c2 | B2 A2 B4 | "C"G2 A B c3 F | F2 "C7"G2 "F"F4 |]`,
    about: "The words are by Charles Wesley (1739), later altered by George Whitefield. The music comes from a cantata Felix Mendelssohn wrote in 1840, fitted to the words by William H. Cummings in 1855. Watch the long phrases: breathe where the comma falls in the words.",
  },
  {
    slug: "o-christmas-tree",
    title: "O Christmas Tree",
    aka: "O Tannenbaum",
    cat: "christmas",
    key: "G",
    meter: "3/4",
    tempo: 96,
    from: ["o-christmas-tree-jcabc.abc"],
    abc: `D2 | "G"G3/2 G/2 G3 A | B3/2 B/2 B3 B | "D7"A B c2 F2 | A2 "G"G2 D2 |
"G"G3/2 G/2 G3 A | B3/2 B/2 B3 B | "D7"A B c2 F2 | A2 "G"G2 z d |
"G"d B "C"e3 d | "D7"d c c3 c | c A "D"d3 c | "G"c B B2 D2 |
"G"G3/2 G/2 G3 A | B3/2 B/2 B3 B | "D7"A B c2 F2 | A2 "G"G2 |]`,
    about: "A German folk melody, best known with the words \"O Tannenbaum\" by Ernst Anschütz (1824). The same tune has been used for many other songs, including several American state songs. The dotted rhythm at the start (\"O Christ-mas tree\") is the main thing to practise.",
  },
  {
    slug: "away-in-a-manger",
    title: "Away in a Manger",
    cat: "christmas",
    key: "F",
    meter: "3/4",
    tempo: 92,
    from: ["away-in-a-manger-wp.ly"],
    abc: `c2 | "F"c3 B A2 | A3 G F2 | "C7"F2 E2 D2 | "F"C4 C2 | C3 D C2 | "C7"C2 G2 E2 | D2 C2 F2 | "F"A4 c2 |
"F"c3 B A2 | A3 G F2 | "Bb"F2 E2 D2 | "F"C4 C2 | "C7"B3 A G2 | "F"A2 G2 F2 | "C7"G2 D2 E2 | "F"F4 |]`,
    about: "This is the American tune \"Mueller\" by James R. Murray (1887), the one most often sung in the United States. In Britain the same words are usually sung to \"Cradle Song\" by William J. Kirkpatrick. The words first appeared anonymously in 1885.",
  },
  {
    slug: "god-rest-ye-merry-gentlemen",
    title: "God Rest Ye Merry, Gentlemen",
    cat: "christmas",
    key: "Em",
    meter: "4/4",
    tempo: 104,
    from: ["god-rest-ye-merry-gentlemen-jcabc.abc"],
    abc: `E2 | "Em"E2 B2 B2 A2 | G2 F2 E2 D2 | E2 F2 G2 A2 | "B7"B6 E2 |
"Em"E2 B2 B2 A2 | G2 F2 E2 D2 | E2 F2 G2 A2 | "B7"B6 B2 |
"Am"c2 A2 B2 c2 | "G"d2 e2 B2 A2 | "Em"G2 E2 F2 G2 | "D"A4 G2 A2 |
"G"B4 c2 B2 | "Am"B2 A2 "B7"G2 F2 | "Em"E4 G F E2 | "D"A4 G2 A2 |
"G"B2 c2 d2 e2 | "Am"B2 A2 "B7"G2 F2 | "Em"E6 |]`,
    about: "A traditional English carol in a minor key, printed in the 18th century and well known by the 1820s. The melody moves mostly by step, so the main challenge is a steady rhythm in the refrain.",
  },
  {
    slug: "the-first-noel",
    title: "The First Noel",
    cat: "christmas",
    key: "D",
    meter: "3/4",
    tempo: 100,
    from: [],
    abc: `F E | "D"D3 E F G | "D"A4 B c | "G"d2 c2 B2 | "D"A4 B c | "G"d2 c2 B2 | "D"A2 B2 c2 | "G"d2 A2 G2 | "D"F4 F E |
"D"D3 E F G | "D"A4 B c | "G"d2 c2 B2 | "D"A4 B c | "G"d2 c2 B2 | "D"A2 B2 c2 | "G"d2 A2 G2 | "D"F4 F E |
"D"D3 E F G | "D"A4 d c | "G"B4 B2 | "D"A6 | "G"d2 c2 B2 | "D"A2 B2 c2 | "G"d2 "A7"A2 G2 | "D"F4 |]`,
    about: "A traditional English carol, printed by Davies Gilbert (1823) and William Sandys (1833). Most of the tune is a slow climb up the scale and back down, repeated three times before the refrain.",
  },
];
