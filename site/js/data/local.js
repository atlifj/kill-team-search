// Small things kept in this browser. Bigger things (PDFs) are in book-store.js.
export function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

// An error here must reach the player when something was meant to be kept.
export const writeLocal = (key, value) => localStorage.setItem(key, JSON.stringify(value));

export function tryWriteLocal(key, value) {
  try { writeLocal(key, value); } catch (error) { console.warn(error); }
}
