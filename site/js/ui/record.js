// How one entry (a rule, a ploy, an operative) is shown.
import { readOperative } from "../core/game/operative-text.js";
import { updatesOf } from "../data/updates.js";
import { cardPictures } from "./card-picture.js";
import { el, where } from "./dom.js";
import { foldOut } from "./fold-out.js";
import { pageButton } from "./page-viewer.js";
import { operativeBody, ruleText, statLine } from "./rule-text.js";
import { highlight } from "./terms.js";

export function whereText(r) {
  const type = r.docType !== "Team rules" && r.docType;
  return [r.of, r.docName !== r.of && r.docName, type, r.page && `p. ${r.page}`].filter(Boolean).join(" · ");
}
export const seePage = r => where(`See page ${r.page} in the rulebook.`);

// Nothing when the rulebook is not on this device.
export function recordBody(r, query) {
  if (r.category === "Operatives" && r.text) {
    return [statLine(readOperative(r.text).stats), operativeBody(r.text, { query })];
  }
  if (r.areas && r.local) return cardPictures(r);
  return r.text ? ruleText(r.text, query) : null;
}

// What an update log says about this rule. The rule itself has often been printed again with the change in it.
export const updatesUnder = (r, query) => updatesOf(r).map(u => el("section", { className: "rule-update" },
  el("h4", { textContent: "Changed by an update" }), ruleText(u.text, query)));

// A rule that folds out under its name.
export const ruleRow = (r, { query = "", startOpen = false, note = "", id = "" } = {}) => foldOut({
  id: `${id}${r.docId}|${r.category}|${r.title}|${r.of || ""}`,
  summary: [
    el("span", { className: "name" }, highlight(r.title, query)), el("span", { className: "note", textContent: note }),
  ],
  body: () => [recordBody(r, query) || seePage(r), updatesUnder(r, query), pageButton(r)],
  startOpen,
});
