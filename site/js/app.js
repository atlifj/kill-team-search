// Starts the app and switches between its screens.
import { onChange } from "./data/library.js";
import { readLook } from "./data/settings.js";
import { start } from "./data/start.js";
import { refreshBooks } from "./screens/books/book-list.js";
import "./screens/books/books-screen.js";
import { refreshGame } from "./screens/game/game-screen.js";
import "./screens/games/end-window.js";
import "./screens/games/games-window.js";
import { refreshSearch } from "./screens/search/search-screen.js";
import { showSettings } from "./screens/settings/settings-screen.js";
import "./ui/dialogs.js";
import { $ } from "./ui/dom.js";
import { applyLook } from "./ui/look.js";

const SCREENS = ["game", "all", "books", "settings"];

function route() {
  const wanted = location.hash.slice(1), screen = SCREENS.includes(wanted) ? wanted : "game";
  applyLook(readLook());
  if (screen === "settings") showSettings();
  for (const id of SCREENS) $(id).hidden = id !== screen;
  for (const link of document.querySelectorAll("nav a")) link.ariaCurrent = link.hash === `#${screen}` ? "page" : null;
  document.body.dataset.view = screen;
}

function notice(text) {
  $("notice").textContent = text;
  $("notice").hidden = !text;
}

addEventListener("hashchange", route);
onChange(() => { refreshBooks(); refreshSearch(); refreshGame(); });
route();
start(notice);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
