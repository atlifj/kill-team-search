// Helpers for building the page. Text is always set as text, never as HTML.
export const $ = id => document.getElementById(id);

const isShown = child => child !== null && child !== undefined && child !== false && child !== "";
const clean = children => children.flat(Infinity).filter(isShown);

export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...clean(children));
  return node;
}
export const fill = (node, ...children) => node.replaceChildren(...clean(children));

export const button = (text, onclick, props = {}) =>
  el("button", { type: "button", ...props, textContent: text, onclick });
export const plainButton = (text, onclick, props) => button(text, onclick, { className: "plain", ...props });
export const pressed = on => ({ ariaPressed: String(Boolean(on)) });

export const where = (text, tag = "p") => el(tag, { className: "where", textContent: text });
export const resultCount = n => `${n} ${n === 1 ? "result" : "results"}`;

// Puts the focus back on the same button after the screen is drawn again.
export function keepFocus(draw) {
  const id = document.activeElement?.id;
  draw();
  if (id && id !== document.activeElement?.id) $(id)?.focus({ preventScroll: true });
}

// Runs an action when any of the elements is pressed.
export function onPress(selector, action) {
  for (const node of document.querySelectorAll(selector)) node.onclick = () => action(node);
}
