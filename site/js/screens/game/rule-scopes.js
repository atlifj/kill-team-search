// The buttons over the rules on the right side: where to look.
import { isTeam } from "../../core/books/book-info.js";
import { game } from "../../data/game-store.js";
import { library } from "../../data/library.js";

const isCore = r => r.docType && !isTeam({ type: r.docType });
const isTokenGuide = r => r.category === "Markers and tokens";
const isTournament = r => r.docType === "Tournament companion";
const isKillzone = r => r.category === "Killzone rules" || r.of === "Descent Killzone";
const isMission = r => ["Missions", "Mission pack"].some(kind => kind === r.category || kind === r.docType);
const isGameRule = r => isCore(r) && !isTournament(r) && (isKillzone(r) || !isMission(r));
const chosen = () => [game.mine.doc, game.theirs.doc].filter(Boolean);
const inGame = r => chosen().includes(r.docId);

export const SCOPES = {
  game: { name: "Game rules", has: r => isGameRule(r) || isTokenGuide(r) && inGame(r) },
  core: { name: "Core rules", has: r => r.category === "Core rules" },
  weapon: { name: "Weapon rules", has: r => r.category === "Weapon rules" },
  equipment: {
    name: "Universal equipment",
    has: r => r.category === "Universal equipment" || r.docType === "Equipment" && r.category === "Actions",
  },
  tokens: { name: "Markers and tokens", has: r => isTokenGuide(r) && (inGame(r) || !chosen().length) },
  killzones: { name: "Killzones", has: isKillzone },
  missions: { name: "Missions", has: r => isMission(r) && !isKillzone(r) },
  updates: { name: "Updates", has: r => isCore(r) && r.category === "Updates and errata" },
  tournament: { name: "Tournament", has: isTournament },
  all: { name: "All teams", has: () => true },
};

// A heading without text of its own is left out.
const isEmpty = r => isCore(r) && r.local && !r.text;
export const recordsIn = scope => library.records.filter(r => SCOPES[scope].has(r) && !isEmpty(r));
