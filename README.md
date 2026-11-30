# PlayInAny

Free public-domain sheet music for school and band instruments (English site). One canonical page per song with an instrument picker: written key, note names and fingering change per instrument. Playback with cursor, tempo and practice loop (abcjs + Web Audio, FluidR3 GM sounds, CC BY 3.0), print/PDF, and a teacher link (one URL, every student picks an instrument, same concert key – URL parameters only, no server).

## Structure
- `src/songs/*.js` – melodies in an ABC subset (concert pitch, our own chord symbols, no lyrics). Max 5 songs per file; register new files in `src/songs/index.js`.
- `src/lib/music.js` – ABC parser, spelled transposition, ABC writer with letter names, analysis.
- `src/lib/instruments.js` – 17 instruments (transposition, ranges, key preferences), key/octave choice, fingering lookup.
- `src/lib/fingerchart.js` – fingering diagrams (shared by browser and build).
- `src/data/fingering/*.json` – researched woodwind/horn charts with sources. Brass, strings, plucked and keyboard are computed.
- `src/data/indexed.js` – which song × instrument pages are indexable (phase 1, 84 pages).
- `src/data/pdlog.js` – held-out songs and review notes. `data/pd-facts.json` and `data/verification.json` come from `tools/verify-refs.mjs`.
- `site/js/app.js` – browser app. `tools/build.mjs` – static build. `tools/serve.mjs` – local server.

## Commands
- `npm test` – melody tests (bar lengths, range, chords, ties), transposition, ABC round-trip, fingering coverage. Run in GitHub Actions before every publish.
- `npm run build` → `%TEMP%/playinany-dist` (outside OneDrive); `npm run serve` → http://localhost:4350/playinany/
- `REFS_DIR=<folder> npm run verify` – compare melodies with reference editions (reference files are not committed).
- `node tools/indexnow.mjs diff|send [--all]` – IndexNow (PowerShell; only on the real domain).

## Settings (GitHub → Settings → Variables)
- `SITE_DOMAIN` – not set = https://neimenhalao.github.io/playinany/; later `playinany.com`
- `NOINDEX` – `1` until the domain is live
- `GOATCOUNTER` – not set until the account exists (e.g. `playinany`)
