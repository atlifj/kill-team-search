# Kill Team leitarvél (PWA)
Svaraðu á íslensku, stutt og á einföldu máli.

## Markmið
Leit í reglum Warhammer Kill Team, opin öllum, á ókeypis hýsingu. Kerfið á að nýtast síðar fyrir önnur gagnasöfn.
Aðalskjárinn er hjálpartæki í leik: tvö lið (mitt og andstæðings) alltaf opin til vinstri, leit í almennum reglum til hægri.
Viðmót á ensku, dökkt 40K útlit sem admin getur breytt. Gögn geta síðar verið PDF, Word/texti, vefsíður og myndir/skönn.

## Regla
Höfundarréttur er hjá Games Workshop: aldrei birta reglutexta eða PDF á opnu síðunni eða í git. `site/index.json` geymir bara heiti, blaðsíður og fjöldatölur liðsvals (próf passar upp á það).

## Uppbygging
- `site/` er öll síðan (hreint HTML/JS, engin byggingarskref)
  - `js/parser.js` les PDF spjald fyrir spjald. Notað í vafra og í `tools/build-index.js`
  - `js/roster.js` les liðsvalsspjöldin (hverjir mega vera með, hve margir) og athugar valið. Merki sem eru teiknuð en ekki texti eru í töflunni `STARS`, lesin af spjöldunum
  - `js/game-view.js` leikjaskjárinn, `js/game-state.js` valið (geymt í localStorage)
  - `js/games.js` vista, opna og ljúka leik
  - `js/search-view.js` "Search all" og leitarhjálpin (leitarmerkin eru í `parseQuery` í `data.js`, | bindur fastar en bil eins og hjá Google), `js/library.js` öll gögnin, `js/ui.js` sameiginlegir hlutar, `js/data.js` leit og röðun
  - `js/app.js` ræsir og skiptir um skjá, `js/admin.js` admin
  - `js/store.js` reglubækur í IndexedDB (fara aldrei úr vafranum)
  - `js/backend.js` og `js/config.js` Supabase. Tómt config = prufuhamur
- `schema.sql` töflurnar í Supabase
- `../KillTeam reglur` PDF-skjölin (utan við verkefnið, ekki í git)

## Skipanir
- `npm install` einu sinni
- `npm start` opnar http://localhost:8123
- `npm test` keyrir prófin
- `npm run build` býr til `site/index.json` úr `../KillTeam reglur`
- `npm run share` býr til `Kill Team Search.html`, allt appið í einu skjali til að senda (`tools/build-single.js`). Virkar án vefþjóns, prófað í Chrome og Edge

`tools/serve.js` gefur PDF-möppuna á `/local/`, bara á þessari tölvu, og `library.js` les hana sjálfkrafa. `/local/` er ekki hluti af `site/` og fer aldrei á netið.
Annars velur notandinn möppu (`chooseFolder` í `library.js`). Vafrinn geymir bendil á hana í IndexedDB og bara ný eða breytt skjöl eru lesin.
Ef lestri á PDF er breytt þarf að hækka `PARSER_VERSION` í `parser.js`, þá lesa vafrar vistaðar bækur aftur.
Ef skrá bætist við eða fær nýtt nafn í `site/` þarf að uppfæra listann í `site/sw.js`.

## Liðsval
- Skref: lið, kallar, búnaður, ploys. Ekkert hámark er á ploys, valið styttir bara listann
- Spjald kalls opnast við hlið nafnanna (`.card-window`), aldrei yfir þeim. Sjálfgefið er mynd af spjaldinu, teiknuð úr PDF-skjali notandans í tækinu (`areas` í `parser.js`). Myndirnar mega aldrei fara í `site/` eða git
- Appið varar við en bannar aldrei neitt
- Teljarar (`cp`, `vp`, `damage`) eru í `game-state.js`. CP byrjar í 2. Notandinn vill ekki umferðateljara. Injured er minna en helmingur sára
- Hámark 4 búnaðarkostir, hver einu sinni, er almenn regla sem er ekki í PDF-skjölunum (þar eru bara Lite reglur). Talan er `MAX_EQUIPMENT` í `game-view.js`
- Exaction Squad: liðsvalsspjaldið vantar í PDF-ið, þar er valið frjálst. Hand of the Archon: spjald Archsybarite vantar
- Takmarkanir á ákveðnum vopnum eru bara sýndar sem texti (Full selection rules)

## Staða
- Leikjaskjárinn prófaður í vafra með öllum 50 liðum, í tölvu og símastærð
- Prófað í vafra með öllum 55 PDF: innlestur, leit, opnun síðu, admin í prufuham, án nets
- Supabase-kóðinn er prófaður við gerviþjón, ekki alvöru Supabase
- Óprófað: alvöru sími, hýsing
- Eftir: Word, vefsíður, OCR
