// Writes the list of files the app needs without internet into site/sw.js. Run: npm run files
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../site/", import.meta.url));

export const siteFiles = () => fs.readdirSync(site, { recursive: true, withFileTypes: true })
  .filter(f => f.isFile()).map(f => path.relative(site, path.join(f.parentPath, f.name)).replaceAll("\\", "/"))
  .filter(name => !["sw.js", "index.html"].includes(name)).sort();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const list = ["./", ...siteFiles()].map(name => `  "${name}",\n`).join("");
  const code = fs.readFileSync(`${site}sw.js`, "utf8");
  fs.writeFileSync(`${site}sw.js`, code.replace(/const FILES = \[[^\]]*\];/, () => `const FILES = [\n${list}];`));
}
