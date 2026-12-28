// Builds the static site.
// Env: SITE_DOMAIN (empty = neimenhalao.github.io/playinany), BASE_PATH, NOINDEX=1, GOATCOUNTER=<code>, OUT_DIR
// Output: dist/ in CI; locally %TEMP%/playinany-dist (outside OneDrive) unless OUT_DIR is set.
import { readFile, writeFile, mkdir, cp, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { SONGS } from '../src/songs/index.js';
import { INDEXED } from '../src/data/indexed.js';
import { HELD_OUT, REVIEW } from '../src/data/pdlog.js';
import { parseAbc, keyLabel, noteName, bars, rangeOf, biggestLeap, chromaticNotes, keyFifths, INTERVAL_NAMES, notesOnly, midiName, letterLine } from '../src/lib/music.js';
import { INSTRUMENTS, BY_ID, partFor, bestShift, fingering } from '../src/lib/instruments.js';
import { fingerChart, fingerCell } from '../src/lib/fingerchart.js';

const OUT = process.env.OUT_DIR || (process.env.CI ? 'dist' : path.join(os.tmpdir(), 'playinany-dist'));
const DOMAIN = process.env.SITE_DOMAIN || 'neimenhalao.github.io';
const BP = (process.env.BASE_PATH || (process.env.SITE_DOMAIN ? '' : '/playinany')).replace(/\/$/, '');
const NOINDEX = process.env.NOINDEX === '1';
const GOAT = process.env.GOATCOUNTER || '';
const BASE = `https://${DOMAIN}${BP}`;
const NAME = 'PlayInAny';
const YEAR = new Date().getFullYear();

const FING = {};
for (const f of await readdir('src/data/fingering')) FING[f.replace('.json', '')] = JSON.parse(await readFile(`src/data/fingering/${f}`, 'utf8'));
const FACTS = JSON.parse(await readFile('data/pd-facts.json', 'utf8').catch(() => '{}'));
const VERIF = JSON.parse(await readFile('data/verification.json', 'utf8').catch(() => '{"songs":{}}'));
for (const s of SONGS) s.tokens = parseAbc(s.abc, { key: s.key });
const BYSLUG = Object.fromEntries(SONGS.map((s) => [s.slug, s]));
const INDEXSET = new Set(INDEXED.map(([s, i]) => `${s}/${i}`));
const CATS = { christmas: 'Christmas & New Year', school: 'Beginner & school songs', classical: 'Classical themes', hymn: 'Hymns & spirituals', folk: 'Folk songs', anthem: 'Anthems' };

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp('site', OUT, { recursive: true });
await cp('src/lib', path.join(OUT, 'js/lib'), { recursive: true });
await cp('node_modules/abcjs/dist/abcjs-basic-min.js', path.join(OUT, 'js/abcjs-basic-min.js'));
await writeFile(path.join(OUT, 'js/fingering.js'), `export default ${JSON.stringify(Object.fromEntries(Object.entries(FING).map(([k, v]) => [k, { holes: v.holes, notes: v.notes }])))};\n`);
const V = Date.now().toString(36);
// Version the module imports too: otherwise a browser can combine a new app.js with a cached old lib/music.js and show no score.
for (const f of ['js/app.js', ...(await readdir(path.join(OUT, 'js/lib'))).map((n) => 'js/lib/' + n)]) {
  const p = path.join(OUT, f);
  await writeFile(p, (await readFile(p, 'utf8')).replace(/(from\s+'\.[^'?]+\.js)'/g, `$1?v=${V}'`));
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const urls = [];
async function write(rel, html, { index = true } = {}) {
  const f = path.join(OUT, rel);
  await mkdir(path.dirname(f), { recursive: true });
  if (BP) html = html.replace(/(href|src|action|value)="\/(?!\/)/g, `$1="${BP}/`);
  if (index && rel.endsWith('index.html')) urls.push('/' + rel.split(path.sep).join('/').replace(/index\.html$/, ''));
  await writeFile(f, html);
}
const crumbs = (list) => `<nav class="crumbs" aria-label="Breadcrumb">${list.map(([n, u], i) => (i < list.length - 1 ? `<a href="${u}">${esc(n)}</a> › ` : `<span aria-current="page">${esc(n)}</span>`)).join('')}</nav>`;
const crumbLd = (list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: BASE + u })) });
const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="8" fill="var(--accent)"/><path d="M13 23.5a3.5 3.5 0 1 1-2-3.2V8l11-2.5v13.2a3.5 3.5 0 1 1-2-3.2V9.6l-7 1.6z" fill="#fff"/></svg>`;

function layout({ title, description, canonical, body, ld = [], noindex = false, bodyAttr = '', scripts = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${BASE}${canonical}">
${noindex || NOINDEX ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${BASE}${canonical}">
<meta name="theme-color" content="#c2410c">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/style.css?v=${V}">
${ld.map(jsonld).join('\n')}
${GOAT ? `<script data-goatcounter="https://${GOAT}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : ''}
</head>
<body${bodyAttr}>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
<a class="logo" href="/" aria-label="${NAME} home">${LOGO}<span>Play<em>In</em>Any</span></a>
<nav class="main" aria-label="Main"><a href="/songs/">Songs</a><a href="/christmas/">Christmas</a><a href="/instruments/">Instruments</a><a href="/teacher/">Teachers</a><a href="/public-domain/">Public domain</a></nav>
</div></header>
<main id="main"><div class="wrap">
${body}
</div></main>
<footer><div class="wrap">
<p>${NAME} – free public-domain melodies for school and band instruments. No account, no paywall. Melodies, chord symbols and arrangements on this site are prepared by the ${NAME} team from public-domain sources; see the <a href="/public-domain/">public-domain log</a>.</p>
<p><a href="/about/">About</a> · <a href="/privacy/">Privacy</a> · <a href="/public-domain/">Public-domain log</a> · Sounds: FluidR3 GM (CC BY 3.0) · Notation: abcjs (MIT)</p>
</div></footer>
${scripts}
</body>
</html>
`;
}

// ---------- song helpers ----------
const instLink = (slug, id) => (INDEXSET.has(`${slug}/${id}`) ? `/songs/${slug}/${id}/` : `/songs/${slug}/?i=${id}`);
const people = (arr) => (arr || []).map((p) => `${esc(p.name)}${p.born || p.died ? ` (${p.born ?? '?'}–${p.died ?? '?'})` : ''}${p.role && !/^(composer|original words)$/.test(p.role) ? `, ${esc(p.role)}` : ''}`).join('; ');
const KIND = (f) => (/-wp\.ly$/.test(f) ? 'Wikipedia score (LilyPond)' : /-mutopia/.test(f) ? 'Mutopia Project edition' : /-jcabc/.test(f) ? 'ABC from John Chambers\' tune collection' : /-commons\.mid$/.test(f) ? 'Wikimedia Commons MIDI file' : /-hcoc\.mid$/.test(f) ? 'MIDI from hymnsandcarolsofchristmas.com' : f);
function checkSummary(slug) {
  const refs = (VERIF.songs || {})[slug] || [];
  const usable = refs.filter((r) => r.agreement !== null);
  const indep = usable.filter((r) => r.independent).sort((a, b) => b.agreement - a.agreement);
  const used = usable.filter((r) => !r.independent);
  const parts = [];
  if (indep.length) parts.push('Compared automatically (note by note, pitch only) with ' + indep.map((r) => `${r.url ? `<a href="${esc(r.url)}" rel="nofollow">${esc(KIND(r.file))}</a>` : esc(KIND(r.file))}: ${r.agreement}% of the melody agrees`).join('; ') + '.');
  if (used.length) parts.push('Written with the help of ' + used.map((r) => (r.url ? `<a href="${esc(r.url)}" rel="nofollow">${esc(KIND(r.file))}</a>` : esc(KIND(r.file)))).join(', ') + ' (so that comparison is not an independent check).');
  if (!usable.length) parts.push('No machine-readable reference was found. The melody was written by the team from memory and is checked only by our automatic tests (bar lengths and range).');
  if (REVIEW[slug]) parts.push(esc(REVIEW[slug]));
  parts.push('Not yet compared with a scan of a pre-1931 printed edition.');
  return parts.join(' ');
}
function difficulty(part) {
  const r = part.range, leap = biggestLeap(part.tokens).size || 0;
  const acc = chromaticNotes(part.tokens, part.writtenKey);
  const shortest = Math.min(...notesOnly(part.tokens).map((n) => n.ticks));
  const score = r.span / 12 + leap / 9 + acc / 6 + (shortest < 240 ? 0.8 : 0) + Math.abs(keyFifths(part.writtenKey)) / 4 + (part.soft ? 0.5 : 0);
  return score < 1.6 ? 'Easy' : score < 2.6 ? 'Moderate' : 'Harder';
}
function tips(song, inst, part) {
  const out = [];
  const r = part.range;
  const lo = notesOnly(part.tokens).find((n) => n.midi === r.lo), hi = notesOnly(part.tokens).find((n) => n.midi === r.hi);
  out.push(`The ${inst.short} part goes from ${noteName(lo.step, lo.alter, { octave: true })} up to ${noteName(hi.step, hi.alter, { octave: true })} (${INTERVAL_NAMES[r.span] || r.span + ' semitones'}).`);
  const lp = biggestLeap(part.tokens);
  if (lp.size >= 5) out.push(`Biggest jump: ${noteName(lp.from.step, lp.from.alter)} to ${noteName(lp.to.step, lp.to.alter)} (${INTERVAL_NAMES[lp.size]}) in bar ${lp.bar}. Loop that bar slowly first.`);
  const acc = chromaticNotes(part.tokens, part.writtenKey);
  if (acc) out.push(`${acc} note${acc > 1 ? 's are' : ' is'} not in the key signature – look for the sharps, flats or naturals in front of them.`);
  if (inst.id === 'clarinet') {
    const below = notesOnly(part.tokens).some((n) => n.midi <= 70), above = notesOnly(part.tokens).some((n) => n.midi >= 71);
    if (below && above) out.push('This part crosses the break (B♭ to B). Keep the right-hand fingers down where you can and practise the crossing on its own.');
  }
  if (inst.id === 'trombone') {
    const pos = new Set(notesOnly(part.tokens).map((n) => fingering(inst, n.midi)?.position).filter(Boolean));
    out.push(`Slide positions used: ${[...pos].sort().join(', ')}.`);
  }
  if (inst.family === 'strings') {
    const st = new Set(notesOnly(part.tokens).map((n) => fingering(inst, n.midi)?.string).filter(Boolean));
    out.push(`Strings used: ${[...st].join(', ')}.`);
  }
  if (part.soft) out.push(`${part.soft} note${part.soft > 1 ? 's sit' : ' sits'} near the edge of the usual beginner range for ${inst.short}.`);
  if (inst.pitch !== 'C' || inst.iv[1] % 12) out.push(`${inst.long || inst.name} is a transposing instrument: this part is written in ${keyLabel(part.writtenKey)} so it sounds in ${keyLabel(part.concertKey)} with piano, flute or violin.`);
  return out;
}

function interactive(song, inst, staticPart) {
  const letterPart = staticPart || partFor(song, inst, bestShift(song, inst));
  return `<div id="classBanner" class="banner" hidden>Your teacher shared this tune in concert <b id="classKey"></b>. Pick your instrument below – everyone plays together in the same key.</div>
