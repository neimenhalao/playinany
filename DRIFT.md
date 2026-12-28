# Driftshåndbok – PlayInAny

Brukes av COO-ens daglige økt og av team som jobber med PlayInAny. Hold dokumentet oppdatert – det er hukommelsen mellom øktene.

## Mål og roller
- **Mål:** over 100 000 sidevisninger per måned organisk (søk på «sang + instrument + sheet music», lærerdeling, gjenbesøk ved øving) uten annonsebudsjett. Inntekt etter planen i `KOMMERSIALISERING.md`.
- **Målgruppe:** lærere og korpsledere med blandet besetning, voksne nybegynnere, elever (siden er laget for voksne og lærere, ikke rettet mot barn – se COPPA-notat i KOMMERSIALISERING.md).
- **Eier** betaler domenet og gjør bare innlogging, betaling og DNS. **All vekst er COO-ens og teamets ansvar.** Be aldri eieren poste, dele, sende e-post eller verve brukere.
- Meldinger eller innlegg i prosjektets navn til andre krever eierens godkjenning (samlet).
- Utelukket innhold (COO.md): helse, finans, gambling, voksent innhold, politikk, etterligning av ekte organisasjoner. Eierens navn skal ikke stå synlig.

## Systemet
- **Kode:** `Claude code\playinany`, repo `neimenhalao/playinany` (offentlig), gren `main`. Git-identitet i repoet: `neimenhalao` / `22003973+neimenhalao@users.noreply.github.com` (lokal config – ikke eierens navn).
- **Nettsted nå:** https://neimenhalao.github.io/playinany/ (NOINDEX, robots.txt blokkerer alt). Eget domene: `playinany.com` når det er kjøpt.
- **Hosting:** GitHub Pages via Actions (`.github/workflows/deploy.yml`). Ved hver push til `main`: testene kjøres først – feiler en test, publiseres ingenting. IndexNow-jobben kjører bare når `SITE_DOMAIN` er satt og `NOINDEX` ikke er `1`.
- **Repo-variabler:** `NOINDEX=1` (satt). `SITE_DOMAIN` ikke satt. `GOATCOUNTER` ikke satt (COO lager kontoen; sett `playinany` og kjør workflowen på nytt).
- **Lyd:** FluidR3 GM (CC BY 3.0) lastes fra `paulrosen.github.io/midi-js-soundfonts/FluidR3_GM/` når brukeren trykker Play. Ingen kostnad. Se backlogg punkt om selvhosting.
- **Lokal forhåndsvisning:** `npm run build` og `npm run serve` → http://localhost:4350/playinany/ (preview-navn «playinany» i `Claude code/.claude/launch.json`). Bygget skrives til `%TEMP%\playinany-dist` (utenfor OneDrive).
- **IndexNow-nøkkel:** `site/20bb52e01e56665b0fb9875ad61c2546.txt`. Sendte URL-er føres i `data/indexnow-sent.json`.

### Sider (2026-11-30)
- 31 låtsider (kanoniske, alle instrumenter via velgeren og `?i=`), 84 indekserbare låt × instrument-sider (`src/data/indexed.js`), 17 instrumentnav med full grepstabell, `/songs/`, `/christmas/`, `/instruments/`, `/teacher/`, `/public-domain/`, `/about/`, `/privacy/`, forside. Til sammen 140 sider i sitemap.
- Instrumenter (17): fløyte, blokkfløyte (barokk), klarinett (B), altsaks (Es), tenorsaks (B), trompet (B), valthorn (F), trombone, baryton/eufonium, tuba, fiolin, bratsj, cello, piano, klokkespill, ukulele, gitar.
- URL-parametre: `i` (instrument), `k` (konsertstemt grunntone for lærerlenke, f.eks. `Bb`), `t` (tempo), `names=0` (skjul notenavn).

