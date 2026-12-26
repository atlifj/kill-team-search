// Local test server: npm start -> http://localhost:8123
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = 8123;
const root = fileURLToPath(new URL("../site", import.meta.url));
// Your own PDFs, given only to this computer so the app can read them by itself. Not part of the site.
const books = fileURLToPath(new URL("../../KillTeam reglur", import.meta.url));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".pdf": "application/pdf",
};

const typeOf = file => ({ "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" });
const refuse = (res, code) => res.writeHead(code).end();

function sendFile(res, file) {
  fs.readFile(file, (error, data) => (error ? refuse(res, 404) : res.writeHead(200, typeOf(file)).end(data)));
}

function sendBook(req, res, wanted) {
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || "")) return refuse(res, 403);
  const pdfs = fs.existsSync(books) ? fs.readdirSync(books).filter(f => /\.pdf$/i.test(f)) : [];
  if (wanted === "list.json") {
    const list = pdfs.map(name => ({ name, size: fs.statSync(path.join(books, name)).size }));
    return res.writeHead(200, typeOf(wanted)).end(JSON.stringify(list));
  }
  return pdfs.includes(wanted) ? sendFile(res, path.join(books, wanted)) : refuse(res, 404);
}

http.createServer((req, res) => {
  let name;
  try { name = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return refuse(res, 400); }
  if (name.startsWith("/local/")) return sendBook(req, res, name.slice("/local/".length));
  const file = path.join(root, name.endsWith("/") ? `${name}index.html` : name);
  return file.startsWith(root + path.sep) ? sendFile(res, file) : refuse(res, 403);
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