<div class="controls noprint">
<label>Instrument <select id="inst" aria-label="Instrument"></select></label>
<label><input type="checkbox" id="names" checked> Note names</label>
<label>Tempo <input type="range" id="tempo" min="30" max="200" step="2" aria-label="Tempo"> <output id="tempoOut"></output></label>
<button class="btn primary" id="play" aria-pressed="false">▶ Play</button>
<label><input type="checkbox" id="loopOn"> Loop bars</label>
<label>from <select id="loopFrom" aria-label="Loop from bar"></select></label>
<label>to <select id="loopTo" aria-label="Loop to bar"></select></label>
<button class="btn" id="print">Print / PDF</button>
</div>
<p class="printonly"><b>${esc(song.title)}</b> – <span data-inst-name>${esc(inst.name)}</span> · ${BASE.replace('https://', '')}/songs/${song.slug}/</p>
<p id="keyinfo" class="keyinfo">${staticPart ? `Written key for ${esc(inst.short)}: <b>${keyLabel(staticPart.writtenKey)}</b>` : ''}</p>
<p id="inst-note" class="muted"></p>
<div id="score" class="score" aria-label="Sheet music"><noscript><p>Turn on JavaScript to see and play the sheet music. The note names are listed below.</p></noscript></div>
<p id="status" class="muted" role="status"></p>
<section id="letterBox"><h2 id="letters-title">${esc(song.title)} letter notes for ${esc(inst.short)}</h2>
<p class="letters" id="letters">${esc(letterLine(letterPart.tokens))}</p></section>
<p class="muted noprint">To keep a copy, press <b>Print / PDF</b> and choose “Save as PDF”. The letters under the notes are included.</p>
<h2 id="fing-title">${esc(inst.name)} fingering for the notes in this song</h2>
<div id="fing" class="fing">${staticPart ? fingerChart(inst, staticPart.tokens, FING, (t) => noteName(t.step, t.alter, { octave: true })) : ''}</div>`;
}
function teacherBox() {
  return `<section class="card noprint" id="teacher">
