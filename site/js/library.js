// All rules the app knows: the public index and the rulebooks on this device.
import { buildRecords, pickNew } from "./data.js";
import { lastKnown, loadShared } from "./backend.js";
import { allBooks, getFile, getFolder, removeBook, saveBook, saveFolder } from "./store.js";
import { readFile } from "./pdf.js";
import { PARSER_VERSION, describeFile, docId } from "./parser.js";
import { game } from "./game-state.js";

export const library = { shared: { theme: {} }, docs: new Map(), books: [], records: [] };
let publicDocs = [], changed = () => {};
export const onChange = action => { changed = action; };
export const docLabel = d => d.type === "Team rules" ? d.name : `${d.name}: ${d.type}`;

export function refresh() {
  const references = new Map(publicDocs.map(d => [d.id, d]));
  library.records = buildRecords([...references.values()], library.books);
  library.docs = new Map([...references.values(), ...library.books].map(d => [d.id, d]));
  changed();
}
export async function reloadShared() { library.shared = await loadShared(); refresh(); }

async function save(file, name, custom = library.books.find(b => b.file === name)?.custom) {
  const book = { ...await readFile(file, name, custom), file: name, size: file.size, ...(custom && { custom }) };
  await saveBook(book, new Blob([file], { type: "application/pdf" }));
  library.books = [...library.books.filter(b => b.id !== book.id), book];
  return book;
}
const count = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
export const operativesIn = b => b.entries.filter(e => e.category === "Operatives").length;
export const contentOf = b => b.type === "Team rules" ? `Team, ${count(operativesIn(b), "operative")}` : `Rules, ${b.entries.length ? count(b.entries.length, "rule") : `${count(b.pages.length, "page")} of text`}`;
// The name and kind come from the file name. Here the user can correct them.
export async function editBook(id, custom) {
  const old = library.books.find(b => b.id === id), next = docId(custom);
  if (!custom.name.trim()) throw Error("Give it a name.");
  if (next !== id && library.books.some(b => b.id === next)) throw Error("There is already a rulebook with that name.");
  const book = await save(await getFile(id), old.file || `${old.name}.pdf`, custom);
  if (book.id !== id) { await removeBook(id); library.books = library.books.filter(b => b.id !== id); }
  refresh();
}
export async function addBooks(files, say) {
  const pdfs = [...files].filter(f => /\.pdf$/i.test(f.name)), failed = [], added = [];
  if (!pdfs.length) return say("No PDF files were found there.");
  navigator.storage?.persist?.(); // asks the browser not to clear the books
  for (const [i, file] of pdfs.entries()) {
    say(`Reading ${i + 1} of ${pdfs.length}: ${file.name}`);
    try { added.push(await save(file, file.name)); } catch (error) { console.warn(file.name, error); failed.push(file.name); }
  }
  refresh();
  const empty = added.filter(b => b.type === "Team rules" && !operativesIn(b)).map(b => b.name);
  say((added.length > 0 && added.length <= 4 ? `Added ${added.map(b => `${docLabel(b)} (${contentOf(b)})`).join(", ")}.` : `${count(added.length, "rulebook")} added.`)
    + (empty.length ? ` No operatives were found in ${empty.join(", ")}. If it is not a team, press Edit and choose Other rules.` : "") + (failed.length ? ` Could not read: ${failed.join(", ")}` : ""));
}
export async function dropBook(id) { await removeBook(id); library.books = library.books.filter(b => b.id !== id); refresh(); }

