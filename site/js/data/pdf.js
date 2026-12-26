// Loads pdf.js when a PDF is needed for the first time.
import { readPdf } from "../core/pdf/read-pdf.js";
let loading;

const pdfjs = () => loading ??= import("../../vendor/pdf.min.mjs").then(lib => {
  lib.GlobalWorkerOptions.workerSrc = new URL("../../vendor/pdf.worker.min.mjs", import.meta.url).href;
  return lib;
});
const bytes = async blob => new Uint8Array(await blob.arrayBuffer());

export const readFile = async (file, name = file.name, custom) =>
  readPdf(await pdfjs(), await bytes(file), name, custom);
export const openPdf = async blob =>
  (await pdfjs()).getDocument({ data: await bytes(blob), verbosity: 0 }).promise;