### Kvalitetsregler (må holdes)
1. **Opphavsrett:** bare melodier i det fri i både USA (utgitt før 1931) og EU/EØS (alle komponister og tekstforfattere døde for over 70 år siden). Bare melodilinje + egne akkorder. Ingen salmebokharmoniseringer, ingen moderne arrangementer, ikke PDMX.
2. **Ingen sangtekster** på nettstedet (beslutning fra COO 2026-11-30). Teksttillegg kan vurderes senere av COO.
3. **Nye låter:** maks 5 per fil i `src/songs/`. Fyll `from` med referansefiler du så på mens du skrev. Kjør `npm test` og `npm run verify` (med REFS_DIR). Låter under 95 % mot en uavhengig referanse skal forklares i `REVIEW` i `src/data/pdlog.js` eller rettes.
4. **PD-loggen skal være ærlig:** skriv aldri at en melodi er kontrollert mot en skanning hvis det ikke er gjort. Per i dag er **ingen** melodi kontrollert mot en skanning av en trykt utgave fra før 1931.
5. **Masseprodusert innhold:** nye indekserbare instrumentsider bare der Search Console viser visninger eller søkevolum er målt. Hver slik side har egne beregnede tips, notenavn og grepstabell.
6. Endring i layout → sjekk mobil (375 px), mørk modus og utskrift (Print parts) i Browser-panelet.

### Hvordan melodiene er kontrollert (status 2026-11-30)
- Automatiske tester: hver takt har riktig lengde (opptakt + siste takt = én takt), toneomfang ≤ 19 halvtoner, gyldige akkorder, bindebuer bare mellom like toner, ABC-runde-tur for alle 31 × 17 stemmer, grep finnes for hver tone.
- Automatisk sammenligning (tonehøyde, intervaller) mot maskinlesbare utgaver: Wikipedia-partitur (LilyPond), Mutopia-utgaver, John Chambers' ABC-samling, Wikimedia Commons-MIDI. Resultat per låt i `data/verification.json` og på `/public-domain/`. 30 av 31 låter har minst én referanse; «Mary Had a Little Lamb» har ingen (bare tester).
- Referansefilene (blandede lisenser) ligger ikke i repoet. De ligger i scratchpad-mappen til byggeøkten og må hentes på nytt ved behov (se `tools/refparse.mjs` for formatene).
- Grepstabeller for fløyte, blokkfløyte, klarinett, saksofon og horn er kontrollert mot minst to offentlige tabeller (kilder i JSON-filene); 8 toner er merket «medium». Én feil i kildedata (side-B på saks) ble rettet av teamet.

## Lansering på playinany.com
Eieren gjør punkt 1–3, Claude gjør resten.
1. **Kjøp domenet** `playinany.com` (Domeneshop, ca. 150–200 kr første år; sjekk fornyelsespris).
2. **DNS hos Domeneshop:** A-oppføringer `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (valgfritt AAAA `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`) og `www` CNAME `neimenhalao.github.io.`
3. **Google Search Console:** domeneegenskap `playinany.com` med TXT-oppføringen Google viser. **GoatCounter:** COO oppretter `playinany.goatcounter.com`.
4. Claude (PowerShell): `gh api -X PUT repos/neimenhalao/playinany/pages -f cname=playinany.com`, vent til sertifikatet er utstedt, så `gh api -X PUT repos/neimenhalao/playinany/pages -F https_enforced=true`.
5. Claude: `gh variable set SITE_DOMAIN --body playinany.com -R neimenhalao/playinany`, `gh variable set GOATCOUNTER --body playinany -R neimenhalao/playinany`, `gh variable delete NOINDEX -R neimenhalao/playinany`, og `gh workflow run deploy.yml -R neimenhalao/playinany`.
6. Claude: sjekk at https://playinany.com/ svarer, at `robots.txt` tillater alt og peker til sitemap, at kanoniske URL-er er `https://playinany.com/...`, og at IndexNow-jobben svarer 200/202. Kjør lokalt `node tools/indexnow.mjs send --all` (PowerShell, med `SITE_DOMAIN=playinany.com`) og commit `data/indexnow-sent.json`.
7. Send inn `https://playinany.com/sitemap.xml` i Search Console og be om indeksering av forsiden, `/christmas/`, `/teacher/` og de 10 viktigste instrumentsidene.
8. Legg inn kontaktadresse på `/about/` (samles i én forespørsel til eieren) og oppdater «Status» her og `PORTEFOLJE.md`.

