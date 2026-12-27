// The Uber nerd report of the game that is open now.
import { suggestedName } from "./game-names.js";
import { game } from "./game-store.js";
import { hasLog } from "./nerd-log.js";
import { keepReport } from "./reports.js";
import { team } from "./units.js";

function sideOf(key) {
  const { doc, name = "No team", units } = team(key);
  const unit = u => ({ id: u.id, op: u.op, name: u.name, wounds: u.wounds?.max || 0, left: u.wounds?.left ?? null });
  return { doc, name, vp: game[key].vp, units: units.map(unit) };
}

export function currentReport() {
  const { id, events } = structuredClone(game.log);
  return { id, name: suggestedName(), date: new Date().toISOString(), mine: sideOf("mine"), theirs: sideOf("theirs"),
    events };
}

// When a game ends. Returns the id of the report, or null when nothing was written down.
export function finishReport() {
  if (!hasLog()) return null;
  keepReport(currentReport());
  return game.log.id;
}
