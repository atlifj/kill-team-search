// Strong and weak sides, best operatives and advice.
import { findings } from "../../core/nerd/findings.js";
import { el, where } from "../../ui/dom.js";

const box = (title, lines, none, className = "") => el("section", { className: `finding ${className}` },
  el("h4", { textContent: title }),
  lines.length ? el("ul", {}, lines.map(text => el("li", { textContent: text }))) : where(none));

export function findingsView(stats) {
  const { strong, weak, best, advice } = findings(stats);
  return el("div", { className: "findings" },
    box("Where you are stronger", strong, "Nothing stands out yet.", "strong"),
    box("Where you are weaker", weak, "Nothing stands out yet.", "weak"),
    box("Your best operatives", best, "No damage or points are written down yet."),
    box("Worth thinking about", advice, "Nothing yet."));
}