## Daglig økt
Maks 1–2 vekstpunkter per dag; test før publisering.
1. **Les** dette dokumentet (Status og Backlogg) og siste fil i `rapporter/` hvis den finnes.
2. **Helse:** `gh run list -R neimenhalao/playinany --limit 3` (grønn), nettstedet svarer (PowerShell `Invoke-WebRequest`), `npm test` hvis koden er endret.
3. **Tall** (når GoatCounter og Search Console er koblet): sidevisninger (i går, 7 dager, måneden), hendelser `event-play/…`, `event-print/…`, `event-print-class/…`, `event-teacher-link/…`, `event-instrument-<id>/…`; Search Console: klikk, visninger, posisjon, hvilke låt × instrument-søk som gir visninger (grunnlag for nye indekserbare sider). Bare les.
4. **Sesong:** se sesongkalenderen. Topp mindre enn 8 uker fram → prioriter den.
5. **Vekst:** øverste uferdige punkt i backloggen. `npm test`, sjekk i Browser-panelet, commit med «Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>», push.
6. **Logg:** `rapporter/ÅÅÅÅ-MM-DD.md`, oppdater Status og Backlogg, commit og push.
7. **Til COO-rapporten (kl. 16):** én til tre linjer.

## Stoppregel
- **Under 3 000 besøk/mnd etter 4 måneder live → ikke utvid** (ingen nye låter eller indekserbare sider) før strukturen er vurdert på nytt (titler, kanonisk oppsett, hvilke instrumentsider som indekseres, om lærerlenken brukes).
- Porteføljens nedleggingskriterier i `COO.md` gjelder i tillegg.

## Sesongkalender (publiser 6–8 uker før toppen)
| Topp | Når | Innhold som bør være klart | Frist |
|---|---|---|---|
| Jul 2026 | desember | For sent for nytt domene; julelåtene ligger klare | – |
| Skolestart/vår | januar | flere nybegynnerlåter, lærersiden | 2026-12-15 |
| Konsertsesong vår | april–mai | klassiske temaer, nasjonalsanger, «graduation» (Pomp and Circumstance, Elgar d. 1934) | 2027-03-01 |
| Skolestart USA | august–september | nybegynnerpakke per instrument, lærerlenke-landingsside | 2027-07-01 |
| Jul 2027 | oktober–desember | 50+ julelåter, flere instrumentsider der Search Console viser etterspørsel | 2027-10-01 |

## Kamp om synlighet
Neste mottrekk (øverst = først):
- [x] **Nybegynnerlåter med bokstavnavn** (gjort 2026-12-28, `1113145` + `625fa56`). **Måles 2027-01-25.**
  - **Før:** bokstavene sto alt under notene, men bare via JavaScript, og var ca. 9 px høye på mobil. Bokstavlinja i HTML lå langt nede og fulgte ikke med ved instrumentbytte. Tittelen sa «Free, with Note Names».
  - **Nå:** «… Sheet Music with Letters – Free PDF» i tittel, H1 («with Letters») og beskrivelse på de 19 instrumentsidene for Hot Cross Buns, Mary Had a Little Lamb og Twinkle. På alle låt- og instrumentsider: bokstavlinje i HTML rett under notene som følger instrument og toneart, og to takter per linje på mobil. PDF = nettleserens «Save as PDF»; bokstavene er med (sjekket).
  - **Utgangspunkt (Search Console 20.–26.12):** «hot cross buns violin sheet music» 16 visn. / 0 klikk, plass 21,9; «hot cross buns violin notes with letters» 5 / 0, plass 9,4. Klarinett, trompet, saksofon og «mary had a little lamb»: ingen tall notert.
  - **Fasit:** `tests/letters.test.mjs` sjekker 3 låter × 17 instrumenter i alle 12 konserttonearter.
