// "Settings": the name and colours of the app.
import { DEFAULT_LOOK, readLook, saveLook } from "../../data/settings.js";
import { $ } from "../../ui/dom.js";
import { applyLook } from "../../ui/look.js";

const form = $("lookForm"), say = text => { $("settingsStatus").textContent = text; };
const chosen = () => Object.fromEntries(new FormData(form));
const fillForm = look => { for (const key of Object.keys(DEFAULT_LOOK)) form.elements[key].value = look[key]; };

export function showSettings() {
  fillForm(readLook());
  say("");
}

form.oninput = () => applyLook(chosen()); // shows the change right away
form.onsubmit = e => {
  e.preventDefault();
  try { saveLook(chosen()); say("Saved."); }
  catch (error) { console.warn(error); say("It could not be saved. The browser may be out of space."); }
};
$("lookReset").onclick = () => {
  fillForm(DEFAULT_LOOK);
  applyLook(DEFAULT_LOOK);
  say("Press Save to keep the default look.");
};
