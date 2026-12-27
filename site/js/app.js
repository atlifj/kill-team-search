// Starts the app and switches between its screens.
import { onChange } from "./data/library.js";
import { readLook } from "./data/settings.js";
import { start } from "./data/start.js";
import { refreshBooks } from "./screens/books/book-list.js";
import "./screens/books/books-screen.js";
import { refreshGame, resetGameScreen, showGame } from "./screens/game/game-screen.js";
import "./screens/games/backup.js";
import "./screens/games/end-window.js";
import "./screens/games/games-window.js";
import { onReplaced } from "./screens/games/replaced.js";
import { forgetNerd, showFinished, showNerd } from "./screens/nerd/nerd-screen.js";
import { refreshSearch } from "./screens/search/search-screen.js";
import { showSettings } from "./screens/settings/settings-screen.js";
import "./ui/dialogs.js";
import { $ } from "./ui/dom.js";
import { applyLook } from "./ui/look.js";

const SCREENS = ["game", "nerd", "all", "books", "settings", "guide"];
const PLACES = { about: "guide" }; // a part of a screen with its own address
const ON_SHOW = { game: showGame, nerd: showNerd, all: refreshSearch, settings: showSettings };

function route() {
  const wanted = location.hash.slice(1), name = PLACES[wanted] || wanted;
  const screen = SCREENS.includes(name) ? name : "game";
  applyLook(readLook());
  for (const id of SCREENS) $(id).hidden = id !== screen;
  for (const link of document.querySelectorAll("nav a")) link.ariaCurrent = link.hash === `#${screen}` ? "page" : null;
  document.body.dataset.view = screen;
  ON_SHOW[screen]?.();
  if (PLACES[wanted]) $(wanted).scrollIntoView(); else if (screen === "guide") scrollTo(0, 0);
}

function notice(text) {
  $("notice").textContent = text;
  $("notice").hidden = !text;
}

addEventListener("hashchange", route);
onReplaced(report => {
  forgetNerd();
  resetGameScreen();
  if (report) showFinished(report);
});
onChange(() => { refreshBooks(); refreshSearch(); refreshGame(); });
route();
start(notice);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
