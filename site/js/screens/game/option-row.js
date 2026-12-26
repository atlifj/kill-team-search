// A choice with a "Read" button that shows the rule under it.
import { el, plainButton } from "../../ui/dom.js";
import { recordBody } from "../../ui/record.js";
import { save } from "./view.js";

function toggleRule(node, r) {
  const shown = node.ariaExpanded === "true", box = node.parentElement;
  node.ariaExpanded = String(!shown);
  node.textContent = shown ? "Read" : "Hide";
  if (shown) box.lastElementChild.remove();
  else box.append(el("div", { className: "body" }, recordBody(r)));
}

// list: "equipment" or "ploys".
export function optionRow(data, list, r) {
  const change = e => {
    data[list] = e.target.checked ? [...data[list], r.title] : data[list].filter(title => title !== r.title);
    save();
  };
  return el("div", { className: "equipment" },
    el("label", { className: "pick" },
      el("input", { type: "checkbox", checked: data[list].includes(r.title), onchange: change }),
      el("span", { textContent: r.title })),
    r.text && plainButton("Read", e => toggleRule(e.target, r), {
      ariaLabel: `Read ${r.title}`, ariaExpanded: "false",
    }));
}
