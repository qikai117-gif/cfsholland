import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve("public");
const ADDRESS = "Voltastraat 9, Zevenaar, The Netherlands";
const MAP_URL =
  "https://www.google.com/maps?q=Voltastraat%209%2C%20Zevenaar%2C%20The%20Netherlands&output=embed";

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)));
    } else if (/\.(html|xml|txt|json)$/i.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

function normalizeAddressBlocks(text) {
  return text
    .replace(
      /<em>Adres:\s*Voltastraat\s+11<\/em><br\s*\/?><em>6902\s+PT[\s\u00a0]*Zevenaar<\/em>/gi,
      `<em>Adres: ${ADDRESS}</em>`,
    )
    .replace(
      /Voltastraat\s+9<br\s*\/?>[\s\r\n]*6902\s+PT[\s\u00a0]*Zevenaar/gi,
      ADDRESS,
    )
    .replace(
      /Voltastraat\s+9<br\s*\/?>[\s\r\n]*6902\s+PT[\s\u00a0]*ZEVENAAR/gi,
      ADDRESS,
    )
    .replace(/Voltastraat\s+11/gi, ADDRESS)
    .replace(
      /src="https:\/\/www\.google\.com\/maps\/embed\?pb=[^"]*"/gi,
      `src="${MAP_URL}"`,
    )
    .replace(/Voltastraat%2011%2C%206902%20PT%20Zevenaar/gi, "Voltastraat%209%2C%20Zevenaar%2C%20The%20Netherlands");
}

let changed = 0;

for (const file of await walk(ROOT)) {
  const before = await readFile(file, "utf8");
  const after = normalizeAddressBlocks(before);

  if (after !== before) {
    await writeFile(file, after);
    changed += 1;
    console.log(`updated ${path.relative(ROOT, file)}`);
  }
}

console.log(`Address unified in ${changed} file(s).`);
