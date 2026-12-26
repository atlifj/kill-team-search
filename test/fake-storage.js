// localStorage for the tests. Set full to a key to make saving under it fail.
export function fakeStorage(start = {}) {
  const storage = { memory: new Map(Object.entries(start)), full: "" };
  const value = {
    getItem: key => storage.memory.get(key) ?? null,
    setItem: (key, text) => {
      if (key === storage.full) throw Error("full");
      storage.memory.set(key, text);
    },
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value });
  return storage;
}
