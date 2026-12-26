// Builds one HTML file with the whole app inside, to send to a friend.
// It has names and page numbers, never rule text. Usage: npm run share   ->   "Kill Team Search.html"
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { siteFiles } from "./list-files.js";

const root = fileURLToPath(new URL("..", import.meta.url)), site = path.join(root, "site");
const read = name => fs.readFileSync(path.join(site, name), "utf8").replace(/\r\n/g, "\n");
const dataUrl = (type, data) => `data:${type};base64,${Buffer.from(data).toString("base64")}`;

// Stops the build when the code has changed so that a part is not found.
function swap(text, from, to) {
  if (text.split(from).length !== 2) throw Error(`Expected exactly once: ${from}`);
  return text.replace(from, () => to);
}

// What is different without a web server.
const CHANGES = {
  "js/data/start.js": ['fetch("index.json").then(r => r.json())',
    'JSON.parse(document.getElementById("indexData").textContent)'],
  "js/data/pdf.js": ['new URL("../../vendor/pdf.worker.min.mjs", import.meta.url).href',
    'import.meta.resolve("app/vendor/pdf.worker.min.mjs")'],
  "js/app.js": ['if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");', ""],
};

// Browsers do not load modules from files next to a page opened from disk, so each one is put in the import map.
function moduleCode(name) {
  if (name.startsWith("vendor/")) return read(name);
  const code = CHANGES[name] ? swap(read(name), ...CHANGES[name]) : read(name);
  const fullName = (_, start, relative) =>
    `${start}"app/${path.posix.join(path.posix.dirname(name), relative)}"`;
  return code.replace(/(from |import |import\()"(\.[^"]+)"/g, fullName);
}
const imports = Object.fromEntries(siteFiles().filter(name => /\.m?js$/.test(name))
  .map(name => [`app/${name}`, dataUrl("text/javascript", moduleCode(name))]));

const fontUrl = (_, font) => `url(${dataUrl("font/woff2", fs.readFileSync(path.join(site, "fonts", font)))})`;
const style = name => `<style>\n${read(name).replace(/url\(\.\.\/fonts\/([^)]+)\)/g, fontUrl)}</style>`;

const icon = dataUrl("image/svg+xml", read("icon.svg")), index = read("index.json").replace(/</g, "\\u003c");
let html = read("index.html").replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, name) => style(name));
html = swap(html, '<link rel="manifest" href="manifest.json"><link rel="icon" href="icon.svg">',
  `<link rel="icon" href="${icon}">\n<script type="importmap">${JSON.stringify({ imports })}</script>`);
html = swap(html, '<script type="module" src="js/app.js"></script>',
  `<script type="application/json" id="indexData">${index}</script>\n`
  + '<script type="module">import "app/js/app.js";</script>');

fs.writeFileSync(path.join(root, "Kill Team Search.html"), html);
console.log("Kill Team Search.html", (html.length / 1e6).toFixed(1), "MB");
