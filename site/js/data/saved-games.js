// Games the player has saved under a name, newest first.
import { sameGame } from "../core/game/side.js";
import { game, replaceGame, saveGame } from "./game-store.js";
import { readLocal, writeLocal } from "./local.js";

let games = readLocal("games", []);
export function keepGames(list) {
  writeLocal("games", list); // an error here must reach the player
  games = list;
}

export const savedGames = () => games;
export const currentSaved = () => games.find(g => g.id === game.savedId);
export const isSaved = () => Boolean(currentSaved()) && sameGame(currentSaved(), game);
const without = id => games.filter(g => g.id !== id);

export function storeGame(name, asNew = false) {
  const id = !asNew && currentSaved()?.id || crypto.randomUUID();
  if (asNew && game.log.id) game.log.id = crypto.randomUUID(); // each copy gets its own report
  const { side, mine, theirs, log } = structuredClone(game);
  keepGames([{ id, name, date: new Date().toISOString(), side, mine, theirs, log }, ...without(id)]);
  game.savedId = id;
  saveGame();
}

export const loadGame = id => replaceGame(games.find(g => g.id === id), id);
export const deleteGame = id => keepGames(without(id));
