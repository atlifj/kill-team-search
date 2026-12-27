// All rules the app knows: the public index and the rulebooks on this device.
import { docId } from "../core/books/book-id.js";
import { buildRecords } from "../core/search/search.js";
import { getFile, removeBook, saveBook } from "./book-store.js";
import { readFile } from "./pdf.js";

export const library = { docs: new Map(), books: [], records: [] };
let publicDocs = [], changed = () => {};
export const onChange = action => { changed = action; };

export function refresh() {
  library.records = buildRecords(publicDocs, library.books);
  library.docs = new Map([...publicDocs, ...library.books].map(d => [d.id, d]));
  changed();
}

export function fillLibrary(docs, books) {
  publicDocs = docs;
  library.books = books;
  refresh();
}

const without = id => library.books.filter(b => b.id !== id);

// Reads a PDF and keeps it. custom: the name and kind the user has corrected.
export async function keepBook(file, name, custom = library.books.find(b => b.file === name)?.custom) {
  const book = { ...await readFile(file, name, custom), file: name, size: file.size, ...(custom && { custom }) };
  await saveBook(book, new Blob([file], { type: "application/pdf" }));
  library.books = [...without(book.id), book];
  return book;
}

export async function dropBook(id) {
  await removeBook(id);
  library.books = without(id);
  refresh();
}

// The name and kind come from the file name. Here the user can correct them.
export async function editBook(id, custom) {
  const old = library.books.find(b => b.id === id), next = docId(custom);
  if (!custom.name.trim()) throw Error("Give it a name.");
  if (next !== id && library.books.some(b => b.id === next)) throw Error("There is already a rulebook with that name.");
  const book = await keepBook(await getFile(id), old.file || `${old.name}.pdf`, custom);
  if (book.id !== id) await dropBook(id); else refresh();
}
