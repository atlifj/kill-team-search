// "Ask the rules": a question in plain words, an answer from Claude and the rules it is built on.
import { askRules, hasKey } from "../../data/ask.js";
import { button, el, plainButton, where } from "../../ui/dom.js";
import { ruleRow, whereText } from "../../ui/record.js";

// One for each place that has the panel. It keeps the question and the answer while the screen is drawn again.
export const newAsk = () => ({ question: "", asked: "", stop: null, answer: null, error: "" });

async function ask(state, docs, draw) {
  const question = state.question.trim();
  if (!question || state.stop) return;
  const stop = new AbortController();
  Object.assign(state, { asked: question, stop, answer: null, error: "" });
  draw();
  try { state.answer = await askRules(question, docs, stop.signal); }
  catch (error) { if (error.name !== "AbortError") { console.warn(error); state.error = error.message; } }
  state.stop = null;
  draw();
}

// The number opens the rule in the list below the answer.
function numberButton(id, n, rule) {
  const show = () => {
    const row = document.getElementById(`${id}|source${n}`), box = row.querySelector("details");
    const scroll = () => row.scrollIntoView({ block: "start" });
    if (box.open) scroll(); else box.addEventListener("toggle", scroll, { once: true });
    box.open = true;
    box.querySelector("summary").focus({ preventScroll: true });
  };
  return button(String(n), show, { className: "cite", ariaLabel: `Rule ${n}: ${rule.title}`, title: rule.title });
}

// The pieces do not follow the lines of the text, so the lines are put together again here.
function answerText(id, { pieces, rules }) {
  const lines = [[]];
  for (const piece of pieces) {
    piece.text.split("\n").forEach((text, i) => { if (i) lines.push([]); lines.at(-1).push(text); });
    lines.findLast(line => line.some(part => part)).push(...piece.rules.map(n => numberButton(id, n, rules[n - 1])));
  }
  return lines.filter(line => line.some(part => part)).map(line => {
    const isItem = /^\s*[-•] /.test(line[0]);
    return el("p", { className: isItem ? "bullet" : "" }, isItem ? line[0].replace(/^\s*[-•] /, "") : line[0],
      line.slice(1));
  });
}

const money = cost => (cost < 0.01 ? "less than $0.01" : `about $${cost.toFixed(2)}`);

function answerView(id, { asked, answer }) {
  const { rules, warning, cost } = answer;
  return [
    el("section", { className: "answer asked" }, el("h3", { textContent: asked }), answerText(id, answer),
      warning && el("p", { textContent: warning })),
    where(`${rules.length ? "Claude can be wrong. The rules below decide."
      : "Claude did not point to any rule, so do not trust this answer. Look it up."} This cost ${money(cost)}.`),
    rules.length > 0 && el("h3", { textContent: "The rules behind the answer" }),
    rules.map((r, i) => el("div", { className: "source", id: `${id}|source${i + 1}` },
      el("b", { textContent: i + 1 }), ruleRow(r, { note: whereText(r), id: `${id}ask` }))),
  ];
}

const noKey = () => [
  el("p", { textContent: "Ask in your own words, in any language. Claude reads your rulebooks, answers and shows "
    + "which rules the answer is built on." }),
  el("p", {}, "It needs your own key from Anthropic. ",
      el("a", { href: "#settings", textContent: "Add it in Settings" }),
    "."),
];

function form(id, state, docs, draw) {
  const box = el("textarea", {
    id: `${id}|question`, rows: 3, value: state.question, maxLength: 1000,
    placeholder: "Can I charge after I fall back?", oninput: () => { state.question = box.value; },
    onkeydown: e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } },
  });
  const go = () => ask(state, docs, draw);
  const names = docs.map(d => d.name).join(" and ");
  return [
    el("label", {}, "Your question", box),
    el("div", { className: "row" }, button("Ask", go, { id: `${id}|ask`, disabled: Boolean(state.stop) }),
      state.stop && plainButton("Stop", () => state.stop?.abort(), { id: `${id}|stop` })),
    where(`Claude reads the core rules${names ? `, ${names}` : ""} and what else fits your question. `
      + "The question and these rules are sent to Anthropic."),
  ];
}

// docs: [{ id, name, who }], the chosen teams. draw: draws the screen again.
export function askPanel({ id, state, docs, draw }) {
  return el("section", { className: "ask" }, el("h3", { textContent: "Ask the rules" }),
    hasKey() ? form(id, state, docs, draw) : noKey(),
    el("div", { role: "status" }, state.stop && el("p", { textContent: "Reading the rules…" }),
      state.error && el("p", { className: "ask-error", textContent: state.error })),
    state.answer && answerView(id, state));
}
