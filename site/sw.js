// Newest version when online, saved copy when offline.
const CACHE = "search-v17";
// Made by "npm run files".
const FILES = [
  "./",
  "css/ask.css",
  "css/base.css",
  "css/card.css",
  "css/charts.css",
  "css/counters.css",
  "css/forms.css",
  "css/frame.css",
  "css/game.css",
  "css/guide.css",
  "css/nerd.css",
  "css/results.css",
  "css/rules.css",
  "css/setup.css",
  "css/shoot.css",
  "css/small-screen.css",
  "css/units.css",
  "css/windows.css",
  "fonts/saira-condensed-latin-700-normal.woff2",
  "fonts/source-sans-3-latin-400-normal.woff2",
  "fonts/source-sans-3-latin-600-normal.woff2",
  "icon.svg",
  "index.json",
  "js/app.js",
  "js/core/ask/choose-rules.js",
  "js/core/ask/read-answer.js",
  "js/core/ask/request.js",
  "js/core/books/book-id.js",
  "js/core/books/book-info.js",
  "js/core/books/categories.js",
  "js/core/books/new-files.js",
  "js/core/books/reference.js",
  "js/core/game/backup-file.js",
  "js/core/game/equipment.js",
  "js/core/game/operative-text.js",
  "js/core/game/side.js",
  "js/core/nerd/event-text.js",
  "js/core/nerd/events.js",
  "js/core/nerd/findings.js",
  "js/core/nerd/kill-op.js",
  "js/core/nerd/operatives.js",
  "js/core/nerd/scoring.js",
  "js/core/nerd/stats.js",
  "js/core/nerd/trends.js",
  "js/core/pdf/cards.js",
  "js/core/pdf/lines.js",
  "js/core/pdf/mission-pack.js",
  "js/core/pdf/operatives.js",
  "js/core/pdf/read-page.js",
  "js/core/pdf/read-pdf.js",
  "js/core/pdf/sections.js",
  "js/core/pdf/weapons.js",
  "js/core/roster/check-roster.js",
  "js/core/roster/chosen.js",
  "js/core/roster/names.js",
  "js/core/roster/read-limits.js",
  "js/core/roster/read-roster.js",
  "js/core/roster/selection-items.js",
  "js/core/search/excerpt.js",
  "js/core/search/query.js",
  "js/core/search/search.js",
  "js/core/search/updates.js",
  "js/core/shoot/answer.js",
  "js/core/shoot/boxes.js",
  "js/core/shoot/maps.js",
  "js/core/shoot/related.js",
  "js/core/shoot/weapons.js",
  "js/data/ask.js",
  "js/data/book-store.js",
  "js/data/current-report.js",
  "js/data/folder.js",
  "js/data/game-backup.js",
  "js/data/game-names.js",
  "js/data/game-store.js",
  "js/data/import-books.js",
  "js/data/library.js",
  "js/data/local.js",
  "js/data/nerd-log.js",
  "js/data/pdf.js",
  "js/data/reports.js",
  "js/data/saved-games.js",
  "js/data/settings.js",
  "js/data/start.js",
  "js/data/teams.js",
  "js/data/units.js",
  "js/data/updates.js",
  "js/panels/ask-panel.js",
  "js/panels/shoot-panel.js",
  "js/screens/books/book-list.js",
  "js/screens/books/books-screen.js",
  "js/screens/game/card-window.js",
  "js/screens/game/game-screen.js",
  "js/screens/game/operative-step.js",
  "js/screens/game/option-row.js",
  "js/screens/game/option-steps.js",
  "js/screens/game/play.js",
  "js/screens/game/rule-scopes.js",
  "js/screens/game/rules-panel.js",
  "js/screens/game/score-bar.js",
  "js/screens/game/setup.js",
  "js/screens/game/shoot-teams.js",
  "js/screens/game/team-panel.js",
  "js/screens/game/team-search.js",
  "js/screens/game/team-step.js",
  "js/screens/game/team-tabs.js",
  "js/screens/game/unit-rows.js",
  "js/screens/game/view.js",
  "js/screens/game/weapon-choice.js",
  "js/screens/games/backup.js",
  "js/screens/games/end-window.js",
  "js/screens/games/games-window.js",
  "js/screens/games/replaced.js",
  "js/screens/games/try-save.js",
  "js/screens/nerd/attack-form.js",
  "js/screens/nerd/charts.js",
  "js/screens/nerd/compare-tab.js",
  "js/screens/nerd/compare-tables.js",
  "js/screens/nerd/draft.js",
  "js/screens/nerd/findings-view.js",
  "js/screens/nerd/form-parts.js",
  "js/screens/nerd/log-tab.js",
  "js/screens/nerd/nerd-screen.js",
  "js/screens/nerd/other-forms.js",
  "js/screens/nerd/points-form.js",
  "js/screens/nerd/report-view.js",
  "js/screens/search/ask-box.js",
  "js/screens/search/result-card.js",
  "js/screens/search/search-screen.js",
  "js/screens/search/shoot-box.js",
  "js/screens/settings/settings-screen.js",
  "js/ui/card-picture.js",
  "js/ui/choices.js",
  "js/ui/dialogs.js",
  "js/ui/dom.js",
  "js/ui/fold-out.js",
  "js/ui/line-chart.js",
  "js/ui/look.js",
  "js/ui/page-viewer.js",
  "js/ui/pie-chart.js",
  "js/ui/record.js",
  "js/ui/rule-text.js",
  "js/ui/stepper.js",
  "js/ui/svg.js",
  "js/ui/table.js",
  "js/ui/terms.js",
  "manifest.json",
  "vendor/pdf.min.mjs",
  "vendor/pdf.worker.min.mjs",
];

const isOld = key => key.startsWith("search-") && key !== CACHE;

async function install() {
  await (await caches.open(CACHE)).addAll(FILES);
  await self.skipWaiting();
}
async function activate() {
  await Promise.all((await caches.keys()).filter(isOld).map(key => caches.delete(key)));
  await self.clients.claim();
}
async function answer(event) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(event.request);
    if (fresh.ok) event.waitUntil(cache.put(event.request, fresh.clone()));
    return fresh;
  } catch (error) {
    const saved = await cache.match(event.request, { ignoreSearch: true });
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener("install", event => event.waitUntil(install()));
self.addEventListener("activate", event => event.waitUntil(activate()));
self.addEventListener("fetch", event => {
  const { origin, pathname } = new URL(event.request.url);
  if (event.request.method !== "GET" || origin !== location.origin || pathname.startsWith("/local/")) return;
  event.respondWith(answer(event));
});