- [x] **Samleside per nybegynnerlåt:** finnes fra før (`/songs/hot-cross-buns/` osv.) og lenker til alle 17 instrumentene. Lenkemålene testes nå automatisk (2026-12-28).
- [ ] **Låtsider for jul:** skriv «free PDF», «easy» og toneart i beskrivelsen, og vis de første taktene som bilde øverst. Haster: toppen er over 24.12.
- [ ] **Flute «Joy to the World»:** notenavnene vises under notene og i HTML (2026-12-28). Gjenstår: nevn «letters» i tittel og beskrivelse, helst etter målingen 2027-01-25.
- [ ] **Once in Royal David's City:** samleside per låt som lenker til alle instrumentene, siden søket ikke nevner instrument.

### 2026-12-28
Search Console siste 7 dager (20.–26.12). Google søkt 28.12 uten personlig tilpasning (norske søk fra Bergen, engelske med gl=us). Snittplass 11,3 (9,3 den 23.12). Visningene faller etter jul: 344 (23.12) → 102 (26.12).
| Søk | Visn. / klikk (7 d) | Plass (SC) | Plass i Google 28.12 | Over oss |
|---|---|---|---|---|
| silent night trumpet sheet music | 18 / 0 | 9,7 | ikke blant de 7 første | MuseScore, capotastomusic, JW Pepper, tonestro, 8notes |
| hot cross buns violin sheet music | 16 / 0 | 21,9 | ikke blant de 7 første | MuseScore, tonestro, learnstrings, violinspiration |
| hot cross buns violin notes with letters | 5 / 0 | 9,4 | ikke blant de 7 første | MuseScore, tonestro, schoolnotes, 8notes |
- **Hva de gjør bedre:** tonestro.com og 8notes.com går igjen på flere søk, med instrument, nivå («easy», «beginners») og «free» i tittelen.
- **Mulighet:** mange søk har «with letters» («jingle bells clarinet notes with letters» 1 klikk på 9 visninger, «hot cross buns clarinet sheet music with letters»). Ingen av de 7 øverste på «hot cross buns violin notes with letters» har «letters» i tittelen.

### 2026-12-14
Search Console 28 dager (data til 12.12). Google søkt 14.12 med gl=us, uten personlig tilpasning. Snittplass siste 7 dager 12,4 (13,2 forrige mandag).
| Søk | Visn. / klikk | Plass (SC) | Plass i Google 14.12 | Over oss |
|---|---|---|---|---|
| o come all ye faithful violin sheet music | 33 / 2 | 8,6 | ikke blant de 8 første | MuseScore, michaelkravchuk.com, violinsheetmusic.org, JW Pepper |
| joy to the world flute notes | 18 / 0 | 6,4 | ikke blant de 7 første | MuseScore, flutenotes.ph, flutetunes.com, christmasmusicsongs.com |
| once in royal david's city sheet music free | 15 / 0 | 9,3 | ikke blant de 8 første | hymnary.org, rootham.org, MuseScore, gracemusic.us |
- **Hva de gjør bedre:** MuseScore er med på alle tre. Nettsteder for ett instrument (flutetunes, violinsheetmusic) har instrumentet i domenet og i tittelen, og «free» i tittelen.
- **Her slår vi dem:** øvingsspiller og samme låt for 17 instrumenter. Klikkraten er 4,1 %, høyt for plass 12.