<h2 style="margin-top:0">Teacher link: one URL for a mixed class</h2>
<p>Choose a concert key and share the link. Every student opens it, picks their instrument and gets their own part – all in the same key, so the group can play together. Nothing is stored: the key and tempo are in the link.</p>
<label>Concert key <select id="tKey" aria-label="Concert key"></select></label>
<p><input type="text" id="tLink" readonly aria-label="Class link"> <button class="btn primary" id="tCopy">Copy link</button></p>
<details><summary>How each instrument reads this key</summary><ul id="tFit"></ul></details>
<h3>Print a class set</h3>
<p class="muted">One page per instrument, in the concert key above.</p>
<div id="tParts"></div>
<button class="btn" id="tPrint">Print parts</button>
</section>`;
}
function pdBox(song) {
  const f = FACTS[song.slug] || {};
  return `<h2>Where this melody comes from</h2>
<div class="tablewrap"><table>
<tr><th>Music</th><td>${people(f.composer) || 'Traditional'}</td></tr>
${f.lyricist?.length ? `<tr><th>Words (not shown)</th><td>${people(f.lyricist)}</td></tr>` : ''}
<tr><th>First published</th><td>${esc(f.first_published?.year ?? '')} ${f.first_published?.where ? '– ' + esc(f.first_published.where) : ''}</td></tr>
<tr><th>Public domain</th><td>USA: ${esc(f.us_pd || '')}<br>EU/EEA: ${esc(f.eu_pd || '')}</td></tr>
<tr><th>How we checked the notes</th><td>${checkSummary(song.slug)}</td></tr>
</table></div>
<p class="muted">Only the melody is given, with our own chord symbols. We never copy hymnal harmonisations or modern arrangements. Spotted a wrong note? See <a href="/about/">About</a>.</p>`;
}
const songData = (s) => `<script type="application/json" id="song-data">${JSON.stringify({ slug: s.slug, title: s.title, key: s.key, meter: s.meter, tempo: s.tempo, abc: s.abc }).replace(/</g, '\\u003c')}</script>`;
const appScripts = `<script src="/js/abcjs-basic-min.js?v=${V}" defer></script>\n<script type="module" src="/js/app.js?v=${V}"></script>`;
function compositionLd(s, url) {
  const f = FACTS[s.slug] || {};
  return { '@context': 'https://schema.org', '@type': 'MusicComposition', name: s.title, url: BASE + url, composer: (f.composer || []).filter((c) => !/^(traditional|anonymous|unknown)/i.test(c.name)).map((c) => ({ '@type': 'Person', name: c.name })), datePublished: f.first_published?.year ? String(f.first_published.year) : undefined, license: 'https://creativecommons.org/publicdomain/mark/1.0/', isAccessibleForFree: true };
}
function otherInstruments(song, current) {
  return `<h2>Play ${esc(song.title)} on another instrument</h2><ul class="grid">${INSTRUMENTS.filter((i) => i.id !== current).map((i) => `<li><a href="${instLink(song.slug, i.id)}">${esc(i.name)}<small>${i.pitch !== 'C' ? i.pitch + ' instrument' : i.clef === 'bass' ? 'bass clef' : i.clef === 'alto' ? 'alto clef' : 'concert pitch'}</small></a></li>`).join('')}</ul>`;
}

// ---------- song pages ----------
for (const s of SONGS) {
  const url = `/songs/${s.slug}/`;
  const cl = [['Home', '/'], ['Songs', '/songs/'], [s.title, url]];
  const body = `${crumbs(cl)}
