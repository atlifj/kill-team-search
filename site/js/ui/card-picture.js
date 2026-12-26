// Draws the printed card itself from the PDF on this device. Press it to see it larger.
import { getFile } from "../data/book-store.js";
import { openPdf } from "../data/pdf.js";
import { button, el } from "./dom.js";
import { ruleText } from "./rule-text.js";

const SCALE = 3;
const newCanvas = (width, height, ariaLabel) => el("canvas", { width, height, role: "img", ariaLabel });

function enlarge(canvas) {
  const { width, height, ariaLabel } = canvas;
  const big = newCanvas(width, height, ariaLabel);
  big.getContext("2d").drawImage(canvas, 0, 0);
  const box = el("dialog", { className: "zoom", ariaLabel, onclick: () => box.close(), onclose: () => box.remove() },
    button("Close"), big);
  document.body.append(box);
  box.showModal();
}

async function drawArea(pdf, { page: n, box: [x0, y0, x1, y1] }, label) {
  const page = await pdf.getPage(n), viewport = page.getViewport({ scale: SCALE }), height = page.view[3];
  const canvas = newCanvas((x1 - x0) * SCALE, (y1 - y0) * SCALE, label);
  const transform = [1, 0, 0, 1, -x0 * SCALE, -(height - y1) * SCALE];
  await page.render({ canvasContext: canvas.getContext("2d"), viewport, transform }).promise;
  return el("button", {
    type: "button", className: "picture", title: "Show larger", onclick: () => enlarge(canvas),
  }, canvas);
}

async function drawInto(box, record) {
  const pdf = await openPdf(await getFile(record.docId));
  try {
    for (const area of record.areas) box.append(await drawArea(pdf, area, `${record.docName}: ${record.title}`));
  } finally { await pdf.destroy(); }
}

// Shows the text instead when the picture cannot be drawn.
export function cardPictures(record) {
  const box = el("div", { className: "pictures" });
  drawInto(box, record).catch(error => { console.warn(error); box.replaceChildren(ruleText(record.text || "")); });
  return box;
}

// The same picture is kept while the card is open, so it is not drawn again on every change.
const drawn = new WeakMap();
export function keptPictures(record) {
  if (!drawn.has(record.areas)) drawn.set(record.areas, cardPictures(record));
  return drawn.get(record.areas);
}
