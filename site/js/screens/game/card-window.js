// The card of one operative. It opens next to the names, never on top of them.
import { readOperative } from "../../core/game/operative-text.js";
import { game } from "../../data/game-store.js";
import { keptPictures } from "../../ui/card-picture.js";
import { button, el, pressed, where } from "../../ui/dom.js";
import { pageButton } from "../../ui/page-viewer.js";
import { seePage } from "../../ui/record.js";
import { operativeBody, statLine } from "../../ui/rule-text.js";
import { toggleCard, unitName, woundSteps } from "./unit-rows.js";
import { save } from "./view.js";

const INJURED = "Injured: 2\" less Move, and Hit is 1 worse.";
const VIEWS = { picture: "Card", text: "Text" };

const viewButtons = () => el("div", { className: "tabs views", role: "group", ariaLabel: "Show as" },
  Object.entries(VIEWS).map(([id, name]) =>
    button(name, () => { game.cardView = id; save(); }, pressed(game.cardView === id))));

function cardBody({ r, off }, showPicture, query) {
  if (!r) return where("This card is missing from the PDF.");
  const picture = () => [off.length > 0 && where(`Not carried: ${off.join(", ")}`), keptPictures(r)];
  return [showPicture ? picture() : operativeBody(r.text, { off, query }), !r.text && seePage(r), pageButton(r)];
}

function cardWindow(c, unit, query) {
  const { op, r, key, wounds } = unit, close = () => toggleCard(c.side, key);
  const hasPicture = Boolean(r?.areas && r.local) && !query, showPicture = hasPicture && game.cardView === "picture";
  return el("aside", {
    className: "card-window", role: "dialog", ariaLabel: op, onkeydown: e => { if (e.key === "Escape") close(); },
  },
  el("div", { className: "card-head" },
    el("h3", {}, unitName(unit, query)), button("✕", close, { ariaLabel: `Close ${op}` }),
    hasPicture && viewButtons(),
    woundSteps(c, unit), wounds?.state === "injured" && el("p", { className: "warning", textContent: INJURED }),
    r?.text && !showPicture && statLine(readOperative(r.text).stats)),
  el("div", { className: "card-body" }, cardBody(unit, showPicture, query)));
}

export function withCard(c, shown, names, query) {
  if (!shown) return names;
  return el("div", { className: "with-card" }, el("div", { className: "names" }, names), cardWindow(c, shown, query));
}
