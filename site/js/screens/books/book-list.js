// The list of rulebooks on this device.
import { contentOf, docLabel } from "../../core/books/book-info.js";
import { dropBook, editBook, library } from "../../data/library.js";
import { $, el, fill, plainButton, where } from "../../ui/dom.js";

export const bookStatus = text => { $("bookStatus").textContent = text; };

function bookRow(book) {
  const label = docLabel(book);
  const remove = () => { if (confirm(`Remove ${label} from this device?`)) dropBook(book.id); };
  const row = el("li", {},
    el("span", {}, label, where(contentOf(book), "small")),
    el("span", { className: "row" },
      plainButton("Edit", () => row.replaceWith(bookForm(book)), { ariaLabel: `Edit ${label}` }),
      plainButton("Remove", remove, { ariaLabel: `Remove ${label}` })));
  return row;
}

function kindsFor(book) {
  const kinds = { "Team rules": "Team", Rules: "Other rules" };
  return Object.entries(kinds[book.type] ? kinds : { ...kinds, [book.type]: book.type });
}

function bookForm(book) {
  const name = el("input", { value: book.name, required: true });
  const type = el("select", {}, kindsFor(book).map(([value, textContent]) =>
    el("option", { value, textContent, selected: value === book.type })));
  const save = async e => {
    e.preventDefault();
    e.submitter.disabled = true;
    try {
      await editBook(book.id, { name: name.value.trim(), type: type.value });
      bookStatus("Saved.");
    } catch (error) {
      console.warn(error);
      bookStatus(error.message);
      e.submitter.disabled = false;
    }
  };
  setTimeout(() => name.focus());
  return el("li", {}, el("form", { onsubmit: save }, el("label", {}, "Name", name), el("label", {}, "Kind", type),
    el("div", { className: "row" }, el("button", { textContent: "Save" }), plainButton("Cancel", refreshBooks))));
}

export function refreshBooks() {
  const books = [...library.books].sort((a, b) => a.name.localeCompare(b.name));
  $("bookCount").textContent = books.length ? `${books.length} on this device` : "None added yet";
  fill($("bookList"), books.map(bookRow));
}
