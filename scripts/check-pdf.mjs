import fs from "node:fs";
import { extractPdfPages } from "../src/lib/pdf.js";

const file = process.argv[2];
if (!file) {
  console.error("pakai: node scripts/check-pdf.mjs <file.pdf>");
  process.exit(1);
}

const pages = await extractPdfPages(fs.readFileSync(file));
console.log(`ok: ${pages.length} halaman`);
console.log(pages[0].text.replace(/\s+/g, " ").slice(0, 120));
