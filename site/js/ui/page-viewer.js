// Shows whole pages of a rulebook.
import { getFile } from "../data/book-store.js";
import { openPdf } from "../data/pdf.js";
import { $, plainButton } from "./dom.js";

const viewer = { pdf: null, page: 1, task: null };

async function drawPage(n) {
  viewer.task?.cancel();
  const page = await viewer.pdf.getPage(n), canvas = $("page"), viewport = page.getViewport({ scale: 2 });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  viewer.page = n;
  $("pageNumber").textContent = `Page ${n} of ${viewer.pdf.numPages}`;
  $("prev").disabled = n <= 1;
  $("next").disabled = n >= viewer.pdf.numPages;
  viewer.task = page.render({ canvasContext: canvas.getContext("2d"), viewport });
  try { await viewer.task.promise; } catch (error) { if (error.name !== "RenderingCancelledException") throw error; }
}

async function showPage(id, n) {
  try {
    viewer.pdf = await openPdf(await getFile(id));
    $("viewer").showModal();
    await drawPage(n);
  } catch (error) {
    console.warn(error);
    $("viewer").close();
    alert("The page could not be opened. Add the rulebook again.");
  }
}
export const pageButton = r => r.local && plainButton(`Open page ${r.page}`, () => showPage(r.docId, r.page));

$("viewer").onclose = () => { viewer.pdf?.destroy(); viewer.pdf = null; };
$("closeViewer").onclick = () => $("viewer").close();
$("prev").onclick = () => drawPage(viewer.page - 1);
$("next").onclick = () => drawPage(viewer.page + 1);
