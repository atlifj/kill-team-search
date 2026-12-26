// A row that folds out. It remembers whether it was open.
import { el } from "./dom.js";

const open = new Set();
export const forgetFoldOuts = () => open.clear();

// body: a function, so the content is only made when it is needed.
export function foldOut({ id, summary, body, className = "", startOpen = false }) {
  const isOpen = startOpen || open.has(id);
  const box = el("details", { className: `rule ${className}`, open: isOpen }, el("summary", {}, summary));
  const fillOnce = () => { if (box.childElementCount === 1) box.append(el("div", { className: "body" }, body())); };
  if (box.open) fillOnce();
  box.ontoggle = () => {
    if (!box.open) return open.delete(id);
    fillOnce();
    open.add(id);
  };
  return box;
}
