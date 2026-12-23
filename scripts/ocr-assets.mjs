// The photo reader runs on the phone, so its files are served from our own site.
import { cpSync, mkdirSync } from "node:fs"
mkdirSync("public/ocr", { recursive: true })
for (const v of ["", "-simd", "-relaxedsimd"]) cpSync(`node_modules/tesseract.js-core/tesseract-core${v}-lstm.wasm.js`, `public/ocr/tesseract-core${v}-lstm.wasm.js`)
cpSync("node_modules/tesseract.js/dist/worker.min.js", "public/ocr/worker.min.js")
cpSync("node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "public/ocr/eng.traineddata.gz")
