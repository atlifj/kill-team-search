// The left side: my team or the opponent's.
import { SIDES } from "../../core/game/side.js";
import { game, hasTeams } from "../../data/game-store.js";
import { library } from "../../data/library.js";
import { context } from "../../data/teams.js";
import { killsOf } from "../../data/units.js";
import { $, el, fill, keepFocus } from "../../ui/dom.js";
import { play } from "./play.js";
import { setup } from "./setup.js";

const LABELS = { mine: "My team", theirs: "Opponent" };

function fillSideButton(button, side) {
  const { doc: id, step, cp, vp } = game[side], doc = library.docs.get(id);
  const inBar = Boolean(button.closest(".bottom-bar"));
  const kills = !inBar && killsOf(side);
  const killText = kills ? ` · ${kills.out} ${kills.out === 1 ? "kill" : "kills"}` : "";
  const score = doc && step === "play" ? `${cp} CP · ${vp} VP${killText}` : "";
  const label = inBar && score ? score : [LABELS[side], score].filter(Boolean).join(" · ");
  fill(button, el("small", { textContent: label }), el("span", { textContent: doc?.name || "Choose team" }));
  button.ariaPressed = String(game.side === side && (!inBar || $("game").dataset.show === "team"));
}

// The card window fills the space under the search field and the buttons.
function measure() {
  const team = $("team"), head = team.querySelector(".team-head"), bar = team.querySelector(".side-switch");
  if (!head) return;
  team.style.setProperty("--head-h", `${head.offsetHeight + bar.offsetHeight}px`);
  team.style.setProperty("--team-h", `${team.clientHeight}px`);
}
new ResizeObserver(measure).observe($("team"));

// Keeps the chosen button in view when the row of buttons is wider than the screen.
export function showPressed(row) {
  const on = row?.querySelector("[aria-pressed=true]");
  if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - 8;
}

// Everything is drawn again, so the scrolling is put back where it was.
function keepPlace(draw) {
  const team = $("team"), card = () => team.querySelector(".card-window"), old = card();
  const top = team.scrollTop, cardTop = old?.scrollTop;
  keepFocus(draw);
  if (card() && card().ariaLabel === old?.ariaLabel) card().scrollTop = cardTop;
  team.scrollTop = top;
}

const namesOnly = () => el("p", { className: "notice" }, "Only names and page numbers are shown. ",
  el("a", { href: "#books", textContent: "Choose your PDF folder" }), " to read the rules here.");

// For someone who opens the app for the first time.
const welcome = () => el("div", { className: "notice welcome" },
  el("p", {}, "New here? You add your own rulebooks, and the app does the rest. ",
    el("a", { href: "#about", textContent: "Unofficial fan project" }), "."),
  el("a", { className: "button", href: "#guide", textContent: "How to use this app" }));

function drawPane() {
  const c = context(game.side);
  if (c.data.doc && !c.doc && library.docs.size) Object.assign(c.data, { doc: "", step: "team" }); // was removed
  const content = c.doc && c.data.step === "play" ? play(c) : c.doc || c.data.step === "team" ? setup(c) : [];
  const isNew = !c.doc && library.docs.size > 0 && !library.books.length;
  fill($("teamPane"), isNew && welcome(), c.doc && !library.books.length && namesOnly(), content);
  measure();
}

export function renderTeam() {
  for (const side of SIDES) {
    for (const button of document.querySelectorAll(`button[data-side=${side}]`)) fillSideButton(button, side);
  }
  document.querySelector("button[data-show=rules]").ariaPressed = String($("game").dataset.show === "rules");
  $("team").dataset.side = game.side;
  $("endGame").disabled = !hasTeams();
  keepPlace(drawPane);
  showPressed($("teamPane").querySelector(".tabs"));
}
