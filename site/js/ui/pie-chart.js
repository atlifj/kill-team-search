// A ring in slices. The list beside it holds every number, so colour is never the only sign.
import { el, where } from "./dom.js";
import { svg } from "./svg.js";

const RADIUS = 40, GAP = 1.2; // of 100 around the ring

function slice({ id, name, value }, start, part, only) {
  const length = only ? 100 : Math.max(0.4, part * 100 - GAP);
  return svg("circle", {
    class: `slice color-${id}`, cx: 60, cy: 60, r: RADIUS, pathLength: 100,
    "stroke-dasharray": `${length} ${100 - length}`, "stroke-dashoffset": -start * 100, transform: "rotate(-90 60 60)",
  }, svg("title", {}, `${name}: ${value}`));
}

// parts: [{ id, name, value }]. id gives the colour, in css/charts.css.
export function pieChart({ title, parts, unit }) {
  const shown = parts.filter(p => p.value > 0), all = shown.reduce((sum, p) => sum + p.value, 0);
  let start = 0;
  const slices = shown.map(p => {
    const node = slice(p, start, p.value / all, shown.length === 1);
    start += p.value / all;
    return node;
  });
  const row = p => el("li", {}, el("i", { className: `key color-${p.id}` }), el("span", { textContent: p.name }),
    el("b", { textContent: p.value }), el("small", { textContent: `${Math.round(p.value / all * 100)}%` }));
  return el("figure", { className: "chart pie" }, el("figcaption", { textContent: title }),
    all ? el("div", { className: "pie-body" },
      svg("svg", { viewBox: "0 0 120 120", role: "img", "aria-label": `${title}: ${all} ${unit}` }, slices,
        svg("text", { class: "total", x: 60, y: 62 }, String(all)), svg("text", { class: "unit", x: 60, y: 76 }, unit)),
      el("ul", { className: "legend" }, shown.map(row))) : where("Nothing yet."));
}
