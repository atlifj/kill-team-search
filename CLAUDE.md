# Kill Team leitarvél (PWA)
Svaraðu á íslensku, stutt og á einföldu máli.

## Markmið
Leit í reglum Warhammer Kill Team, opin öllum, á ókeypis hýsingu. Kerfið á að nýtast síðar fyrir önnur gagnasöfn.
Aðalskjárinn er hjálpartæki í leik: tvö lið (mitt og andstæðings) alltaf opin til vinstri, leit í almennum reglum til hægri.
Viðmót á ensku, dökkt 40K útlit. Nafni og litum er breytt undir Settings, bara í eigin vafra. Gögn geta síðar verið PDF, Word/texti, vefsíður og myndir/skönn.

## Regla
Höfundarréttur er hjá Games Workshop: aldrei birta reglutexta eða PDF á opnu síðunni eða í git. `site/index.json` geymir bara heiti, blaðsíður og fjöldatölur liðsvals (próf passar upp á það).

## Uppbygging
`site/` er öll síðan (hreint HTML/JS, engin byggingarskref). `site/js` skiptist í lög, og hvert lag má bara nota sig sjálft og lögin fyrir ofan í þessum lista:
- `core/` hreinar reglur, snerta aldrei skjáinn eða geymsluna. `search` leit og leitarmerki, `pdf` les PDF spjald fyrir spjald, `roster` liðsval, `game` teljarar, sár og afritaskrá, `books` nöfn og flokkar bóka, `nerd` skráning, tölfræði og niðurstöður, `shoot` svörin við "Can I shoot?" (`target.js` skotmarkið og skjólið, `answer.js` setur svarið saman), `ask` spurningin til Claude og svarið
- `data/` geymsla í vafranum. Bækur í IndexedDB (`book-store`), leikir, skýrslur og útlit í localStorage. Líka allt um opna leikinn: `teams.js` liðin og hvað var valið, `units.js` kallarnir, sárin og drápin, `current-report.js` skýrslan
- `ui/` sameiginlegir hlutar: `dom`, texti reglna, mynd af spjaldi, síðuskoðari, takkar og töflur
- `panels/` stórir hlutar sem fleiri en einn skjár notar: "Can I shoot?" og "Ask the rules", bæði í leiknum og Search all
- `screens/` skjáirnir: `game`, `nerd`, `games` (vista, opna, ljúka, afrit), `search`, `books`, `settings`. Skjár má aldrei nota annan skjá
- `app.js` ræsir, skiptir um skjá og lætur skjáina vita þegar annar leikur er opnaður (`games/replaced.js`)
- "Help" (`#guide`) og fyrirvarinn (`#about`) eru fastur texti í `index.html`. Fyrirvarinn er líka í `README.md`, breyta þarf báðum saman

Önnur mappa: `../KillTeam reglur` eru PDF-skjölin (utan við verkefnið, ekki í git).

### Reglur um kóðann (`test/architecture.test.js` passar upp á þær)
- Hver skrá gerir eitt. Markmið undir 100 línum, hámark 150
- Engin lína lengri en 120 stafir
- Innflutningur fer bara niður lögin, engin skrá er ónotuð
- CSS er í `site/css`, röð skránna í `index.html` skiptir máli. Símaútlit er neðst í sömu skrá og hluturinn sjálfur

## Skipanir
- `npm install` einu sinni
- `npm start` opnar http://localhost:8123
- `npm test` keyrir prófin
- `npm run files` uppfærir skráalistann í `site/sw.js`. Þarf þegar skrá í `site/` bætist við, hverfur eða fær nýtt nafn. Hækkaðu líka `CACHE` þar
- `npm run build` býr til `site/index.json` úr `../KillTeam reglur`
- `npm run share` býr til `Kill Team Search.html`, allt appið í einu skjali til að senda. Virkar án vefþjóns

`tools/serve.js` gefur PDF-möppuna á `/local/`, bara á þessari tölvu, og `data/folder.js` les hana sjálfkrafa. `/local/` er ekki hluti af `site/` og fer aldrei á netið.
Annars velur notandinn möppu (`chooseFolder`). Vafrinn geymir bendil á hana í IndexedDB og bara ný eða breytt skjöl eru lesin.
Ef niðurstöður PDF-lesturs breytast þarf að hækka `PARSER_VERSION` í `core/pdf/read-pdf.js`, þá lesa vafrar vistaðar bækur aftur.
Kóðinn er á GitHub, opinn öllum: https://github.com/atlifj/kill-team-search. `.github/workflows/site.yml` setur `site/` á https://atlifj.github.io/kill-team-search/ eftir hvert push. Ekki ýta (push) nema notandinn biðji um það, því þá breytist síðan hjá öllum.