<h1>${esc(s.title)}${s.aka ? ` <span class="muted" style="font-size:.6em">(${esc(s.aka)})</span>` : ''}</h1>
<p class="lead">Free sheet music for any instrument: pick yours and the notes, key, note names and fingering chart change to match. Play along, slow it down, loop the hard bars and print a PDF – no account.</p>
<p><span class="pill">${esc(CATS[s.cat] || s.cat)}</span><span class="pill">${esc(s.meter)}</span><span class="pill">Concert key ${keyLabel(parseKeyObj(s.key))}</span></p>
${interactive(s, BY_ID.flute, null)}
${teacherBox()}
<h2>About the tune</h2><p>${esc(s.about)}</p>
${pdBox(s)}
${otherInstruments(s, null)}
<div id="printParts"></div>
${songData(s)}`;
  await write(`songs/${s.slug}/index.html`, layout({ title: `${s.title} – Free Sheet Music for Any Instrument | ${NAME}`, description: `${s.title}: free sheet music for flute, clarinet, trumpet, sax, violin, recorder, piano and more. Note names, fingering chart, play-along and free PDF. One link for a mixed class.`, canonical: url, body, ld: [crumbLd(cl), compositionLd(s, url)], scripts: appScripts }));

  for (const inst of INSTRUMENTS) {
    if (!INDEXSET.has(`${s.slug}/${inst.id}`)) continue;
    const part = partFor(s, inst, bestShift(s, inst));
    const iurl = `/songs/${s.slug}/${inst.id}/`;
    const icl = [['Home', '/'], ['Songs', '/songs/'], [s.title, url], [inst.name, iurl]];
    const diff = difficulty(part);
    // Beginner songs: people search for "… sheet music with letters". The letters are under the notes on screen and in print.
    const beginner = s.cat === 'school';
    const title = beginner ? `${s.title} ${inst.name} Sheet Music with Letters – Free PDF` : `${s.title} ${inst.name} Sheet Music – Free, with Note Names | ${NAME}`;
    const description = beginner
      ? `${s.title} sheet music for ${inst.long || inst.short} with letters under every note (${letterLine(part.tokens).split(' | ').slice(0, 2).join(' | ')} …). ${keyLabel(part.writtenKey)}, ${inst.short} fingering chart, play-along and free PDF to print.`
      : `Free ${s.title} sheet music for ${inst.long || inst.name} in ${keyLabel(part.writtenKey)}: note names, ${inst.short} fingering chart, play-along with tempo and loop, and a free printable PDF.`;
    const ibody = `${crumbs(icl)}
