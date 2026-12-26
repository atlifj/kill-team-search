import test from "node:test";
import assert from "node:assert/strict";
import { weaponsLeftOut, woundState, woundsOf } from "../site/js/core/game/operative-text.js";
import { fakeStorage } from "./fake-storage.js";

const storage = fakeStorage();
const s = { ...await import("../site/js/data/game-store.js"), ...await import("../site/js/data/saved-games.js") };

test("a game can be saved, ended, opened and deleted", () => {
  s.chooseTeam("mine", "a");
  s.chooseTeam("theirs", "b");
  s.game.mine.equipment.push("Rope");
  assert.equal(s.isSaved(), false);
  s.storeGame("First"); assert.equal(s.isSaved(), true);
  s.game.mine.ploys.push("Trick");
  assert.equal(s.isSaved(), false);
  assert.deepEqual(s.savedGames()[0].mine.ploys, []);
  s.storeGame("First again");
  assert.equal(s.savedGames().length, 1);
  s.storeGame("Second", true);
  assert.equal(s.savedGames().length, 2);
  s.newGame(); assert.equal(s.hasTeams(), false); assert.equal(s.savedGames().length, 2);
  const first = s.savedGames().find(g => g.name === "First again"); s.loadGame(first.id);
  assert.equal(s.game.mine.doc, "a"); assert.deepEqual(s.game.mine.ploys, ["Trick"]); assert.equal(s.isSaved(), true);
  s.game.mine.equipment.push("Ladder"); assert.deepEqual(first.mine.equipment, ["Rope"]);
  assert.equal(JSON.parse(storage.memory.get("games")).length, 2);
  s.deleteGame(first.id);
  assert.equal(s.savedGames().length, 1);
});
test("a failed save is reported and keeps the old list",
  () => { storage.full = "games"; assert.throws(() => s.storeGame("Third", true),
  /full/); assert.equal(s.savedGames().length, 1); storage.full = ""; });

test("counters are saved with the game and can be reset", () => {
  s.newGame();
  s.chooseTeam("mine", "a");
  s.chooseTeam("theirs", "b");
  assert.deepEqual([s.game.mine.cp, s.game.theirs.cp], [2, 2]);
  Object.assign(s.game.mine, { cp: 5, vp: 7, damage: { "Boy||1": 3 } });
  s.storeGame("Score");
  assert.equal(s.isSaved(), true);
  s.game.theirs.vp = 1;
  assert.equal(s.isSaved(), false);
  s.newGame();
  assert.equal(s.game.mine.cp, 2);
  s.loadGame(s.savedGames()[0].id);
  assert.deepEqual([s.game.mine.cp, s.game.mine.vp, s.game.mine.damage], [5, 7, { "Boy||1": 3 }]);
  s.resetScore();
  assert.deepEqual([s.game.mine.cp, s.game.mine.vp, s.game.mine.damage, s.game.mine.doc], [2, 0, {}, "a"]);
});
test("wounds and weapons are read from the card", () => {
  const states = [[10, 10], [5, 10], [4, 10], [6, 13], [0, 10]].map(([left, max]) => woundState(left, max));
  assert.deepEqual(states, ["", "", "injured", "injured", "out"]);
  const card = [
    "APL 2 · Move 6\" · Save 5+ · Wounds 10", "Flamer: Atk 4, Hit 3+, Dmg 3/4", "Fists: Atk 3, Hit 4+, Dmg 2/3",
  ].join("\n");
  assert.equal(woundsOf(card), 10);
  assert.deepEqual(weaponsLeftOut(card, "flamer"), ["Fists"]);
  assert.deepEqual(weaponsLeftOut(card, ""), []);
});
