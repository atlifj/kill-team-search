// How games are named in the lists.
import { game } from "./game-store.js";
import { library } from "./library.js";
import { currentSaved } from "./saved-games.js";

const DAY = { day: "numeric", month: "short", year: "numeric" };
export const dayText = date => new Date(date).toLocaleDateString("en-GB", DAY);
export const teamName = side => library.docs.get(side.doc)?.name || "No team";
export const hasScore = ({ mine, theirs }) => Boolean(mine.vp || theirs.vp);

export function suggestedName() {
  const teams = [game.mine, game.theirs].filter(side => side.doc).map(teamName);
  return currentSaved()?.name || teams.join(" vs ");
}
