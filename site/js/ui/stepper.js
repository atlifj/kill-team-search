// − number +
import { button, el } from "./dom.js";

// id keeps the focus on the same button when the screen is drawn again.
export function stepper({ id, label, value, change, max = Infinity, shown = value }) {
  const step = (name, text, by, disabled) => button(text, () => change(value + by), {
    id: `${id}|${name}`, ariaLabel: `${label}: one ${name}`, disabled,
  });
  return el("span", { className: "stepper", role: "group", ariaLabel: label },
    step("less", "−", -1, value <= 0), el("b", { textContent: shown }), step("more", "+", 1, value >= max));
}

// "3 of 6", green when full and red when over.
export const counter = (used, max) => el("span", {
  className: `counter ${used === max ? "full" : used > max ? "over" : ""}`, textContent: `${used} of ${max}`,
});
