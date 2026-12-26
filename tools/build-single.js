// Builds one HTML file with the whole app inside, to send to a friend. It has names and page numbers, never rule text.
// Usage: npm run share   ->   "Kill Team Search.html"
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)), site = path.join(root, "site");
const read = name => fs.readFileSync(path.join(site, name), "utf8").replace(/\r\n/g, "\n");
const dataUrl = (type, data) => `data:${type};base64,${Buffer.from(data).toString("base64")}`;
function swap(text, from, to) { if (text.split(from).length !== 2) throw Error(`Expected exactly once: ${from}`); return text.replace(from, () => to); }

// Browsers do not load modules from files next to a page opened from disk, so each one is put in the import map.
const modules = {};
for (const file of fs.readdirSync(path.join(site, "js"))) {
  let code = read(`js/${file}`);
  if (file === "library.js") code = swap(code, 'fetch("index.json").then(r => r.json())', 'JSON.parse(document.getElementById("indexData").textContent)');
  if (file === "pdf.js") code = swap(code, 'new URL("../vendor/pdf.worker.min.mjs", import.meta.url).href', 'import.meta.resolve("app/pdf.worker.min.mjs")');
  if (file === "app.js") code = swap(code, 'if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");', "");
  modules[`app/${file}`] = dataUrl("text/javascript", code.replace(/(from |import\()"\.\.?\/(?:vendor\/)?([^"]+)"/g, '$1"app/$2"'));
}
for (const file of ["pdf.min.mjs", "pdf.worker.min.mjs"]) modules[`app/${file}`] = dataUrl("text/javascript", read(`vendor/${file}`));

const css = read("style.css").replace(/url\((fonts\/[^)]+)\)/g, (_, font) => `url(${dataUrl("font/woff2", fs.readFileSync(path.join(site, font)))})`);
let html = read("index.html");
html = swap(html, '<link rel="manifest" href="manifest.json"><link rel="icon" href="icon.svg">', `<link rel="icon" href="${dataUrl("image/svg+xml", read("icon.svg"))}">`);
html = swap(html, '<link rel="stylesheet" href="style.css">', `<style>\n${css}</style>\n<script type="importmap">${JSON.stringify({ imports: modules })}</script>`);
html = swap(html, '<a href="#admin">Admin</a>', "");
html = swap(html, '<script type="module" src="js/app.js"></script>', `<script type="application/json" id="indexData">${read("index.json").replace(/</g, "\\u003c")}</script>\n<script type="module">import "app/app.js";</script>`);
fs.writeFileSync(path.join(root, "Kill Team Search.html"), html);
console.log("Kill Team Search.html", (html.length / 1e6).toFixed(1), "MB");
