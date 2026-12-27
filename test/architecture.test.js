// Keeps the code small and tidy. The rules are explained in CLAUDE.md.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { siteFiles } from "../tools/list-files.js";

const MAX_LINES = 300, MAX_WIDTH = 120;
const LAYERS = ["core", "data", "ui", "panels", "screens", "app.js"]; // each may only use itself and those before it
const read = file => fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const inFolder = folder => fs.readdirSync(folder).map(f => `${folder}/${f}`).filter(f => f.endsWith(".js"));

const appFiles = siteFiles().filter(f => /^(js|css)\//.test(f));
const scripts = appFiles.filter(f => f.endsWith(".js"));
const importsOf = name => [...read(`site/${name}`).matchAll(/(?:from |import |import\()"(\.[^"]+)"/g)]
  .map(m => path.posix.join(path.posix.dirname(name), m[1]));
const layerOf = name => LAYERS.indexOf(name.split("/")[1]);

test("no file is too long and no line is too wide", () => {
  for (const file of [...appFiles.map(f => `site/${f}`), "site/sw.js", ...inFolder("tools"), ...inFolder("test")]) {
    const lines = read(file).split("\n");
    assert.ok(lines.length <= MAX_LINES, `${file} has ${lines.length} lines`);
    if (file === "site/sw.js") continue;
    lines.forEach((line, i) => assert.ok(line.length <= MAX_WIDTH, `${file}:${i + 1} is ${line.length} wide`));
  }
});
test("imports only go down: screens, panels, ui, data, core", () => {
  for (const name of scripts) for (const used of importsOf(name).filter(f => f.startsWith("js/"))) {
    assert.ok(scripts.includes(used), `${name} uses ${used}, which does not exist`);
    assert.ok(layerOf(used) <= layerOf(name), `${name} may not use ${used}`);
  }
});
test("a screen never uses another screen", () => {
  const folderOf = name => path.posix.dirname(name);
  for (const name of scripts.filter(f => f.startsWith("js/screens/"))) {
    for (const used of importsOf(name).filter(f => f.startsWith("js/screens/"))) {
      assert.equal(folderOf(used), folderOf(name), `${name} may not use ${used}`);
    }
  }
});
test("core never touches the screen or the storage", () => {
  for (const name of scripts.filter(f => f.startsWith("js/core/"))) {
    const code = read(`site/${name}`).replace(/\/\/.*$/gm, "").replace(/"(?:[^"\\\n]|\\.)*"/g, "");
    assert.doesNotMatch(code, /\b(document|window|localStorage|indexedDB|fetch)\b/, name);
  }
});
test("no file is left unused", () => {
  const forTools = "js/core/books/reference.js"; // used by tools/build-index.js
  const used = new Set(["js/app.js", forTools, ...scripts.flatMap(importsOf)]);
  assert.deepEqual(scripts.filter(f => !used.has(f)), []);
});
test("every style file is on the page and every file is saved for offline use", () => {
  const styles = [...read("site/index.html").matchAll(/href="(css\/[^"]+)"/g)].map(m => m[1]);
  assert.deepEqual([...styles].sort(), appFiles.filter(f => f.startsWith("css/")));
  const saved = read("site/sw.js").match(/FILES = \[([^\]]*)\]/)[1].match(/"[^"]+"/g).map(f => f.slice(1, -1));
  assert.deepEqual(saved, ["./", ...siteFiles()], "run: npm run files");
});
