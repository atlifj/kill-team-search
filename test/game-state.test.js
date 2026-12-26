import test from "node:test"; import assert from "node:assert/strict";
const memory = new Map(); let full = false;
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: k => memory.get(k) ?? null, setItem: (k, v) => { if (full && k === "games") throw Error("full"); memory.set(k, v); } } });
const s = await import("../site/js/game-state.js");

test("a game can be saved, ended, opened and deleted", () => {
  s.chooseTeam("mine", "a"); s.chooseTeam("theirs", "b"); s.game.mine.equipment.push("Rope"); assert.equal(s.isSaved(), false);
  s.storeGame("First"); assert.equal(s.isSaved(), true);
  s.game.mine.ploys.push("Trick"); assert.equal(s.isSaved(), false); assert.deepEqual(s.savedGames()[0].mine.ploys, []);
  s.storeGame("First again"); assert.equal(s.savedGames().length, 1); s.storeGame("Second", true); assert.equal(s.savedGames().length, 2);
  s.newGame(); assert.equal(s.hasTeams(), false); assert.equal(s.savedGames().length, 2);
  const first = s.savedGames().find(g => g.name === "First again"); s.loadGame(first.id);
  assert.equal(s.game.mine.doc, "a"); assert.deepEqual(s.game.mine.ploys, ["Trick"]); assert.equal(s.isSaved(), true);
  s.game.mine.equipment.push("Ladder"); assert.deepEqual(first.mine.equipment, ["Rope"]);
  assert.equal(JSON.parse(memory.get("games")).length, 2); s.deleteGame(first.id); assert.equal(s.savedGames().length, 1);
});
test("a failed save is reported and keeps the old list", () => { full = true; assert.throws(() => s.storeGame("Third", true), /full/); assert.equal(s.savedGames().length, 1); full = false; });

test("counters are saved with the game and can be reset", () => {
  s.newGame(); s.chooseTeam("mine", "a"); s.chooseTeam("theirs", "b"); assert.deepEqual([s.game.mine.cp, s.game.theirs.cp], [2, 2]);
  Object.assign(s.game.mine, { cp: 5, vp: 7, damage: { "Boy||1": 3 } }); s.storeGame("Score"); assert.equal(s.isSaved(), true); s.game.theirs.vp = 1; assert.equal(s.isSaved(), false);
  s.newGame(); assert.equal(s.game.mine.cp, 2); s.loadGame(s.savedGames()[0].id); assert.deepEqual([s.game.mine.cp, s.game.mine.vp, s.game.mine.damage], [5, 7, { "Boy||1": 3 }]);
  s.resetScore(); assert.deepEqual([s.game.mine.cp, s.game.mine.vp, s.game.mine.damage, s.game.mine.doc], [2, 0, {}, "a"]);
});
test("every operative has its own wounds", () => {
  assert.deepEqual([s.woundState(10, 10), s.woundState(5, 10), s.woundState(4, 10), s.woundState(6, 13), s.woundState(0, 10)], ["", "", "injured", "injured", "out"]);
  const list = s.eachOperative([{ op: "Boy", count: 2 }, { op: "Boy", off: ["x"], count: 1 }, { op: "Nob", count: 1 }]);
  assert.deepEqual(list.map(o => [o.op, o.nr]), [["Boy", 1], ["Boy", 2], ["Boy", 3], ["Nob", 0]]); assert.equal(new Set(list.map(o => o.id)).size, 4);
});
