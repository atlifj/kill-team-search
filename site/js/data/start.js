// Fills the library when the app opens.
import { allBooks } from "./book-store.js";
import { readLocalFolder, readSavedFolder } from "./folder.js";
import { rereadOldBooks } from "./import-books.js";
import { fillLibrary } from "./library.js";

const readIndex = async () => (await fetch("index.json").then(r => r.json())).docs;

async function orElse(action, fallback) {
  try { return await action(); } catch (error) { console.warn(error); return fallback; }
}

export async function start(say) {
  fillLibrary(...await Promise.all([orElse(readIndex, []), orElse(allBooks, [])]));
  await rereadOldBooks(say);
  if (!await orElse(() => readLocalFolder(say), false)) await orElse(() => readSavedFolder(say));
}
