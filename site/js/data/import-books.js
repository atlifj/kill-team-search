// Adds PDFs to the library. say() shows the player how it goes.
import { booksText, contentOf, docLabel, isTeam, operativesIn } from "../core/books/book-info.js";
import { describeFile, docId, fileNameOf } from "../core/books/book-id.js";
import { pickNew } from "../core/books/new-files.js";
import { PARSER_VERSION } from "../core/pdf/read-pdf.js";
import { getFile } from "./book-store.js";
import { game } from "./game-store.js";
import { dropBook, keepBook, library, refresh } from "./library.js";

const NOT_A_TEAM = "If it is not a team, press Edit and choose Other rules.";
export const isPdf = file => /\.pdf$/i.test(file.name);
export const couldNotRead = failed => (failed.length ? ` Could not read: ${failed.join(", ")}` : "");
export const askToKeep = () => navigator.storage?.persist?.(); // asks the browser not to clear the books

function addedText(added, failed) {
  const few = added.length > 0 && added.length <= 4;
  const list = added.map(b => `${docLabel(b)} (${contentOf(b)})`).join(", ");
  const empty = added.filter(b => isTeam(b) && !operativesIn(b)).map(b => b.name).join(", ");
  const help = empty && ` No operatives were found in ${empty}. ${NOT_A_TEAM}`;
  return (few ? `Added ${list}.` : `${booksText(added.length)} added.`) + help + couldNotRead(failed);
}

// Files the user picked one by one: always read, also when they are here already.
export async function addBooks(files, say) {
  const pdfs = [...files].filter(isPdf), failed = [], added = [];
  if (!pdfs.length) return say("No PDF files were found there.");
  askToKeep();
  for (const [i, file] of pdfs.entries()) {
    say(`Reading ${i + 1} of ${pdfs.length}: ${file.name}`);
    try { added.push(await keepBook(file, file.name)); }
    catch (error) { console.warn(file.name, error); failed.push(file.name); }
  }
  refresh();
  say(addedText(added, failed));
}

// After an update of the app, saved PDFs are read again so the text is up to date.
export async function rereadOldBooks(say) {
  const old = library.books.filter(b => b.version !== PARSER_VERSION);
  for (const [i, book] of old.entries()) {
    say(`Updating your rulebooks: ${i + 1} of ${old.length}`);
    try {
      const read = await keepBook(await getFile(book.id), fileNameOf(book));
      if (read.id !== book.id) await dropBook(book.id); // it was known by a wrong name
    } catch (error) { console.warn(book.name, error); }
  }
  if (old.length) { refresh(); say(""); }
}

// The chosen teams come first, then the core rules, then other teams.
function readingOrder(files) {
  const chosen = [game[game.side].doc, game.mine.doc, game.theirs.doc];
  const turn = f => (chosen.includes(f.id) ? 0 : f.id.endsWith("team-rules") ? 2 : 1);
  return files.map(f => ({ ...f, turn: turn(f) })).sort((a, b) => a.turn - b.turn);
}

async function readAll(files, say) {
  const known = files.map(f => ({ ...f, id: docId(describeFile(f.name)) })), failed = [];
  const fresh = readingOrder(pickNew(known, library.books));
  for (const [i, f] of fresh.entries()) {
    say(`Reading your rulebooks: ${i + 1} of ${fresh.length}. This is only needed once.`);
    try { await keepBook(await f.get(), f.name); } catch (error) { console.warn(f.name, error); failed.push(f.name); }
    if (f.turn < 2 && fresh[i + 1]?.turn !== f.turn || i % 10 === 9) refresh();
  }
  if (fresh.length) { refresh(); say(couldNotRead(failed).trim()); }
  return { read: fresh.length - failed.length, failed };
}

// Reads the PDFs that are new or changed since last time. One folder is read at a time.
// Each file is { name, size, modified, get }, where get() gives the PDF itself.
let reading = Promise.resolve();
export const readNew = (files, say) => reading = reading.catch(() => {}).then(() => readAll(files, say));
