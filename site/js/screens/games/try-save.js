// Saving the open game from a window.
import { suggestedName } from "../../data/game-names.js";
import { storeGame } from "../../data/saved-games.js";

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
