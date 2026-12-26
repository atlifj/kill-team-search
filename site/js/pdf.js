import { readPdf } from "./parser.js";
let loading;
const pdfjs = () => loading ??= import("../vendor/pdf.min.mjs").then(lib => {
  lib.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdf.worker.min.mjs", import.meta.url).href;
  return lib;
});
export async function readFile(file, name = file.name, custom) {
  return readPdf(await pdfjs(), new Uint8Array(await file.arrayBuffer()), name, null, custom);
}
export async function openPdf(blob) {
  return (await pdfjs()).getDocument({ data: new Uint8Array(await blob.arrayBuffer()), verbosity: 0 }).promise;
}
