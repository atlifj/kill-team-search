// The game that is open now. Saved in this browser, so a reload never loses it.
import { SIDES, makeSide, resetCounters } from "../core/game/side.js";
import { readLocal, tryWriteLocal } from "./local.js";

const saved = readLocal("game", {});
export const game = {
  side: saved.side || "mine", cardView: saved.cardView || "picture", savedId: saved.savedId || null,
  mine: makeSide(saved.mine), theirs: makeSide(saved.theirs),
};
const rosters = readLocal("rosters", {}); // the last choice for each team

export const hasTeams = () => SIDES.some(side => game[side].doc);
export const otherSide = side => (side === "mine" ? "theirs" : "mine");

export function saveGame() {
  for (const { doc, picks, equipment, ploys } of SIDES.map(side => game[side])) {
    if (doc) rosters[doc] = { picks, equipment, ploys };
  }
  tryWriteLocal("game", game);
  tryWriteLocal("rosters", rosters);
}

export function chooseTeam(side, doc) {
  game[side] = makeSide({ ...rosters[doc], doc, step: "operatives" });
  saveGame();
}

export function resetScore() {
  for (const side of SIDES) resetCounters(game[side]);
  saveGame();
}

export function replaceGame({ mine, theirs, side = "mine" }, savedId = null) {
  Object.assign(game, { mine: makeSide(mine), theirs: makeSide(theirs), side, savedId });
  saveGame();
}
export const newGame = () => replaceGame({});
