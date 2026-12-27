# Leiðbeiningar

## Nota síðuna á eigin tölvu
1. Opnaðu skipanalínu í þessari möppu og keyrðu `npm start`.
2. Opnaðu http://localhost:8123 í vafra.
3. Appið les PDF-skjölin sjálft úr möppunni `KillTeam reglur`. Það tekur um 20 sekúndur í fyrsta sinn í hverjum vafra.

Á síðu sem er komin á netið:
1. Opnaðu "My rulebooks" og ýttu á "Choose your PDF folder".
2. Veldu möppuna með PDF-skjölunum og leyfðu vafranum að lesa hana. Appið les öll skjölin, líka í undirmöppum.
3. Chrome og Edge í tölvu muna möppuna. Ný skjöl lesast þá þegar appið er opnað, eða með "Check folder for new PDFs" ef vafrinn vill leyfi aftur.

Aðrir vafrar muna ekki möppuna, þar þarf að velja hana aftur ef skjöl bætast við. Ef ekki er hægt að velja möppu, notaðu "Add PDF files" og veldu öll skjölin í einu. Skjölin fara aldrei á netið.

## Í leik
1. Veldu liðið þitt, kallana, búnaðinn og ploys vinstra megin. Ef engin ploys eru valin sjást þau öll.
2. Gerðu það sama fyrir andstæðinginn, eða veldu "Skip, show all operatives".
3. Skiptu á milli liða með "My team" og "Opponent" efst til vinstri. Í síma eru takkarnir neðst.
4. Ýttu á kall til að opna spjaldið hans við hliðina á nöfnunum (í síma fyrir neðan þau). "Card" sýnir sjálft spjaldið úr PDF-skjalinu, ýttu á það til að stækka. "Text" sýnir textann með tenglum í reglurnar.
5. Leitaðu í almennu reglunum hægra megin. Undirstrikuð orð vinstra megin opna regluna þar.

### Teljarar
- CP byrjar í 2 hjá báðum liðum.
- CP og stig (VP) eru stillt með − og +.
- "Kills" telur sjálft hvað þú hefur drepið marga: kall andstæðingsins sem er kominn í 0 sár er talinn. Velja þarf kallana í liði andstæðingsins fyrst. Kallar sem reglurnar undanskilja (t.d. sumir drónar) teljast ekki.
- Staða beggja liða sést alltaf á liðatökkunum.
- Hver kall sem er valinn í leikinn er með sinn sáramæli. Appið sýnir "Injured" og "Out" sjálft.
- "Reset" núllstillir teljara beggja liða.

Valið og teljararnir geymast sjálfkrafa, valið líka fyrir hvert lið.

- "Save or open" efst vistar leikinn undir nafni og opnar eða eyðir vistuðum leikjum.
- "End game" lýkur leiknum og hreinsar bæði liðin. Þar er hægt að vista fyrst.
- Vistaðir leikir eru bara í þessum vafra. Þeir hverfa ef gögnum síðunnar er eytt.
- Undir "Save or open" er "Save all to a file". Það býr til afrit af öllum leikjum og skýrslum. "Read from a file" les það aftur inn, líka í öðru tæki. Ekkert sem er fyrir í appinu eyðist við það.

## Uber nerd
Flipinn "Uber nerd" efst skráir hver gerir hvað. Appið spyr fyrst hvort þú sért viss.
1. Veldu fyrst bæði liðin og hverjir eru að spila.
2. Undir "Write down" velurðu umferð (Turning point) og hvað gerðist:
   - "Attack": hver ræðst á hvern, með hvaða vopni og hve mikill skaði varð. Teningaköst eru valfrjáls.
   - "Points": hvað gaf stig og hve mörg. Veldu eitt af þessu:
     - "Objective captured": hver náði hvaða objective.
     - "Crit op": stig fyrir objectives sem allt liðið fær, til dæmis í lok umferðar.
     - "Tac op": secret mission liðsins.
     - "Kill op": appið telur fallna andstæðinga og stingur upp á stigunum. Það sleppir köllum sem telja ekki samkvæmt reglunum, til dæmis Bomb Squig, og segir hverjir það eru.
     - "Primary op": í lok leiks. Appið reiknar helminginn af stigunum í op-inu sem þú valdir.
     - Mest er hægt að fá 6 stig fyrir crit, tac og kill op, og 3 fyrir primary op. Appið lætur vita ef farið er yfir.
   - "Ploy": hvaða ploy var notað og hvað það kostaði.
   - "Activation": hvaða kall var notaður, skipun hans (Engage eða Conceal) og aðgerðir.
3. Sár, VP og CP breytast sjálf á leikjaskjánum. Ekki breyta þeim líka þar. "Remove" tekur skráningu til baka.
4. "This game" sýnir skýrsluna hingað til. Lokaskýrslan kemur þegar þú ýtir á "End game".
5. "Compare games" ber saman alla leiki. Þar eru:
   - kökurit yfir úrslit og hvaðan stigin koma, og línurit yfir leikina og umferðirnar
   - árangur gegn hverju liði, hvað vinnur leikina þína og hvort þú sért að bæta þig
   - hvaða op, objectives og kallar nýtast best

   Efst er hægt að velja bara leiki gegn einu liði. Bentu á línurit til að lesa tölurnar.

