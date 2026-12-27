// Command points, victory points and how many opponents are out.
import { resetScore } from "../../data/game-store.js";
import { hasLog } from "../../data/nerd-log.js";
import { killsOf } from "../../data/units.js";
import { el, plainButton } from "../../ui/dom.js";
import { stepper } from "../../ui/stepper.js";
import { redraw, save } from "./view.js";

const points = (side, data, key, label) => el("label", {}, key.toUpperCase(), stepper({
  id: `${key}|${side}`, label, value: data[key], change: v => { data[key] = v; save(); },
}));

// Counts by itself: an opponent with no wounds left is a kill.
function kills(side) {
  const found = killsOf(side), text = found ? `${found.out}/${found.started}` : "–";
  const title = !found ? "Choose the opponent's operatives to count kills"
    : [`${found.out} of ${found.started} opponents are out`, found.grade !== null && `kill op: ${found.grade} VP`,
      found.ignored.length && `not counted by the rules: ${found.ignored.join(", ")}`].filter(Boolean).join(". ");
  return el("span", { className: "kills", title, role: "img", ariaLabel: `Kills: ${title}` },
    el("small", { textContent: "Kills" }), el("b", { textContent: text }));
}

function reset() {
  const more = hasLog() ? " This also clears the Uber nerd log of this game." : "";
  if (!confirm(`Set CP, VP and wounds of both teams back to the start?${more}`)) return;
  resetScore();
  redraw();
}

export const scoreBar = (side, data) => el("div", { className: "score" },
  points(side, data, "cp", "Command points"), points(side, data, "vp", "Victory points"), kills(side),
  plainButton("Reset", reset, { ariaLabel: "Reset CP, VP and wounds" }));
