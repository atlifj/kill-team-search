// "Can I shoot?" on the page "Search all". The weapons come from the team that is chosen there.
import { isTeam } from "../../core/books/book-info.js";
import { emptySituation } from "../../core/shoot/boxes.js";
import { weaponsOf } from "../../core/shoot/weapons.js";
import { library } from "../../data/library.js";
import { $, fill, keepFocus } from "../../ui/dom.js";
import { shootPanel } from "../../panels/shoot-panel.js";

const RULES = ["Abilities", "Actions", "Faction rules", "Strategy ploys", "Firefight ploys", "Faction equipment"];
let open = false, situation = emptySituation();
export const isShooting = () => open;
export const toggleShoot = (on = !open) => { open = on; };

function teamOf(id) {
  const doc = library.docs.get(id);
  if (!doc || !isTeam(doc)) return [];
  const own = library.records.filter(r => r.docId === id && !r.whole);
  const operatives = own.filter(r => r.category === "Operatives").map(r => ({ op: r.title, text: r.text, off: [] }));
  return [{ name: doc.name, weapons: weaponsOf(operatives), records: own.filter(r => RULES.includes(r.category)) }];
}

export function drawShoot(doc) {
  $("allShoot").ariaPressed = String(open);
  $("shootBox").hidden = !open;
  if (!open) return;
  const change = next => { situation = next; keepFocus(() => drawShoot(doc)); };
  fill($("shootBox"), shootPanel({ id: "all", situation, teams: teamOf(doc), change }));
}
