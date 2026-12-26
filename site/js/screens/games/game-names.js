// How games are named in the lists.
import { game } from "../../data/game-store.js";
import { library } from "../../data/library.js";
import { currentSaved, storeGame } from "../../data/saved-games.js";

const DAY = { day: "numeric", month: "short", year: "numeric" };
export const dayText = date => new Date(date).toLocaleDateString("en-GB", DAY);
export const teamName = side => library.docs.get(side.doc)?.name || "No team";
export const hasScore = ({ mine, theirs }) => Boolean(mine.vp || theirs.vp);

export function suggestedName() {
  const teams = [game.mine, game.theirs].filter(side => side.doc).map(teamName);
  return currentSaved()?.name || teams.join(" vs ");
}

// Returns false and tells the player when it did not work.
export function trySave(name, say, asNew) {
  try {
    storeGame(name.trim() || suggestedName(), asNew);
    return true;
  } catch (error) {
    console.warn(error);
    say("The game could not be saved. The browser may be out of space.");
    return false;
  }
}
