// A table that scrolls sideways when it is wider than the screen.
import { el } from "./dom.js";

// columns: [["Heading", row => value]]. The first column names the row.
export function table(columns, rows, caption) {
  const cell = (row, [, value], i) => el(i ? "td" : "th", i ? {} : { scope: "row" }, value(row));
  return el("div", { className: "table", tabIndex: 0, role: "region", ariaLabel: caption }, el("table", {},
    el("thead", {}, el("tr", {}, columns.map(([name]) => el("th", { textContent: name, scope: "col" })))),
    el("tbody", {}, rows.map(row => el("tr", {}, columns.map((column, i) => cell(row, column, i)))))));
}