Skýrslan veit bara það sem er skráð. Samanburðurinn er bestur eftir þrjá leiki eða fleiri.

## Leita
"Search all" leitar í öllum reglubókum í einu. Sömu merki virka í öllum reglu- og liðaleitum, og "How to search" kennir þau:
- `charge fight` eða `charge + fight`: bæði orðin
- `"control range"`: nákvæmlega þessi orð í þessari röð
- `stun | shock`: annað hvort orðið
- `smoke -grenade`: án orðsins grenade

Ef regla hefur breyst sést það undir henni: "Changed by an update".

### Má ég skjóta?
"Can I shoot?" er hægra megin í leiknum og líka í "Search all".
1. Fylltu út alla gluggana eða bara þá sem þú ert að velta fyrir þér: skipun, vopn, hæð, hvað er á milli, fjarlægð og mapp.
2. Appið svarar "Yes", "No" eða "It depends" og segir hvers vegna.
3. Undir svarinu eru reglurnar sjálfar og reglur liðanna sem geta breytt svarinu.

Í leiknum koma vopnin frá köllunum sem eru enn með. Í "Search all" velurðu fyrst lið. Svarið er stutt samantekt, reglubókin ræður.

### Spyrja um reglurnar
"Ask the rules" er við hliðina á "Can I shoot?". Claude les reglubækurnar, svarar og vísar í reglurnar.
1. Búðu til API-lykil á https://platform.claude.com/ og settu inneign og hámark á eyðslu þar.
2. Opnaðu "Settings", límdu lykilinn í "API key" og ýttu á "Save key".
3. Skrifaðu spurninguna á íslensku eða ensku og ýttu á "Ask".
4. Ýttu á tölurnar í svarinu til að lesa reglurnar sem það byggir á.

- Þetta þarf netið og kostar í hvert sinn. Verðið sést undir svarinu. Fyrsta spurningin er dýrust, næstu kosta mun minna ef innan við klukkutími líður á milli.
- Spurningin og reglurnar sem Claude les eru sendar til Anthropic.
- Lykillinn er bara í þínum vafra. Ekki setja hann inn á tölvu sem aðrir nota og ekki senda neinum hann. "Remove key" eyðir honum.
- Claude getur haft rangt fyrir sér, reglubókin ræður.

Reglur um möpp eru undir "Killzones" og verkefni úr mission packs undir "Missions".

## Bæta við nýjum reglum eða liði
1. Opnaðu "My rulebooks" og veldu "Add PDF files" eða möppu.
2. Nýtt lið birtist strax í liðavalinu. Nafnið kemur úr skráarheitinu.
3. Ýttu á "Edit" ef nafnið er rangt eða ef þetta er ekki lið ("Other rules").

## Ný útgáfa af reglubók
1. Settu nýja PDF-skjalið í `KillTeam reglur` og fjarlægðu það gamla.
2. Keyrðu `npm run build`.
3. Endurhladdu síðuna á eigin tölvu. Á öðrum tækjum þarf að setja skjalið í möppuna sem var valin þar, eða bæta því við undir "My rulebooks".

## Senda vini
1. Keyrðu `npm run share`. Þá verður til skjalið `Kill Team Search.html` með öllu appinu en engum reglum.
2. Sendu vininum bara það skjal, ekki PDF-skjölin.
3. Vinurinn vistar það í tölvu og opnar í Chrome eða Edge.
4. Vinurinn sækir PDF-skjölin á síðu Warhammer Community (hlekkur undir "My rulebooks"), setur þau í eina möppu og velur hana með "Choose your PDF folder".

Skjalið uppfærist ekki sjálft. Eftir breytingar þarf að keyra `npm run share` aftur og senda nýtt. Það þarf að heita sama nafni og vera á sama stað hjá vininum.

## Hjálp í appinu
"Help" efst í appinu sýnir stuttar leiðbeiningar á ensku og fyrirvarann ("About and disclaimer"). Þeir sem hafa engar bækur sett inn sjá líka takkann "How to use this app" á fyrsta skjánum.

## Appið á netinu
Appið er á https://atlifj.github.io/kill-team-search/ og er opið öllum.

- Í síma: opnaðu síðuna og veldu "Add to Home Screen" í vafranum. Þá er appið eins og önnur öpp.
- Vefsíðan uppfærist sjálf nokkrum mínútum eftir hvert `git push`, ef öll prófin standast.
- PDF-skjölin fylgja ekki með. Hver og einn velur sín eigin skjöl undir "My rulebooks".
- Leikir og stillingar geymast í vafra hvers og eins og flytjast ekki á milli tækja nema með afriti.

## Nafn og litir
Undir "Settings" er hægt að breyta nafni og litum appsins. Það gildir bara í þínum vafra.

## Öryggisafrit af kóðanum
Kóðinn er geymdur með git á þessari tölvu og á GitHub: https://github.com/atlifj/kill-team-search

- Verkefnið er opið, allir geta séð kóðann. Settu aldrei PDF-skjöl, reglutexta eða lykla þangað.
- PDF-skjölin, vistaðir leikir og API-lykillinn eru ekki þar. Það þarf að taka sér afrit af möppunni `KillTeam reglur`.
- Nýjar breytingar fara ekki þangað sjálfkrafa. Keyrðu `git push` eftir að þær eru vistaðar. Þá uppfærist vefsíðan líka.
