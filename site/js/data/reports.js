// Reports of finished games, newest first.
import { readLocal, writeLocal } from "./local.js";

let reports = readLocal("reports", []);
export function keepReports(list) {
  writeLocal("reports", list); // an error here must reach the player
  reports = list;
}

export const allReports = () => reports;
export const findReport = id => reports.find(r => r.id === id);
const without = id => reports.filter(r => r.id !== id);
export const keepReport = report => keepReports([report, ...without(report.id)]); // the same game is not counted twice
export const deleteReport = id => keepReports(without(id));