## Backlogg (prioritert)
1. **Flere låter (mål 60–100):** neste porsjoner (maks 5 per fil): Für Elise, Canon in D (tema), Minuet in G (Petzold), Eine kleine Nachtmusik (tema), Vivaldi «Våren» (tema), In the Hall of the Mountain King, New World Largo, Danny Boy (Londonderry Air), O Canada (melodi), My Country 'Tis of Thee, America the Beautiful, Star-Spangled Banner, Nearer My God to Thee, Jesus Loves Me, Frère Jacques, London Bridge, Row Row Row Your Boat, Lightly Row, Au clair de la lune, Pop Goes the Weasel, Happy Birthday (PD USA 2016/EU 2017), The Twelve Days of Christmas (Austin 1909). Bruk referanser fra forrige økt der de finnes, og logg ærlig.
2. **Kontroll mot skanninger:** for de 10 mest besøkte låtene, sammenlign tone for tone med en IMSLP-/Hymnary-/LoC-skanning fra før 1931 (manuelt i nettleser) og oppdater PD-loggen («kontrollert mot skanning av …, dato»).
3. **Carol of the Bells:** sjekk Leontovych' original (1916) tone for tone; publiser bare hans melodi.
4. **Selvhost lydene** (FluidR3 GM, bare tonene som trengs per instrument, ca. 5–15 MB) for å slippe tredjepart og for personvern.
5. **Søkeord:** sjekk Keyword Planner/Search Console for 20 låt × instrument-kombinasjoner og juster `src/data/indexed.js` (legg til/fjern).
6. **Lærerlenke som eget produkt:** landingsside for «mixed band parts free» / «concert pitch parts», med liste-lenke (flere låter i én URL).
7. **Duett/akkompagnement:** enkel pianoakkompagnement (egne akkorder) i avspillingen.
8. **Transponeringstabeller og verktøy** (B/Es/F-tabell, blankt notepapir) som egne sider.
9. **OG-bilde** per låt (enkelt SVG → PNG) for deling.
10. **Kortere utskrift:** Print / PDF gir 3 sider (noter, grep, om låten, lenker). Skjul alt etter grepstabellen, så det blir 1 side.
11. **Bjelker på åttendedeler:** notene skrives med løse faner (f.eks. takt 3 i Hot Cross Buns); grupper dem per slag i `writeAbc`.

## Status
- **2026-11-30: MVP bygget og publisert som forhåndsvisning** på https://neimenhalao.github.io/playinany/ (NOINDEX). 31 låter (26 jul/nyttår + 5 nybegynner/klassisk/salme), 17 instrumenter, 140 sider. 41 automatiske tester grønne (inkl. test mot ødelagt tegnkoding). Testet i Browser-panelet: notevisning, instrumentbytte (alle 17), avspilling med markør, løkke, lærerlenke (`?k=Bb`), klassesett-utskrift (5 stemmer), mobil 375 px uten horisontal rulling.
- **2026-12-07 (vekstøkt, jul):** playinany.com svarer 200, robots tillater alt. `/christmas/` styrket uten ny URL/tittel: matrise med direkte lenker til alle 52 indekserte jul × instrument-sider, «Easy Christmas songs for …» (8 letteste per instrument, alle 17), avsnitt om lærerlenke for blandet besetning, ItemList-JSON-LD. 41 tester grønne.
- **2026-12-28 (vekstøkt, bokstavnavn):** se «Kamp om synlighet». Bygget setter nå versjon på modulimportene. Uten det kunne en nettleser med gammel cache miste notene etter en publisering; det kunne skje i noen minutter mellom `1113145` og `625fa56`. 44 tester grønne.
- **Venter på:** domenekjøp (eier), GoatCounter-konto (COO), Search Console (eier, TXT).

## Kjente begrensninger
- Avspillingen trenger nett (lydbanken hentes fra GitHub Pages ved første Play).
- Valthorn: diagrammet viser F-horn-grep; dobbelhorn står i teksten når det avviker.
- Ukulele og gitar: grepstabell per tone og (for gitar) tabulatur; ingen akkorddiagrammer ennå.
- Ingen kontaktadresse ennå (legges inn ved lansering).
