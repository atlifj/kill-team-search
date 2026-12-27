import test from "node:test";
import assert from "node:assert/strict";
import { eventText } from "../site/js/core/nerd/event-text.js";
import { landDamage } from "../site/js/core/nerd/events.js";
import { fakeStorage } from "./fake-storage.js";
import { attack } from "./nerd-samples.js";

fakeStorage();
const { chooseTeam, game, newGame, resetScore } = await import("../site/js/data/game-store.js");
const { addEvent, hasLog, removeEvent, setTurn } = await import("../site/js/data/nerd-log.js");
const saved = await import("../site/js/data/saved-games.js");

const start = () => { newGame(); chooseTeam("mine", "a"); chooseTeam("theirs", "b"); };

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
test("events can be read as sentences", () => {
  const names = (side, id) => id.split("|")[0];
  assert.equal(eventText(attack({ hits: 3, crits: 1, saved: 2 }), names),
    "Boss shot and wounded Grunt: 5 damage (Gun, 3 hits, 1 of them critical, 2 saved).");
  assert.equal(eventText(attack({ how: "fight", kill: true, back: 3 }), names),
    "Boss fought and took out Grunt: 5 damage (Gun). Grunt did 3 damage back.");
});
