// Rulebooks on this device. The PDF and its text never leave the browser.
const FOLDER = "chosen-folder";
let opening;

const open = () => opening ??= new Promise((resolve, reject) => {
  const request = indexedDB.open("rules-search", 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore("books", { keyPath: "id" }); // parsed text
    request.result.createObjectStore("files");                    // the PDF itself
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => { opening = null; reject(request.error); };
});

async function run(mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["books", "files"], mode);
    const request = action(tx.objectStore("books"), tx.objectStore("files"));
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const allBooks = () => run("readonly", books => books.getAll());
export const getFile = id => run("readonly", (_, files) => files.get(id));
export const saveBook = (book, file) =>
  run("readwrite", (books, files) => { books.put(book); files.put(file, book.id); });
export const removeBook = id => run("readwrite", (books, files) => { books.delete(id); files.delete(id); });

// Only a pointer to the folder the user chose, kept by the browser.
export const getFolder = () => getFile(FOLDER);
export const saveFolder = folder => run("readwrite", (_, files) => { files.put(folder, FOLDER); });
