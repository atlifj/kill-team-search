// Saved games and reports to a file, and back.
import { backupText, hasBackup, restoreBackup } from "../../data/game-backup.js";
import { $, el } from "../../ui/dom.js";
import { fillGames } from "./games-window.js";

const say = text => { $("gameStatus").textContent = text; };
const count = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

function download(name, text) {
  const href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  el("a", { href, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(href), 60_000);
}

$("saveFile").onclick = () => {
  if (!hasBackup()) return say("There are no saved games yet.");
  download(`kill-team-games-${new Date().toLocaleDateString("sv-SE")}.json`, backupText());
  say("The file is in your downloads. Keep it in a safe place.");
};
$("readFile").onchange = async e => {
  const [file] = e.target.files;
  e.target.value = "";
  if (!file) return;
  try {
    const { games, reports } = restoreBackup(await file.text());
    fillGames();
    say(games + reports ? `Read ${count(games, "game")} and ${count(reports, "report")} from the file.`
      : "Everything in the file is already here.");
  } catch (error) {
    console.warn(error);
    say(error.name === "QuotaExceededError" ? "There is not enough space in the browser." : error.message);
  }
};
