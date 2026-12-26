// All saved games and reports to a file, and back.
import { makeBackup, merge, readBackup } from "../core/game/backup-file.js";
import { allReports, keepReports } from "./reports.js";
import { keepGames, savedGames } from "./saved-games.js";

export const backupText = () => makeBackup({ games: savedGames(), reports: allReports() });
export const hasBackup = () => savedGames().length + allReports().length > 0;

// Returns how many games and reports were new. Nothing is changed when one of them cannot be saved.
export function restoreBackup(text) {
  const file = readBackup(text), before = savedGames();
  const games = merge(before, file.games), reports = merge(allReports(), file.reports);
  keepGames(games.list);
  try { keepReports(reports.list); } catch (error) { keepGames(before); throw error; }
  return { games: games.added, reports: reports.added };
}
