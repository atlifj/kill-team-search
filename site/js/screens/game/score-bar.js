// Command points and victory points.
import { resetScore } from "../../data/game-store.js";
import { hasLog } from "../../data/nerd-log.js";
import { el, plainButton } from "../../ui/dom.js";
import { stepper } from "../../ui/stepper.js";
import { redraw, save } from "./view.js";

const points = (side, data, key, label) => el("label", {}, key.toUpperCase(), stepper({
  id: `${key}|${side}`, label, value: data[key], change: v => { data[key] = v; save(); },
}));

function reset() {
  const more = hasLog() ? " This also clears the Uber nerd log of this game." : "";
  if (!confirm(`Set CP, VP and wounds of both teams back to the start?${more}`)) return;
  resetScore();
  redraw();
}

export const scoreBar = (side, data) => el("div", { className: "score" },
  points(side, data, "cp", "Command points"), points(side, data, "vp", "Victory points"),
  plainButton("Reset", reset, { ariaLabel: "Reset CP, VP and wounds" }));