## Uber nerd
- Skráningin er `game.log` = `{ id, turn, events }` og vistast með leiknum. Gerðum atburða er lýst í `core/nerd/events.js`
- Atburður breytir sárum, VP og CP sjálfur (`applyEvent`) og er tekinn til baka með sömu tölum
- Skýrsla verður til í `End game` og geymist undir `reports`. Hún geymir atburðina, allar tölur eru reiknaðar úr þeim í `stats.js`
- Stig: `core/nerd/scoring.js` hefur nöfn, hámörk og kill op töfluna úr Approved Ops 2026 (flett upp á wahapedia.ru, spjöldin eru ekki í PDF-skjölunum). Uppfæra þarf skrána þegar nýr pakki kemur. Bara nöfn og tölur, aldrei reglutexta
- `what` í stigaatburði: `capture` og `objective` telja í crit op, `secret` er tac op (eldri skráningar nota sömu lykla), `kill`, `primary`
- Samantekt margra leikja er í `core/nerd/trends.js`, myndrit í `ui/line-chart.js` og `ui/pie-chart.js`. Litir op-anna eru fastir í `css/charts.css` og valdir fyrir litblinda
- `core/nerd/kill-op.js` finnur kalla sem telja ekki í kill op (Bomb Squig, drónar o.fl.) úr texta bókanna
- Umferðir (turning points) eru bara hér. Notandinn vill þær ekki á leikjaskjánum
- Nýtt lið eða Reset hreinsar skráninguna, appið spyr fyrst

## Can I shoot?
- `core/shoot/boxes.js` hefur spurningarnar, `answer.js` svörin og `maps.js` það sem er sérstakt við hvert mapp. Svörin eru með okkar orðum, aldrei reglutexti
- Hver lína vísar í heiti reglna (`see`), og `related.js` finnur þær í bókum notandans. `"kort|heiti"` er regla í killzone-bók
- Terrain-reglur úr stóru Core Book eru ekki í PDF-skjölunum (bara Lite og uppfærslur). Þær voru flettar upp á wahapedia.ru: Vantage, Obscured, Volkus, Gallowdark og Bheta-Decima
- PDF-in segja ekki hvort vopn er fyrir skot eða návígi. `isRanged` í `weapons.js` giskar eftir nafni og reglum

## Ask the rules (gervigreind)
- `data/ask.js` sendir spurninguna beint úr vafranum til Anthropic með lykli notandans. Enginn þjónn. Líkanið er `MODEL` í `core/ask/request.js`, verðið í `read-answer.js`. Breyta þarf báðum saman
- Lykillinn er bara í localStorage (`anthropic-key`). Hann má aldrei fara í kóðann, git, afrit eða skjalið sem er sent. Claude Code slær hann aldrei inn
- Almennar reglur og valin lið fara alltaf með (`choose-rules.js`), svo spurt sé á hvaða máli sem er. Úr öðrum bókum bara reglur með orðum úr spurningunni. Fasti hlutinn geymist í klukkutíma hjá Anthropic (`cache_control`)
- Hver regla er ein blokk í skjali, svo hver tilvísun (citations) bendir á nákvæmlega eina reglu
- Prófað með gervisvari. Óprófað með alvöru lykli

## Mission packs og killzones
- `core/pdf/mission-pack.js` les þau. Gerð bókar er `Mission pack` eða `Killzone`, flokkar `Missions` og `Killzone rules`. Heitin ráðast af skráarnafni í `book-id.js`
- `Missions` eru ekki í "Game rules" í leiknum, þau hafa eigin takka
- Uppfærslur birtast undir reglunni sem þær breyttu (`core/search/updates.js`). Textinn í PDF-skjölum liðanna er oftast þegar með breytingunni

## Liðsval
- Skref: lið, kallar, búnaður, ploys. Ekkert hámark er á ploys, valið styttir bara listann
- Spjald kalls opnast við hlið nafnanna (`.card-window`), aldrei yfir þeim. Sjálfgefið er mynd af spjaldinu, teiknuð úr PDF-skjali notandans í tækinu (`areas` úr `core/pdf`). Myndirnar mega aldrei fara í `site/` eða git
- Appið varar við en bannar aldrei neitt
- Teljarar (`cp`, `vp`, `damage`) eru í `core/game/side.js`. CP byrjar í 2. Injured er minna en helmingur sára
- "Kills" er ekki geymt heldur lesið úr sárum andstæðingsins (`countKills` í `core/nerd/kill-op.js`)
- Hámark 4 búnaðarkostir, hver einu sinni, er almenn regla sem er ekki í PDF-skjölunum (þar eru bara Lite reglur). Talan er `MAX_EQUIPMENT` í `core/game/equipment.js`
- Exaction Squad: liðsvalsspjaldið vantar í PDF-ið, þar er valið frjálst. Hand of the Archon: spjald Archsybarite vantar
- Takmarkanir á ákveðnum vopnum eru bara sýndar sem texti (Full selection rules)

- Merki sem eru teiknuð á liðsvalsspjöldin en eru ekki texti eru í `STARS` í `core/roster/read-limits.js`
- Raðir kallanna deila hæð skjásins (`--rows`), svo allt liðið sjáist í einu

## Staða
- Prófað í vafra með öllum 50 liðum í tölvustærð, helstu skjáir í símastærð
- Prófað: innlestur á 71 PDF, án nets, eldri vistaðir leikir og litir, staka skjalið í Chrome og Edge
- Óprófað: alvöru sími, mappuleyfi vafrans
- Eftir: Word, vefsíður, OCR
