// Starts the app and switches between its views.
import { addBooks, addFolderFiles, canRememberFolder, checkFolder, chooseFolder, contentOf, docLabel, dropBook, editBook, folderName, library, onChange, start } from "./library.js";
import { refreshGame } from "./game-view.js";
import { refreshSearch } from "./search-view.js";
import { $, applyTheme, el } from "./ui.js";
import "./games.js";

const VIEWS = ["game", "all", "books", "admin"];
async function route() {
  const view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "game";
  if (view === "admin") (await import("./admin.js")).show();
  for (const v of VIEWS) $(v).hidden = v !== view;
  for (const link of document.querySelectorAll("nav a")) link.ariaCurrent = link.hash === `#${view}` ? "page" : null;
  document.body.dataset.view = view;
}
addEventListener("hashchange", route);

const bookRow = b => {
  const row = el("li", {}, el("span", {}, docLabel(b), el("small", { className: "where", textContent: contentOf(b) })), el("span", { className: "row" },
    el("button", { type: "button", className: "plain", textContent: "Edit", ariaLabel: `Edit ${docLabel(b)}`, onclick: () => row.replaceWith(bookForm(b)) }),
    el("button", { type: "button", className: "plain", textContent: "Remove", ariaLabel: `Remove ${docLabel(b)}`, onclick: () => { if (confirm(`Remove ${docLabel(b)} from this device?`)) dropBook(b.id); } })));
  return row;
};
function bookForm(b) {
  const kinds = [["Team rules", "Team"], ["Rules", "Other rules"]]; if (!kinds.some(k => k[0] === b.type)) kinds.push([b.type, b.type]);
  const name = el("input", { value: b.name, required: true }), type = el("select", {}, kinds.map(([value, textContent]) => el("option", { value, textContent, selected: value === b.type })));
  const form = el("form", { onsubmit: async e => {
    e.preventDefault(); const save = e.submitter; save.disabled = true;
    try { await editBook(b.id, { name: name.value.trim(), type: type.value }); bookStatus("Saved."); } catch (error) { console.warn(error); bookStatus(error.message); save.disabled = false; }
  } }, el("label", {}, "Name", name), el("label", {}, "Kind", type), el("div", { className: "row" }, el("button", { textContent: "Save" }), el("button", { type: "button", className: "plain", textContent: "Cancel", onclick: refreshBooks })));
  setTimeout(() => name.focus());
  return el("li", {}, form);
}
function refreshBooks() {
  $("bookCount").textContent = library.books.length ? `${library.books.length} on this device` : "None added yet";
  $("bookList").replaceChildren(...[...library.books].sort((a, b) => a.name.localeCompare(b.name)).map(bookRow));
}
onChange(() => { applyTheme(library.shared.theme); refreshBooks(); refreshSearch(); refreshGame(); });

const bookStatus = text => $("bookStatus").textContent = text;
$("pdfFiles").onchange = async e => { await addBooks(e.target.files, bookStatus); e.target.value = ""; };
$("pdfFolder").onchange = async e => { await addFolderFiles(e.target.files, bookStatus); e.target.value = ""; };

async function showFolder() {
  const name = await folderName();
  $("chooseFolder").hidden = !canRememberFolder; $("folderFallback").hidden = canRememberFolder;
  $("chooseFolder").textContent = name ? "Choose another folder" : "Choose your PDF folder";
  $("checkFolder").hidden = $("folderInfo").hidden = !name;
  $("folderInfo").textContent = name ? `Folder: ${name}. New and changed PDFs are read when you open the app, if the browser still allows it. Otherwise press the check button.` : "";
}
const folderButton = action => async () => {
  try { await action(bookStatus); } catch (error) { console.warn(error); bookStatus("The folder could not be read. Choose it again."); }
  showFolder();
};
$("chooseFolder").onclick = folderButton(chooseFolder);
$("checkFolder").onclick = folderButton(checkFolder);
showFolder().catch(console.warn);
route();
start(text => { $("notice").textContent = text; $("notice").hidden = !text; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
