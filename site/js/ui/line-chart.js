// Lines over time. Point at the chart, or use the arrow keys, to read each place on it.
import { el } from "./dom.js";
import { svg } from "./svg.js";

const HEIGHT = 200, LEFT = 34, RIGHT = 14, TOP = 12, BOTTOM = 26;
const LABEL_WIDTH = 58;
const widthNow = () => Math.max(280, Math.min(1040, innerWidth - 64)); // text keeps its size on a phone

// A round number a little above the highest value, and the lines below it.
function scaleTo(highest) {
  const rough = Math.max(1, highest) / 4, size = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map(n => n * size).find(n => n >= rough));
  const count = Math.max(1, Math.ceil(highest / step));
  return { top: step * count, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
}

const legend = series => el("ul", { className: "legend row" }, series.map(s =>
  el("li", {}, el("i", { className: `key line color-${s.id}` }), el("span", { textContent: s.name }))));

// points: [{ name, about }]. series: [{ id, name, values }], id gives the colour.
export function lineChart({ title, points, series }) {
  const width = widthNow(), { top, ticks } = scaleTo(Math.max(...series.flatMap(s => s.values)));
  const inner = width - LEFT - RIGHT, last = points.length - 1;
  const x = i => LEFT + (last ? inner * i / last : inner / 2);
  const y = value => TOP + (HEIGHT - TOP - BOTTOM) * (1 - value / top);
  const every = Math.ceil(points.length * LABEL_WIDTH / inner);

  const grid = ticks.map(t => [svg("line", { class: "grid", x1: LEFT, x2: width - RIGHT, y1: y(t), y2: y(t) }),
    svg("text", { class: "tick", x: LEFT - 7, y: y(t) + 4, "text-anchor": "end" }, String(t))]);
  const names = points.map((p, i) => (last - i) % every === 0 && svg("text", {
    class: "tick", x: x(i), y: HEIGHT - 6, "text-anchor": i === last && last ? "end" : "middle",
  }, p.name));
  const lines = series.map(s => svg("polyline", {
    class: `data color-${s.id}`, points: s.values.map((v, i) => `${x(i)},${y(v)}`).join(" "),
  }));
  const cross = svg("line", { class: "cross", y1: TOP, y2: HEIGHT - BOTTOM });
  const dots = series.map(s => svg("circle", { class: `dot color-${s.id}`, r: 5 }));

  const readout = el("p", { className: "readout" });
  let place = last;
  function show(i) {
    place = Math.max(0, Math.min(last, i));
    for (const [name, value] of [["x1", x(place)], ["x2", x(place)]]) cross.setAttribute(name, value);
    series.forEach((s, n) => { dots[n].setAttribute("cx", x(place)); dots[n].setAttribute("cy", y(s.values[place])); });
    readout.replaceChildren(el("span", { textContent: points[place].about }), ...series.map(s =>
      el("span", {}, el("i", { className: `key line color-${s.id}` }), el("b", { textContent: s.values[place] }),
        ` ${s.name}`)));
  }
  const drawing = svg("svg", { viewBox: `0 0 ${width} ${HEIGHT}`, role: "img", tabindex: 0,
    "aria-label": `${title}. Use the arrow keys to read it.` }, grid, names, cross, lines, dots);
  const point = e => {
    const box = drawing.getBoundingClientRect(), at = (e.clientX - box.left) / box.width * width;
    show(Math.round((at - LEFT) / inner * last));
  };
  drawing.onpointermove = drawing.onpointerdown = point;
  drawing.onkeydown = e => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    show(place + by);
    readout.ariaLive = "polite";
  };
  show(last);
  return el("figure", { className: "chart" }, el("figcaption", { textContent: title }),
    legend(series), readout, drawing);
}
