// The game that is open now. Saved in this browser, so a reload never loses it.
import { SIDES, makeSide, resetCounters } from "../core/game/side.js";
import { makeLog } from "../core/nerd/events.js";
import { readLocal, tryWriteLocal } from "./local.js";

const saved = readLocal("game", {});
export const game = {
  side: saved.side || "mine", cardView: saved.cardView || "picture", savedId: saved.savedId || null,
  mine: makeSide(saved.mine), theirs: makeSide(saved.theirs), log: makeLog(saved.log),
};
const rosters = readLocal("rosters", {}); // the last choice for each team

export const hasTeams = () => SIDES.some(side => game[side].doc);

export function saveGame() {
  for (const { doc, picks, equipment, ploys } of SIDES.map(side => game[side])) {
    if (doc) rosters[doc] = { picks, equipment, ploys };
  }
  tryWriteLocal("game", game);
  tryWriteLocal("rosters", rosters);
}

export function chooseTeam(side, doc) {
  game[side] = makeSide({ ...rosters[doc], doc, step: "operatives" });
  game.log = makeLog(); // it was about other teams
  saveGame();
}

export function resetScore() {
  for (const side of SIDES) resetCounters(game[side]);
  game.log = makeLog();
  saveGame();
}

export function replaceGame({ mine, theirs, log, side = "mine" }, savedId = null) {
  Object.assign(game, { mine: makeSide(mine), theirs: makeSide(theirs), log: makeLog(log), side, savedId });
  saveGame();
}
export const newGame = () => replaceGame({});
