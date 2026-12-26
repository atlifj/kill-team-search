// Decides what kind of page this is and reads its entries.
import { readCards } from "./cards.js";
import { near } from "./lines.js";
import { readMissionPack } from "./mission-pack.js";
import { isStatLine, readOperatives } from "./operatives.js";
import { readCoreRules, readTournament, readUpdateLog, readWeaponRules } from "./sections.js";

// state goes from page to page: log (update log), guide (miniature guide, no rules), card (last rule card).
export function readPage(lines, meta, [width, height], state = {}) {
  if (lines.some(l => /UPDATE LOG$/.test(l.s) && l.h > 25)) state.log = true;
  if (lines.some(l => near(l.h, 50))) { state.log = false; state.guide = true; }
  if (meta.type === "Lite rules") {
    return lines.some(l => l.s === "WEAPON RULES") ? readWeaponRules(lines, width) : readCoreRules(lines, width);
  }
  if (meta.type === "Tournament companion") return readTournament(lines, width);
  if (["Mission pack", "Killzone"].includes(meta.type)) return readMissionPack(lines, width);
  if (state.log) return readUpdateLog(lines, width, meta.name === "Approved Ops" ? 15 : 12);
  if (state.guide || width > 600) return [];
  return lines.some(isStatLine) ? readOperatives(lines, width) : readCards(lines, meta, width, height, state);
}
