// "My rulebooks": adding PDFs one by one or from a folder.
import { addFolderFiles, canRememberFolder, checkFolder, chooseFolder, folderName } from "../../data/folder.js";
import { addBooks } from "../../data/import-books.js";
import { $ } from "../../ui/dom.js";
import { bookStatus } from "./book-list.js";

const FOLDER_INFO = "New and changed PDFs are read when you open the app, if the browser still allows it."
  + " Otherwise press the check button.";

async function showFolder() {
  const name = await folderName();
  $("chooseFolder").hidden = !canRememberFolder;
  $("folderFallback").hidden = canRememberFolder;
  $("chooseFolder").textContent = name ? "Choose another folder" : "Choose your PDF folder";
  $("checkFolder").hidden = $("folderInfo").hidden = !name;
  $("folderInfo").textContent = name ? `Folder: ${name}. ${FOLDER_INFO}` : "";
}

const folderButton = action => async () => {
  try { await action(bookStatus); }
  catch (error) { console.warn(error); bookStatus("The folder could not be read. Choose it again."); }
  showFolder();
};
const filePicker = add => async e => { await add(e.target.files, bookStatus); e.target.value = ""; };

$("chooseFolder").onclick = folderButton(chooseFolder);
$("checkFolder").onclick = folderButton(checkFolder);
$("pdfFolder").onchange = filePicker(addFolderFiles);
$("pdfFiles").onchange = filePicker(addBooks);
showFolder().catch(console.warn);