// After an update of the app, saved PDFs are read again so the text is up to date.
export async function rereadOldBooks(say) {
  const old = library.books.filter(b => b.version !== PARSER_VERSION);
  for (const [i, book] of old.entries()) {
    say(`Updating your rulebooks: ${i + 1} of ${old.length}`);
    const known = { "Core Rules|Lite rules": "lite_rules", "Core Rules|Update log": "core_rules_update_log", "Approved Ops|Update log": "approved_ops_update_log", "Approved Ops|Tournament companion": "tournament_companion", "Universal Equipment|Equipment": "universal_equipment" };
    try { await save(await getFile(book.id), book.file || `${known[`${book.name}|${book.type}`] || book.name.replace(/ /g, "_")}.pdf`); } catch (error) { console.warn(book.name, error); }
  }
  if (old.length) { refresh(); say(""); }
}
// Reads the PDFs that are new or changed since last time. The chosen teams and core rules come first.
// Each file is { name, size, modified, get }, where get() gives the PDF itself. One folder is read at a time.
let reading = Promise.resolve();
const readNew = (files, say) => reading = reading.catch(() => {}).then(async () => {
  const chosen = [game[game.side].doc, game.mine.doc, game.theirs.doc], failed = [];
  const fresh = pickNew(files.map(f => ({ ...f, id: docId(describeFile(f.name)) })), library.books)
    .map(f => ({ ...f, first: chosen.includes(f.id) ? 0 : f.id.endsWith("team-rules") ? 2 : 1 })).sort((a, b) => a.first - b.first);
  for (const [i, f] of fresh.entries()) {
    say(`Reading your rulebooks: ${i + 1} of ${fresh.length}. This is only needed once.`);
    try { await save(await f.get(), f.name); } catch (error) { console.warn(f.name, error); failed.push(f.name); }
    if (f.first < 2 && fresh[i + 1]?.first !== f.first || i % 10 === 9) refresh();
  }
  if (fresh.length) { refresh(); say(failed.length ? `Could not read: ${failed.join(", ")}` : ""); }
  return { read: fresh.length - failed.length, failed };
});
// On your own computer (npm start) the app reads the folder "KillTeam reglur" by itself.
async function readLocalFolder(say) {
  if (!["localhost", "127.0.0.1"].includes(location.hostname)) return false;
  const answer = await fetch("/local/list.json"); if (!answer.ok) return false;
  const files = await answer.json();
  await readNew(files.map(f => ({ ...f, get: async () => { const r = await fetch(`/local/${encodeURIComponent(f.name)}`); if (!r.ok) throw Error(r.status); return r.blob(); } })), say);
  return files.length > 0;
}

// --- The folder the user has chosen. The browser remembers it and asks for permission. ---
export const canRememberFolder = "showDirectoryPicker" in globalThis;
const fromFile = f => ({ name: f.name, size: f.size, modified: f.lastModified, get: async () => f });
async function pdfsIn(folder) {
  const found = [];
  for await (const item of folder.values()) {
    if (item.kind === "directory") found.push(...await pdfsIn(item));
    else if (/\.pdf$/i.test(item.name)) found.push(fromFile(await item.getFile()));
  }
  return found;
}
async function readFolderFiles(files, say) {
  if (!files.length) return say("No PDF files were found in that folder.");
  navigator.storage?.persist?.();
  const { read, failed } = await readNew(files, say);
  say((read ? `${read} ${read === 1 ? "rulebook" : "rulebooks"} read from the folder.` : failed.length ? "" : "Everything in the folder is already here.") + (failed.length ? ` Could not read: ${failed.join(", ")}` : ""));
}
export async function chooseFolder(say) {
  let folder;
  try { folder = await showDirectoryPicker({ id: "rulebooks", mode: "read" }); } catch (error) { if (error.name === "AbortError") return; throw error; }
  await saveFolder(folder);
  await readFolderFiles(await pdfsIn(folder), say);
}
export async function checkFolder(say) {
  const folder = await getFolder(); if (!folder) return;
  if (await folder.requestPermission({ mode: "read" }) !== "granted") return say("The browser was not allowed to open the folder.");
  await readFolderFiles(await pdfsIn(folder), say);
}
// Browsers that cannot remember a folder give its files once.
export const addFolderFiles = (files, say) => readFolderFiles([...files].filter(f => /\.pdf$/i.test(f.name)).map(fromFile), say);
export const folderName = async () => canRememberFolder ? (await getFolder())?.name : undefined;
async function readSavedFolder(say) {
  const folder = canRememberFolder && await getFolder();
  if (folder && await folder.queryPermission({ mode: "read" }) === "granted") await readNew(await pdfsIn(folder), say);
}
export async function start(say) {
  library.shared = lastKnown();
  const [index, saved] = await Promise.allSettled([fetch("index.json").then(r => r.json()), allBooks()]);
  if (index.status === "fulfilled") publicDocs = index.value.docs; else console.warn(index.reason);
  if (saved.status === "fulfilled") library.books = saved.value; else console.warn(saved.reason);
  refresh();
  try { await reloadShared(); } catch (error) { console.warn("Using the last saved copy:", error); }
  await rereadOldBooks(say);
  let local = false;
  try { local = await readLocalFolder(say); } catch (error) { console.warn(error); }
  if (!local) try { await readSavedFolder(say); } catch (error) { console.warn(error); }
}
