// Step 1: which team.
import { isTeam } from "../../core/books/book-info.js";
import { fold } from "../../core/search/query.js";
import { chooseTeam, game, otherSide } from "../../data/game-store.js";
import { library } from "../../data/library.js";
import { el, pressed } from "../../ui/dom.js";
import { goTo, view } from "./view.js";

const TITLE = { mine: "Which team are you playing?", theirs: "Which team is your opponent playing?" };
const TAKEN = { mine: "Opponent's team", theirs: "Your team" };

const teams = () => [...library.docs.values()].filter(isTeam).sort((a, b) => a.name.localeCompare(b.name));

function choose(side, id) {
  view.teamFilter = "";
  if (id !== game[side].doc) chooseTeam(side, id);
  goTo(game[side], "operatives");
}

export function teamStep({ side, data }) {
  const other = game[otherSide(side)].doc, list = el("div", { className: "team-grid" });
  const teamButton = d => el("button", {
    type: "button", ...pressed(d.id === data.doc), onclick: () => choose(side, d.id),
  }, d.name, d.id === other && el("small", { textContent: TAKEN[side] }));
  const fillList = () => {
    const wanted = fold(view.teamFilter);
    list.replaceChildren(...teams().filter(d => fold(d.name).includes(wanted)).map(teamButton));
  };
  fillList();
  const input = el("input", {
    type: "search", placeholder: "Find a team", ariaLabel: "Find a team", value: view.teamFilter,
    oninput: e => { view.teamFilter = e.target.value; fillList(); },
  });
  return [el("h2", { textContent: TITLE[side] }), input, list];
}
