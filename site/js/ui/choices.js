// A row of buttons where one is chosen, or several.
import { button, el, pressed } from "./dom.js";

// options: [{ value, text, note, disabled }]. value: the chosen one, or a list when several may be chosen.
export function choices({ id, label, options, value, change }) {
  const isChosen = v => (Array.isArray(value) ? value.includes(v) : value === v);
  const choice = o => {
    const node = button(o.text, () => change(o.value), {
      id: `${id}|${o.value}`, disabled: Boolean(o.disabled), ...pressed(isChosen(o.value)),
    });
    if (o.note) node.append(el("small", { textContent: o.note }));
    return node;
  };
  return el("div", { className: "question" }, label && el("h4", { textContent: label }),
    el("div", { className: "choices", role: "group", ariaLabel: label || id }, options.map(choice)));
}
export const optionsOf = names => Object.entries(names).map(([value, text]) => ({ value, text }));