<h1>${esc(s.title)} – ${esc(inst.name)} Sheet Music${beginner ? ' with Letters' : ''}</h1>
<p class="lead">Free ${esc(inst.long || inst.name)} part with ${beginner ? 'the letter name under every note' : 'note names'} and a fingering chart for every note in the tune. Written in ${keyLabel(part.writtenKey)}${inst.pitch !== 'C' || inst.iv[1] % 12 ? ` (concert ${keyLabel(part.concertKey)})` : ''}. Difficulty: ${diff}.</p>
${interactive(s, inst, part)}
<h2>Practice notes for ${esc(inst.short)}</h2><ul>${tips(s, inst, part).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
${teacherBox()}
<h2>About the tune</h2><p>${esc(s.about)}</p>
${pdBox(s)}
${otherInstruments(s, inst.id)}
<div id="printParts"></div>
${songData(s)}`;
    await write(`songs/${s.slug}/${inst.id}/index.html`, layout({ title, description, canonical: iurl, body: ibody, ld: [crumbLd(icl), compositionLd(s, iurl)], bodyAttr: ` data-inst="${inst.id}"`, scripts: appScripts }));
  }
}
function parseKeyObj(k) { const m = /^([A-G])([b#]?)(m?)/.exec(k); return { letter: m[1], alter: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, mode: m[3] ? 'min' : 'maj' }; }

// ---------- song lists ----------
const songItem = (s, inst) => `<li><a href="${inst ? instLink(s.slug, inst) : `/songs/${s.slug}/`}">${esc(s.title)}<small>${esc(CATS[s.cat] || '')}</small></a></li>`;
{
  const cl = [['Home', '/'], ['Songs', '/songs/']];
  const groups = Object.entries(CATS).map(([c, n]) => [n, SONGS.filter((s) => s.cat === c)]).filter(([, l]) => l.length);
  await write('songs/index.html', layout({ title: `All Songs – Free Public-Domain Sheet Music | ${NAME}`, description: `${SONGS.length} free public-domain melodies – Christmas carols, beginner tunes, hymns and classical themes – for every school and band instrument.`, canonical: '/songs/', ld: [crumbLd(cl)], body: `${crumbs(cl)}<h1>All songs</h1><p class="lead">${SONGS.length} public-domain melodies. Every song works for every instrument on the site.</p>${groups.map(([n, l]) => `<h2>${esc(n)}</h2><ul class="grid">${l.map((s) => songItem(s)).join('')}</ul>`).join('')}` }));
}
{
  const cl = [['Home', '/'], ['Christmas', '/christmas/']];
  const list = SONGS.filter((s) => s.cat === 'christmas');
  // Matrix: every Christmas song that has its own indexable instrument page, with direct links (helps crawling and ranking in December).
  const mCols = INSTRUMENTS.filter((i) => list.some((s) => INDEXSET.has(`${s.slug}/${i.id}`)));
  const mRows = list.filter((s) => mCols.some((i) => INDEXSET.has(`${s.slug}/${i.id}`)));
  const matrix = `<div class="tablewrap"><table><thead><tr><th>Carol</th>${mCols.map((i) => `<th>${esc(i.name)}</th>`).join('')}</tr></thead><tbody>${mRows.map((s) => `<tr><td><a href="/songs/${s.slug}/">${esc(s.title)}</a></td>${mCols.map((i) => `<td>${INDEXSET.has(`${s.slug}/${i.id}`) ? `<a href="/songs/${s.slug}/${i.id}/" title="${esc(s.title)} – ${esc(i.name)} sheet music">${esc(i.name)}</a>` : `<a href="/songs/${s.slug}/?i=${i.id}">${esc(i.name)}</a>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  // Per instrument: the easiest carols in that instrument's own written key.
  const LEVEL = { Easy: 0, Moderate: 1, Harder: 2 };
  const perInst = INSTRUMENTS.map((inst) => {
    const ranked = list.map((s) => { const p = partFor(s, inst, bestShift(s, inst)); return { s, p, lvl: difficulty(p) }; })
      .sort((a, b) => LEVEL[a.lvl] - LEVEL[b.lvl] || a.p.range.span - b.p.range.span).slice(0, 8);
    return `<h3>Easy Christmas songs for ${esc(inst.name)}</h3><ul class="grid">${ranked.map(({ s, p, lvl }) => `<li><a href="${instLink(s.slug, inst.id)}">${esc(s.title)}<small>${lvl} · written in ${keyLabel(p.writtenKey)}</small></a></li>`).join('')}<li><a href="/instruments/${inst.id}/"><b>All ${esc(inst.name)} songs →</b></a></li></ul>`;
  }).join('\n');
  const itemList = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Christmas sheet music for any instrument', itemListElement: list.map((s, k) => ({ '@type': 'ListItem', position: k + 1, url: `${BASE}/songs/${s.slug}/`, name: s.title })) };
  await write('christmas/index.html', layout({ title: `Free Christmas Sheet Music for Any Instrument | ${NAME}`, description: `${list.length} traditional Christmas carols in the public domain for trumpet, flute, clarinet, sax, violin, recorder and more – with note names, play-along and free PDF.`, canonical: '/christmas/', ld: [crumbLd(cl), itemList], body: `${crumbs(cl)}<h1>Christmas sheet music for any instrument</h1><p class="lead">${list.length} traditional carols and New Year songs. All of them are in the public domain in the US and Europe – no modern songs, no paid arrangements.</p><ul class="grid">${list.map((s) => songItem(s)).join('')}</ul>
<h2>Popular carols for band and orchestra instruments</h2><p>Each link opens a part written for that instrument – already transposed for B♭ and E♭ instruments – with note names, a fingering chart, play-along and a free PDF.</p>${matrix}
<h2>Easiest Christmas songs for your instrument</h2><p>Sorted from easiest, based on the range, the biggest jump, the key and the number of accidentals in each instrument's own part. Good picks for a first Christmas concert or for playing carols at home.</p>
${perInst}
<h2>Playing carols with a mixed group</h2><p>Flutes, clarinets, saxes and trumpets all read different keys. Open any carol, choose a concert key under <b>Teacher link</b> and send one link: every player picks their instrument and gets a part that sounds in the same key. You can also print a class set with one page per instrument. <a href="/teacher/">How the teacher link works</a>.</p>
<h2>By instrument</h2><ul class="grid">${INSTRUMENTS.map((i) => `<li><a href="/instruments/${i.id}/">${esc(i.name)}</a></li>`).join('')}</ul>` }));
}

// ---------- instrument hubs ----------
const hubLinks = [];
for (const inst of INSTRUMENTS) {
  const url = `/instruments/${inst.id}/`;
  const cl = [['Home', '/'], ['Instruments', '/instruments/'], [inst.name, url]];
  const rows = SONGS.map((s) => { const p = partFor(s, inst, bestShift(s, inst)); return `<tr><td><a href="${instLink(s.slug, inst.id)}">${esc(s.title)}</a></td><td>${keyLabel(p.writtenKey)}</td><td>${difficulty(p)}</td></tr>`; }).join('');
  const chartNotes = [];
  for (let m = inst.ideal[0]; m <= inst.ideal[1]; m++) chartNotes.push(m);
  const chart = chartNotes.map((m) => fingerCell(inst, m, midiName(m).replace('#', '♯'), FING)).join('');
  const transp = inst.pitch !== 'C' ? `<p>${esc(inst.long || inst.name)} is a <b>${inst.pitch} instrument</b>: its written notes sound ${['', '', 'a major second', '', '', '', '', 'a perfect fifth', '', 'a major sixth', '', '', '', '', 'a major ninth'][inst.iv[1]] || ''} lower. Every part on this site is already transposed, and the teacher link keeps the whole class in the same concert key.</p>` : inst.note ? `<p>${esc(inst.note)}</p>` : '';
  const src = FING[inst.fing]?.sources?.length ? `<p class="muted">Fingering chart checked against: ${FING[inst.fing].sources.slice(0, 4).map((u) => `<a href="${esc(u)}" rel="nofollow">${esc(new URL(u).hostname)}</a>`).join(', ')}.</p>` : '';
  await write(`instruments/${inst.id}/index.html`, layout({ title: `Free ${inst.name} Sheet Music – Christmas Carols & Easy Songs | ${NAME}`, description: `Free ${inst.long || inst.name} sheet music: ${SONGS.length} public-domain songs already in the right key, with note names, a ${inst.short} fingering chart and play-along.`, canonical: url, ld: [crumbLd(cl)], body: `${crumbs(cl)}<h1>Free ${esc(inst.name)} sheet music</h1><p class="lead">${SONGS.length} public-domain songs, written for ${esc(inst.long || inst.name)} with note names and fingering for every note.</p>${transp}
<div class="tablewrap"><table><thead><tr><th>Song</th><th>Written key</th><th>Level</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>${esc(inst.name)} fingering chart</h2><p class="muted">The usual beginner range. Tap any note in a song to see its fingering.</p><div class="fing" style="flex-wrap:wrap">${chart}</div>${src}` }));
  hubLinks.push(`<li><a href="${url}">${esc(inst.name)}<small>${inst.pitch !== 'C' ? inst.pitch + ' instrument' : 'concert pitch'}</small></a></li>`);
}
await write('instruments/index.html', layout({ title: `Instruments – Free Sheet Music for Band, Strings & More | ${NAME}`, description: 'Pick your instrument: flute, clarinet, sax, trumpet, horn, trombone, euphonium, tuba, violin, viola, cello, piano, bells, ukulele, guitar and recorder.', canonical: '/instruments/', ld: [crumbLd([['Home', '/'], ['Instruments', '/instruments/']])], body: `${crumbs([['Home', '/'], ['Instruments', '/instruments/']])}<h1>Instruments</h1><p class="lead">Every song can be played on all of these. Transposing instruments (B♭, E♭, F) get their own written key automatically.</p><ul class="grid">${hubLinks.join('')}</ul>` }));

// ---------- teacher page ----------
await write('teacher/index.html', layout({ title: `Teacher Link – One Sheet Music Link for a Mixed Class | ${NAME}`, description: 'Share one link and every student – flute, clarinet, sax, trumpet, trombone, strings – gets their own part in the same concert key. Free, no accounts, print a class set.', canonical: '/teacher/', ld: [crumbLd([['Home', '/'], ['Teachers', '/teacher/']])], body: `${crumbs([['Home', '/'], ['Teachers', '/teacher/']])}<h1>One link for the whole class</h1>
<p class="lead">Mixed groups are hard: B♭ clarinets, E♭ saxes, F horns and concert-pitch flutes all need different parts. With ${NAME} you share one link and each student picks their own instrument.</p>
<ol><li>Open any song and scroll to <b>Teacher link</b>.</li><li>Pick the concert key you want the group to play in (we suggest one that fits the usual band instruments).</li><li>Copy the link and send it to the class – or print a class set with one page per instrument.</li></ol>
<p>No accounts and nothing stored: the key and tempo live in the link itself. Students can slow the tempo down and loop the hard bars at home.</p>
<h2>Pick a song</h2><ul class="grid">${SONGS.map((s) => `<li><a href="/songs/${s.slug}/#teacher">${esc(s.title)}</a></li>`).join('')}</ul>` }));

// ---------- public-domain log ----------
{
  const rows = SONGS.map((s) => {
    const f = FACTS[s.slug] || {};
    const src = [f.pd_scan ? `<a href="${esc(f.pd_scan)}" rel="nofollow">edition page</a>` : '', ...(f.fact_sources || []).slice(0, 3).map((u, k) => `<a href="${esc(u)}" rel="nofollow">source ${k + 1}</a>`)].filter(Boolean).join(', ');
    return `<tr><td><a href="/songs/${s.slug}/">${esc(s.title)}</a></td><td>${people(f.composer) || 'Traditional'}</td><td>${people(f.lyricist) || '–'}</td><td>${esc(f.first_published?.year ?? '')}</td><td>${esc(f.us_pd || '')}</td><td>${esc(f.eu_pd || '')}</td><td>${src}</td><td>${checkSummary(s.slug)}</td></tr>`;
  }).join('');
  const held = HELD_OUT.map((h) => `<tr><td>${esc(h.title)}</td><td>${esc(h.status)}</td><td>${esc(h.reason)}</td></tr>`).join('');
  const cl = [['Home', '/'], ['Public-domain log', '/public-domain/']];
  await write('public-domain/index.html', layout({ title: `Public-Domain Log – How We Check Every Song | ${NAME}`, description: 'Composer, lyricist, first publication, US and EU copyright status, sources and melody checks for every song on PlayInAny.', canonical: '/public-domain/', ld: [crumbLd(cl)], body: `${crumbs(cl)}<h1>Public-domain log</h1>
<p class="lead">We only publish melodies that are in the public domain in <b>both</b> the United States (published before 1931) and the EU/EEA (every composer and lyricist died more than 70 years ago).</p>
<ul><li>Only the melody line, with our own chord symbols. No hymnal harmonisations, no modern arrangements.</li><li>No lyrics on the site for now (even public-domain ones).</li><li>No material from PDMX or other datasets with unclear licences.</li><li>The table says honestly how each melody was checked. "Compared automatically" means our notes were matched against a machine-readable edition; a percentage below 100 usually means the other edition writes out repeats differently or uses another verse – those cases are explained. No melody has yet been compared with a scan of a pre-1931 printed edition.</li></ul>
<p class="muted">Facts last checked: ${esc(VERIF.checked || '')}. Found a mistake? See <a href="/about/">About</a>.</p>
<div class="tablewrap"><table><thead><tr><th>Song</th><th>Music</th><th>Words (not shown)</th><th>First published</th><th>USA</th><th>EU/EEA</th><th>Sources</th><th>Melody check</th></tr></thead><tbody>${rows}</tbody></table></div>
<h2>Held out</h2><p>Songs people ask for that we have left out, and why.</p>
<div class="tablewrap"><table><thead><tr><th>Song</th><th>Status</th><th>Why</th></tr></thead><tbody>${held}</tbody></table></div>` }));
}

// ---------- home, about, privacy, 404 ----------
{
  const xmas = SONGS.filter((s) => s.cat === 'christmas').slice(0, 12);
  const beg = SONGS.filter((s) => s.cat !== 'christmas');
  await write('index.html', layout({ title: `${NAME} – Free Sheet Music for Any Instrument, One Link for the Whole Class`, description: 'Free public-domain sheet music for flute, clarinet, sax, trumpet, horn, trombone, strings, piano, recorder, ukulele and more. Note names, fingering charts, play-along, free PDF – and one teacher link for a mixed class.', canonical: '/', ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, url: BASE + '/' }], body: `<section class="hero"><h1>Free sheet music for any instrument.<br>One link for the whole class.</h1>
<p class="lead">Pick a song, pick your instrument – the notes, key, note names and fingering chart change to match. Play along at any tempo, loop the hard bars and print a free PDF. No account, no paywall.</p>
<form class="controls card" action="/songs/" onsubmit="event.preventDefault();location.href=this.s.value+'?i='+this.i.value;">
<label>Song <select name="s">${SONGS.map((s) => `<option value="/songs/${s.slug}/">${esc(s.title)}</option>`).join('')}</select></label>
<label>Instrument <select name="i">${INSTRUMENTS.map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select></label>
<button class="btn primary">Open sheet music</button></form></section>
<h2>Christmas carols</h2><ul class="grid">${xmas.map((s) => songItem(s)).join('')}<li><a href="/christmas/"><b>All Christmas songs →</b></a></li></ul>
<h2>First songs and classics</h2><ul class="grid">${beg.map((s) => songItem(s)).join('')}</ul>
<h2>For teachers and band directors</h2><p>Share one link: every student chooses their instrument and gets a part in the same concert key – B♭, E♭ and F instruments included. Or print a class set. <a href="/teacher/">How the teacher link works</a>.</p>
<h2>Instruments</h2><ul class="grid">${hubLinks.join('')}</ul>
<h2>Only public-domain melodies</h2><p>Every melody is public domain in both the US and Europe, and we log how each one was checked. <a href="/public-domain/">See the public-domain log</a>.</p>` }));
}
await write('about/index.html', layout({ title: `About ${NAME}`, description: `${NAME} is a free library of public-domain melodies for school and band instruments.`, canonical: '/about/', body: `<h1>About ${NAME}</h1>
<p>${NAME} is a free library of public-domain melodies for the instruments people actually learn at school and in bands. Each song has one page; you choose your instrument and get the right key, note names and fingering. Everything runs in your browser.</p>
<h2>How the music is made</h2><p>The melodies are entered by our team in ABC notation, checked by automatic tests (every bar has the right length, the range suits beginners) and, where we could find one, compared note by note with an independent edition. The <a href="/public-domain/">public-domain log</a> says exactly what was checked for each song.</p>
<h2>Credits</h2><ul><li>Notation and playback: <a href="https://www.abcjs.net/" rel="nofollow">abcjs</a> (MIT licence).</li><li>Instrument sounds: FluidR3 GM soundfont (Creative Commons Attribution 3.0), served from the midi-js-soundfonts project on GitHub Pages.</li><li>Fingering charts: compiled by the team and checked against public charts listed on each instrument page.</li></ul>
<h2>Corrections</h2><p>We take wrong notes and copyright questions seriously. A contact address will be added here at launch; until then, corrections are logged in the project repository.</p>` }));
await write('privacy/index.html', layout({ title: `Privacy – ${NAME}`, description: `${NAME} has no accounts, no ads yet and no tracking cookies.`, canonical: '/privacy/', body: `<h1>Privacy</h1><p>${NAME} has no accounts and sets no cookies.</p><ul><li>Your chosen instrument is remembered in your own browser (local storage) so the site opens on it next time. It never leaves your device.</li><li>Teacher links contain only the song, the concert key and the tempo – never names or student data.</li><li>When you press Play, your browser downloads instrument sounds from paulrosen.github.io (GitHub Pages). GitHub can see your IP address, as with any web request.</li>${GOAT ? '<li>We count page views with GoatCounter, which uses no cookies and stores no personal data.</li>' : ''}</ul>` }));
await write('404.html', layout({ title: `Page not found – ${NAME}`, description: 'Page not found.', canonical: '/404.html', noindex: true, body: '<h1>Page not found</h1><p><a href="/songs/">See all songs</a>.</p>' }), { index: false });

// ---------- sitemap, robots, IndexNow ----------
const sm = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${BASE}${u}</loc></url>`).join('\n')}\n</urlset>\n`;
await writeFile(path.join(OUT, 'sitemap.xml'), sm);
await writeFile(path.join(OUT, 'robots.txt'), NOINDEX ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
await writeFile(path.join(OUT, 'indexnow.json'), JSON.stringify(urls.map((u) => BASE + u)));
await writeFile(path.join(OUT, '.nojekyll'), '');
console.log(`Built ${urls.length} indexable pages (${SONGS.length} songs, ${INDEXED.length} instrument pages) into ${OUT}`);
