// Files in a folder that are not saved yet, or have changed.
const savedAs = (file, books) => books.find(b => b.id === file.id || b.file && b.file === file.name);

// The newest file wins when two are the same document.
export function pickNew(files, books) {
  const newest = new Map();
  for (const f of files) {
    const other = newest.get(f.id);
    if (!other || (f.modified || 0) > (other.modified || 0)) newest.set(f.id, f);
  }
  return [...newest.values()].filter(f => {
    const book = savedAs(f, books);
    return !book || book.size && book.size !== f.size;
  });
}
