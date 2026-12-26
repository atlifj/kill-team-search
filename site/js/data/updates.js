// The updates that belong to a rule, from the library as it is now.
import { updateFinder } from "../core/search/updates.js";
import { library } from "./library.js";

let find, from;
export function updatesOf(record) {
  if (from !== library.records) { from = library.records; find = updateFinder(from); }
  return find(record);
}
