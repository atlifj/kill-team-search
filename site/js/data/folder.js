// The folder with the player's PDFs. The browser remembers it and asks for permission.
import { booksText } from "../core/books/book-info.js";
import { getFolder, saveFolder } from "./book-store.js";
import { askToKeep, couldNotRead, isPdf, readNew } from "./import-books.js";

export const canRememberFolder = "showDirectoryPicker" in globalThis;
const fromFile = f => ({ name: f.name, size: f.size, modified: f.lastModified, get: async () => f });

async function pdfsIn(folder) {
  const found = [];
  for await (const item of folder.values()) {
    if (item.kind === "directory") found.push(...await pdfsIn(item));
    else if (isPdf(item)) found.push(fromFile(await item.getFile()));
  }
  return found;
}

async function readFiles(files, say) {
  if (!files.length) return say("No PDF files were found in that folder.");
  askToKeep();
  const { read, failed } = await readNew(files, say);
  const nothingNew = failed.length ? "" : "Everything in the folder is already here.";
  say((read ? `${booksText(read)} read from the folder.` : nothingNew) + couldNotRead(failed));
}

export async function chooseFolder(say) {
  let folder;
  try { folder = await showDirectoryPicker({ id: "rulebooks", mode: "read" }); }
  catch (error) { if (error.name === "AbortError") return; throw error; }
  await saveFolder(folder);
  await readFiles(await pdfsIn(folder), say);
}

export async function checkFolder(say) {
  const folder = await getFolder();
  if (!folder) return;
  const answer = await folder.requestPermission({ mode: "read" });
  if (answer !== "granted") return say("The browser was not allowed to open the folder.");
  await readFiles(await pdfsIn(folder), say);
}

// Browsers that cannot remember a folder give its files once.
export const addFolderFiles = (files, say) => readFiles([...files].filter(isPdf).map(fromFile), say);
export const folderName = async () => (canRememberFolder ? (await getFolder())?.name : undefined);

export async function readSavedFolder(say) {
  const folder = canRememberFolder && await getFolder();
  if (folder && await folder.queryPermission({ mode: "read" }) === "granted") await readNew(await pdfsIn(folder), say);
}

// On your own computer (npm start) the app reads the folder "KillTeam reglur" by itself.
export async function readLocalFolder(say) {
  if (!["localhost", "127.0.0.1"].includes(location.hostname)) return false;
  const answer = await fetch("/local/list.json");
  if (!answer.ok) return false;
  const files = await answer.json();
  const get = async name => {
    const file = await fetch(`/local/${encodeURIComponent(name)}`);
    if (!file.ok) throw Error(file.status);
    return file.blob();
  };
  await readNew(files.map(f => ({ ...f, get: () => get(f.name) })), say);
  return files.length > 0;
}
