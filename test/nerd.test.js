import test from "node:test";
import assert from "node:assert/strict";
import { eventText } from "../site/js/core/nerd/event-text.js";
import { landDamage } from "../site/js/core/nerd/events.js";
import { findings } from "../site/js/core/nerd/findings.js";
import { operativeTable } from "../site/js/core/nerd/operatives.js";
import { resultOf, statsOf } from "../site/js/core/nerd/stats.js";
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
