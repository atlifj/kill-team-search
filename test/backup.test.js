import test from "node:test";
import assert from "node:assert/strict";
import { fakeStorage } from "./fake-storage.js";
import { attack, report } from "./nerd-samples.js";

const storage = fakeStorage();
const { chooseTeam, game, newGame } = await import("../site/js/data/game-store.js");
const { addEvent } = await import("../site/js/data/nerd-log.js");
const saved = await import("../site/js/data/saved-games.js");
const reports = await import("../site/js/data/reports.js");
const { backupText, restoreBackup } = await import("../site/js/data/game-backup.js");

const start = () => { newGame(); chooseTeam("mine", "a"); chooseTeam("theirs", "b"); };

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
