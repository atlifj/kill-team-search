// Builds site/index.json (names and page numbers only, never rule text).
// Usage: npm run build -- "<folder with PDFs>"   (default: ../KillTeam reglur)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { toReference } from "../site/js/core/books/reference.js";
import { readPdf } from "../site/js/core/pdf/read-pdf.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = process.argv[2] || path.join(root, "..", "KillTeam reglur");
const docs = new Map();

for (const file of fs.readdirSync(dir).filter(f => /\.pdf$/i.test(f)).sort()) {
  const doc = await readPdf(pdfjs, new Uint8Array(fs.readFileSync(path.join(dir, file))), file);
  if (docs.has(doc.id)) console.warn("Duplicate document, last one is used:", file);
  if (!doc.entries.length) console.warn("No entries found:", file);
  docs.set(doc.id, toReference(doc));
  console.log(String(doc.entries.length).padStart(4), doc.name, `(${doc.type})`);
}

const list = [...docs.values()].sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync(path.join(root, "site/index.json"), JSON.stringify({ docs: list }));
console.log(list.length, "documents,", list.reduce((n, d) => n + d.entries.length, 0), "entries");
