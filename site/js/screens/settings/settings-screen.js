// "Settings": the name and colours of the app, and the key for "Ask the rules".
import { forgetKey, hasKey, saveKey } from "../../data/ask.js";
import { DEFAULT_LOOK, readLook, saveLook } from "../../data/settings.js";
import { $ } from "../../ui/dom.js";
import { applyLook } from "../../ui/look.js";

const form = $("lookForm"), say = text => { $("settingsStatus").textContent = text; };
const chosen = () => Object.fromEntries(new FormData(form));
const fillForm = look => { for (const key of Object.keys(DEFAULT_LOOK)) form.elements[key].value = look[key]; };

export function showSettings() {
  fillForm(readLook());
  say("");
  showKey();
}

// The key itself is never shown again.
function showKey(text = hasKey() ? "A key is saved." : "") {
  $("apiKey").value = "";
  $("keyRemove").hidden = !hasKey();
  $("keyStatus").textContent = text;
}
$("keyForm").onsubmit = e => {
  e.preventDefault();
  try { saveKey($("apiKey").value); showKey("Saved. You can now use Ask the rules."); }
  catch (error) { $("keyStatus").textContent = error.message; }
};
$("keyRemove").onclick = () => { forgetKey(); showKey("The key is removed from this browser."); };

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
