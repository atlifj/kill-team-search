// "Ask the rules" on the page "Search all". The team or document that is chosen there is read in full.
import { docLabel, isTeam } from "../../core/books/book-info.js";
import { library } from "../../data/library.js";
import { $, fill, keepFocus } from "../../ui/dom.js";
import { askPanel, newAsk } from "../../panels/ask-panel.js";

const state = newAsk();
let open = false;
export const isAsking = () => open;
export const toggleAsk = (on = !open) => { open = on; };

export function drawAsk() {
  $("allAsk").ariaPressed = String(open);
  $("askBox").hidden = !open;
  if (!open) return;
  const doc = library.docs.get($("doc").value);
  const docs = doc ? [{ id: doc.id, name: docLabel(doc), who: isTeam(doc) ? "The team" : "The document" }] : [];
  fill($("askBox"), askPanel({ id: "all", state, docs, draw: () => keepFocus(drawAsk) }));
}
