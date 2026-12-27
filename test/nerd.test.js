import test from "node:test";
import assert from "node:assert/strict";
import { eventText } from "../site/js/core/nerd/event-text.js";
import { landDamage } from "../site/js/core/nerd/events.js";
import { findings } from "../site/js/core/nerd/findings.js";
import { operativeTable } from "../site/js/core/nerd/operatives.js";
import { countKills, countsForKillOp } from "../site/js/core/nerd/kill-op.js";
import { killGrade, primaryBonus, scoredIn } from "../site/js/core/nerd/scoring.js";
import { resultOf, statsOf } from "../site/js/core/nerd/stats.js";
import { byOpponent, missions, points, progress, winning } from "../site/js/core/nerd/trends.js";
import { fakeStorage } from "./fake-storage.js";

const storage = fakeStorage();
const { chooseTeam, game, newGame, resetScore } = await import("../site/js/data/game-store.js");
const { addEvent, hasLog, removeEvent, setTurn } = await import("../site/js/data/nerd-log.js");
const saved = await import("../site/js/data/saved-games.js");
const reports = await import("../site/js/data/reports.js");
const { backupText, restoreBackup } = await import("../site/js/data/game-backup.js");

const attack = more => ({
  type: "attack", side: "mine", by: "Boss||1", target: "Grunt||1", how: "shoot", weapon: "Gun", dice: 4, hits: null,
  damage: 5, back: 0, kill: false, backKill: false, ...more,
});
const start = () => { newGame(); chooseTeam("mine", "a"); chooseTeam("theirs", "b"); };
const unit = (op, wounds) => ({ id: `${op}||1`, op, name: op, wounds, left: wounds });
const report = (events, more = {}) => ({
  id: "r1", name: "A vs B", date: "2026-12-01T10:00:00.000Z",
  mine: { doc: "a", name: "A", vp: 5, units: [unit("Boss", 12), unit("Medic", 8)] },
  theirs: { doc: "b", name: "B", vp: 3, units: [unit("Grunt", 7)] },
  events: events.map((e, i) => ({ id: String(i), turn: 1, ...e })), ...more,
});

