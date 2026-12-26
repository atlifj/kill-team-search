// Local test server: npm start -> http://localhost:8123
import http from "http"; import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("../site", import.meta.url));
// Your own PDFs, given only to this computer so the app can read them by itself. Not part of the site.
const books = fileURLToPath(new URL("../../KillTeam reglur", import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2" };
http.createServer((req, res) => {
  let name; try { name = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return res.writeHead(400).end(); }
  if (name.startsWith("/local/")) {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || "")) return res.writeHead(403).end();
    const pdfs = fs.existsSync(books) ? fs.readdirSync(books).filter(f => /\.pdf$/i.test(f)) : [], wanted = name.slice(7);
    if (wanted === "list.json") return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(pdfs.map(f => ({ name: f, size: fs.statSync(path.join(books, f)).size }))));
    if (!pdfs.includes(wanted)) return res.writeHead(404).end("Not found");
    return res.writeHead(200, { "Content-Type": "application/pdf" }).end(fs.readFileSync(path.join(books, wanted)));
  }
  const file = path.join(root, name.endsWith("/") ? name + "index.html" : name);
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  fs.readFile(file, (err, data) => err ? res.writeHead(404).end("Not found")
    : res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(data));
}).listen(8123, "127.0.0.1", () => console.log("http://localhost:8123"));
