// Loaded only when the admin page is opened.
import { library, refresh } from "./library.js";
import { $, THEME, applyTheme, look } from "./ui.js";
import { live, saveTheme, signIn, signedIn } from "./backend.js";

const say = text => $("adminStatus").textContent = text;
async function run(button, action) {
  if (button) button.disabled = true;
  try { say(await action()); } catch (error) { console.warn(error); say(`That did not work: ${error.message}`); }
  if (button) button.disabled = false;
  update();
}

function update() {
  $("signInForm").hidden = signedIn(); $("adminTools").hidden = !signedIn();
}

export function show() {
  for (const key of Object.keys(THEME)) $("themeForm").elements[key].value = look.theme[key];
  say(live ? "" : "Demo mode: changes are saved in this browser only.");
  update();
}

$("signInForm").onsubmit = e => {
  e.preventDefault(); const form = e.target;
  run(e.submitter, async () => { await signIn(form.elements.email.value, form.elements.password.value); form.reset(); return "Signed in."; });
};
$("themeForm").oninput = () => applyTheme(Object.fromEntries(new FormData($("themeForm")))); // live preview
$("themeForm").onsubmit = e => {
  e.preventDefault();
  run(e.submitter, async () => { const theme = Object.fromEntries(new FormData($("themeForm"))); await saveTheme(theme); library.shared.theme = theme; refresh(); return "Look saved."; });
};
$("themeReset").onclick = () => { for (const key of Object.keys(THEME)) $("themeForm").elements[key].value = THEME[key]; applyTheme(THEME); say("Default look shown. Save to keep it."); };