test("events change wounds, VP and CP, and removing them sets everything back", () => {
  start();
  addEvent(attack({ how: "fight", back: 2 }));
  addEvent(attack({ side: "theirs", by: "Grunt||1", target: "Boss||1", damage: 3 }));
  addEvent({ type: "objective", side: "mine", by: "Boss||1", what: "objective", label: "", vp: 2 });
  addEvent({ type: "ploy", side: "mine", name: "Trick", cp: 1 });
  assert.deepEqual([game.theirs.damage, game.mine.damage], [{ "Grunt||1": 5 }, { "Boss||1": 5 }]);
  assert.deepEqual([game.mine.vp, game.mine.cp], [2, 1]);
  for (const { id } of [...game.log.events]) removeEvent(id);
  assert.deepEqual([game.theirs.damage, game.mine.damage, game.mine.vp, game.mine.cp], [{}, {}, 0, 2]);
});
test("damage is never more than the wounds that are left", () => {
  assert.deepEqual(landDamage(9, 7), { damage: 7, out: true });
  assert.deepEqual(landDamage(3, 7), { damage: 3, out: false });
  assert.deepEqual(landDamage(0, 0), { damage: 0, out: false });
  assert.deepEqual(landDamage(9, null, true), { damage: 9, out: true });
});
test("the log is saved with the game and goes when the teams change", () => {
  start();
  setTurn(3);
  addEvent(attack());
  saved.storeGame("Logged");
  assert.equal(saved.isSaved(), true);
  addEvent(attack());
  assert.equal(saved.isSaved(), false);
  newGame();
  assert.equal(hasLog(), false);
  saved.loadGame(saved.savedGames()[0].id);
  assert.deepEqual([game.log.turn, game.log.events.length, game.log.events[0].turn], [3, 1, 3]);
  resetScore();
  assert.equal(hasLog(), false);
  addEvent(attack());
  chooseTeam("mine", "c");
  assert.equal(hasLog(), false);
});
test("a report counts both sides, also damage given back in a fight", () => {
  const stats = statsOf(report([
    attack({ damage: 5, hits: 3, crits: 1 }), attack({ how: "fight", weapon: "Fists", damage: 2, kill: true, back: 4 }),
    { type: "objective", side: "mine", by: "Boss||1", what: "secret", vp: 2, turn: 2 },
    { type: "activation", side: "mine", by: "Boss||1", order: "engage", actions: ["Dash", "Shoot"] },
  ]));
  const { mine, theirs } = stats, boss = mine.units[0];
  assert.deepEqual([mine.total.damage, mine.total.kills, mine.total.taken, mine.total.secretVp], [7, 1, 4, 2]);
  assert.deepEqual([theirs.total.damage, theirs.total.lost, theirs.total.taken], [4, 1, 7]);
  assert.deepEqual([mine.total.hits, mine.total.dice, mine.turns[1].damage, mine.turns[2].vp], [3, 4, 7, 2]);
  assert.deepEqual([boss.shots, boss.fights, boss.hurt], [1, 1, { "Grunt||1": 7 }]);
  assert.deepEqual(boss.actions, { Dash: 1, Shoot: 1 });
  assert.deepEqual(mine.weapons.map(w => [w.name, w.damage]), [["Gun", 5], ["Fists", 2]]);
  assert.equal(resultOf(stats), "Won");
});
test("strong and weak sides are found over many games", () => {
  const enemy = attack({ side: "theirs", by: "Grunt||1", target: "Boss||1" });
  const one = report([attack({ damage: 6 }), { ...enemy, damage: 2 }, { ...enemy, turn: 4, damage: 9, kill: true }]);
  const all = [one, report([attack({ damage: 4 })])].map(statsOf), { strong, weak, best, advice } = findings(all);
  assert.match(strong.join("\n"), /Turning point 1: 5 damage per game, opponent 1/);
  assert.match(weak.join("\n"), /Turning point 4: 0 damage per game, opponent 4\.5/);
  assert.match(weak.join("\n"), /Taking out operatives: 0 per game, opponent 0\.5/);
  assert.deepEqual(best, ["Boss: 10 damage"]);
  assert.match(advice[0], /Nothing is written down for: Medic/);
  assert.match(advice.slice(1).join("\n"), /lost: Boss, 1 in 2 games.*\n.*Grunt with 11/);
  assert.deepEqual(operativeTable(all, "mine").map(o => [o.op, o.games, o.idle]),
    [["Boss", 2, 0], ["Medic", 2, 2]]);
  const single = findings([statsOf(report([attack({ damage: 6 })]))]);
  assert.deepEqual(single.strong, ["Turning point 1: 6 damage, opponent 0"]);
  assert.doesNotThrow(() => findings([statsOf(report([]))]));
});
const score = (what, vp, more = {}) => ({ type: "objective", side: "mine", by: "", what, label: "", vp, ...more });
test("points are counted for each op, and captured objectives belong to the crit op", () => {
  const events = [score("capture", 1, { by: "Boss||1", label: "Centre" }), score("objective", 2), score("secret", 3),
    score("kill", 1), score("primary", 2, { turn: 4 })];
  const stats = statsOf(report(events, { mine: { ...report([]).mine, vp: 11 } })), { total } = stats.mine;
  assert.deepEqual([total.objectiveVp, total.secretVp, total.killVp, total.primaryVp, total.vp], [3, 3, 1, 2, 9]);
  assert.deepEqual([total.captures, stats.mine.units[0].vp, stats.mine.units.length], [1, 1, 2]);
  assert.deepEqual(points([stats], "mine").map(p => p.value), [3, 3, 1, 2, 2]);
  assert.equal(scoredIn(events, "mine", "crit"), 3);
  assert.deepEqual([killGrade(6, 0), killGrade(6, 4), killGrade(14, 14), killGrade(20, 3)], [0, 3, 5, null]);
  assert.equal(primaryBonus(5), 3);
});
test("many games show opponents, progress and what wins", () => {
  const played = (name, mine, theirs, events = []) => statsOf(report(events,
    { mine: { ...report([]).mine, vp: mine }, theirs: { ...report([]).theirs, name, vp: theirs } }));
  const crit = vp => [score("objective", vp, { label: "Secure" })];
  const games = [played("B", 9, 2, crit(6)), played("B", 7, 7), played("C", 8, 1, crit(4)), played("B", 2, 6, crit(1))];
  assert.deepEqual(byOpponent(games).map(o => [o.name, o.games, o.Won, o.Lost, o.Draw, o.vp]),
    [["B", 3, 1, 1, 1, 6], ["C", 1, 1, 0, 0, 8]]);
  assert.deepEqual([progress(games).size, progress(games).rows[0].before, progress(games).rows[0].now], [2, 5, 8]);
  assert.equal(progress(games.slice(0, 3)), null);
  assert.deepEqual([winning(games).key.name, winning(games).key.won, winning(games).key.lost], ["Crit op VP", 5, 1]);
  assert.equal(winning(games.slice(0, 2)), null);
  assert.deepEqual(missions(games).map(m => [m.label, m.games, m.won, m.vp]), [["Secure", 3, 2, 11]]);
});
test("events can be read as sentences", () => {
  const names = (side, id) => id.split("|")[0];
  assert.equal(eventText(attack({ hits: 3, crits: 1, saved: 2 }), names),
    "Boss shot and wounded Grunt: 5 damage (Gun, 3 hits, 1 of them critical, 2 saved).");
  assert.equal(eventText(attack({ how: "fight", kill: true, back: 3 }), names),
    "Boss fought and took out Grunt: 5 damage (Gun). Grunt did 3 damage back.");
});
test("games and reports go to a file and back", () => {
  start();
  addEvent(attack());
  saved.storeGame("Backup");
  reports.keepReport(report([attack()]));
  reports.keepReport(report([attack()]));
  assert.equal(reports.allReports().length, 1);
  const file = backupText(), amount = saved.savedGames().length;
  assert.deepEqual(restoreBackup(file), { games: 0, reports: 0 });
  for (const g of [...saved.savedGames()]) saved.deleteGame(g.id);
  reports.deleteReport("r1");
  assert.deepEqual(restoreBackup(file), { games: amount, reports: 1 });
  saved.loadGame(saved.savedGames().find(g => g.name === "Backup").id);
  assert.equal(game.log.events.length, 1);
});
test("a wrong or damaged file changes nothing", () => {
  const before = backupText().replace(/"date":"[^"]*",/, "");
  for (const text of ["", "[]", "{}", '{"app":"kill-team-search","version":1,"games":[{"id":1}]}',
    '{"app":"kill-team-search","version":2}', '{"app":"kill-team-search","version":1,"games":{},"reports":[]}']) {
    assert.throws(() => restoreBackup(text));
  }
  storage.full = "reports";
  const more = JSON.parse(backupText());
  more.games.push({ ...more.games[0], id: "new" });
  more.reports.push({ ...more.reports[0], id: "new" });
  assert.throws(() => restoreBackup(JSON.stringify(more)), /full/);
  storage.full = "";
  assert.equal(backupText().replace(/"date":"[^"]*",/, ""), before);
});
test("operatives that the rules leave out do not count for the kill op", () => {
  const vermin = [{ title: "Mutoid Vermin", text: "Ignored for your opponent’s kill op" }];
  assert.equal(countsForKillOp("Small: It is ignored for your\nopponent’s kill/ elimination op"), false);
  assert.equal(countsForKillOp("a rule that states it is ignored for the kill/ elimination op"), true);
  assert.equal(countsForKillOp("Keywords: CHAOS, MUTOID VERMIN, CURSEMITE", vermin), false);
  assert.equal(countsForKillOp("Keywords: CHAOS, MUTANT", vermin), true);
  const page = "Drone: It is ignored for your opponent’s kill op";
  assert.equal(countsForKillOp("Keywords: MARKER, DRONE\nMore text", [], page), false);
  assert.equal(countsForKillOp("Keywords: MARKER, LEADER", [], page), true);
});

test("kills are read from the wounds of the opponent", () => {
  const one = (name, state, counts = true) => ({ name, counts, wounds: { state } });
  const team = [one("A", "out"), one("B", "injured"), one("C", ""),
    one("D", "out"), one("E", ""), one("Squig", "out", false)];
  assert.deepEqual(countKills(team), { out: 2, started: 5, grade: 2, ignored: ["Squig"] });
  assert.equal(countKills([{ name: "A", counts: true, wounds: null }]), null);
  assert.equal(countKills([]), null);
});
