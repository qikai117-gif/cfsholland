import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const ORIGIN = "https://www.cfsholland.nl";
const OUT_DIR = path.resolve("public");

const pagePaths = [
  "/",
  "/bedrijven/",
  "/particulieren/",
  "/oprichting-bv/",
  "/vacatures/",
  "/over/",
  "/faqs/",
  "/contact/",
  "/privacyverklaring/",
  "/successfully-sent-the-message/",
];

const extraFiles = [
  "/robots.txt",
  "/sitemap.xml",
  "/post-sitemap1.xml",
  "/page-sitemap1.xml",
  "/category-sitemap1.xml",
  "/sitemaps_xsl.xsl",
];

const fetched = new Set();
const queued = new Set();
const queue = [];
const failures = [];

function enqueue(url, reason = "discovered") {
  const normalized = normalizeUrl(url);
  if (!normalized || queued.has(normalized)) return;
  queued.add(normalized);
  queue.push({ url: normalized, reason });
}

function normalizeUrl(input, base = ORIGIN) {
  if (!input || input.startsWith("data:") || input.startsWith("mailto:") || input.startsWith("tel:")) {
    return null;
  }

  try {
    const url = new URL(input.replace(/&amp;/g, "&"), base);
    if (url.origin !== ORIGIN) return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

function isPageUrl(url) {
  return pagePaths.some((pagePath) => url.pathname === pagePath);
}

function isStaticAssetUrl(url) {
  if (isPageUrl(url)) return true;
  if (extraFiles.includes(url.pathname)) return true;

  const pathname = url.pathname.toLowerCase();
  const hasKnownExtension =
    /\.(avif|bmp|css|eot|gif|ico|jpeg|jpg|js|json|map|mp4|otf|pdf|png|svg|ttf|txt|webm|webp|woff|woff2|xml)$/i.test(
    pathname,
  );

  if (
    pathname.startsWith("/wp-content/") ||
    pathname.startsWith("/wp-includes/")
  ) {
    return hasKnownExtension;
  }

  return hasKnownExtension;
}

function outputPathFor(url) {
  let pathname = decodeURIComponent(url.pathname);

  if (pathname.endsWith("/")) {
    pathname += "index.html";
  } else if (isPageUrl(url) || !path.posix.extname(pathname)) {
    pathname = path.posix.join(pathname, "index.html");
  }

  const safeRelative = pathname
    .replace(/^\/+/, "")
    .split("/")
    .filter((part) => part && part !== "." && part !== "..")
    .join(path.sep);

  return path.join(OUT_DIR, safeRelative || "index.html");
}

function rewriteSameOriginUrls(text) {
  return text
    .replaceAll("https://www.cfsholland.nl", "")
    .replaceAll("http://www.cfsholland.nl", "")
    .replaceAll("https:\\/\\/www.cfsholland.nl", "")
    .replaceAll("http:\\/\\/www.cfsholland.nl", "");
}

function shouldRewriteSameOriginUrls(url, contentType) {
  const pathname = new URL(url).pathname.toLowerCase();
  if (pathname.endsWith(".xml") || pathname.endsWith(".xsl") || pathname.endsWith(".txt")) {
    return false;
  }

  return (
    contentType.includes("html") ||
    contentType.includes("css") ||
    contentType.includes("javascript") ||
    pathname.endsWith(".css") ||
    pathname.endsWith(".js")
  );
}

function extractSrcsetUrls(srcset) {
  return srcset
    .split(",")
    .map((entry) => entry.trim().split(/\s+/)[0])
    .filter(Boolean);
}

function extractUrlsFromText(text, baseUrl, contentType) {
  const urls = new Set();
  const add = (raw) => {
    const normalized = normalizeUrl(raw, baseUrl);
    if (!normalized) return;
    const parsed = new URL(normalized);
    if (isStaticAssetUrl(parsed)) urls.add(normalized);
  };

  const attrRe =
    /\b(?:href|src|poster|data-src|data-lazy-src|data-bg|data-background|data-background-image)=["']([^"']+)["']/gi;
  for (const match of text.matchAll(attrRe)) add(match[1]);

  const srcsetRe = /\b(?:srcset|data-srcset|data-lazy-srcset)=["']([^"']+)["']/gi;
  for (const match of text.matchAll(srcsetRe)) {
    for (const srcsetUrl of extractSrcsetUrls(match[1])) add(srcsetUrl);
  }

  const isScriptLike =
    contentType.includes("javascript") || contentType.includes("json");
  if (!isScriptLike) {
    const cssUrlRe = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi;
    for (const match of text.matchAll(cssUrlRe)) add(match[2]);
  }

  if (contentType.includes("css")) {
    const importRe = /(?:^|[;{}])\s*@import\s+(?:url\()?["']?([^"')\s]+)["']?\)?/gim;
    for (const match of text.matchAll(importRe)) add(match[1]);
  }

  const absoluteRe = /https?:\/\/www\.cfsholland\.nl\/[^\s"'`)<>{}\\]+/gi;
  for (const match of text.matchAll(absoluteRe)) add(match[0]);

  if (contentType.includes("javascript") || contentType.includes("json")) {
    const wpPathRe = /["'`](\/wp-(?:content|includes)\/[^"'`\s)]+)["'`]/gi;
    for (const match of text.matchAll(wpPathRe)) add(match[1]);
  }

  return [...urls];
}

async function fetchWithRetries(url, attempts = 3) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          "user-agent":
            "Mozilla/5.0 (compatible; StaticArchiveBot/1.0; +https://www.cfsholland.nl)",
          accept: "*/*",
        },
        redirect: "follow",
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return response;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
  }

  throw lastError;
}

async function saveText(url, text, contentType) {
  const filePath = outputPathFor(new URL(url));
  const rewritten = shouldRewriteSameOriginUrls(url, contentType)
    ? rewriteSameOriginUrls(text)
    : text;
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, rewritten);

  for (const assetUrl of extractUrlsFromText(text, url, contentType)) {
    enqueue(assetUrl, url);
  }
}

async function saveBinary(url, buffer) {
  const filePath = outputPathFor(new URL(url));
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, buffer);
}

async function trySaveFallback(url, error) {
  const parsed = new URL(url);
  const childCssImagePrefix = "/wp-content/themes/flatsome-child/css/img/";

  if (error.message !== "HTTP 404" || !parsed.pathname.startsWith(childCssImagePrefix)) {
    return false;
  }

  const fallback = new URL(
    `/wp-content/themes/flatsome-child/img/${path.posix.basename(parsed.pathname)}`,
    ORIGIN,
  );

  try {
    const response = await fetchWithRetries(fallback.toString());
    const buffer = Buffer.from(await response.arrayBuffer());
    await saveBinary(url, buffer);
    console.log(`saved ${parsed.pathname} <- fallback ${fallback.pathname}`);
    return true;
  } catch {
    return false;
  }
}

async function crawlOne({ url, reason }) {
  if (fetched.has(url)) return;
  fetched.add(url);

  const parsed = new URL(url);
  if (!isStaticAssetUrl(parsed)) return;

  try {
    const response = await fetchWithRetries(url);
    const contentType = response.headers.get("content-type") || "";

    if (
      contentType.includes("text/") ||
      contentType.includes("javascript") ||
      contentType.includes("json") ||
      contentType.includes("xml") ||
      parsed.pathname.endsWith(".svg")
    ) {
      const text = await response.text();
      await saveText(url, text, contentType);
    } else {
      const buffer = Buffer.from(await response.arrayBuffer());
      await saveBinary(url, buffer);
    }

    console.log(`saved ${parsed.pathname}${parsed.search} <- ${reason}`);
  } catch (error) {
    if (await trySaveFallback(url, error)) return;
    failures.push({ url, reason, error: error.message });
    console.warn(`failed ${url}: ${error.message}`);
  }
}

async function directoryExists(dir) {
  try {
    return (await stat(dir)).isDirectory();
  } catch {
    return false;
  }
}

async function main() {
  if (await directoryExists(OUT_DIR)) {
    await rm(OUT_DIR, { recursive: true, force: true });
  }
  await mkdir(OUT_DIR, { recursive: true });

  for (const pagePath of pagePaths) enqueue(new URL(pagePath, ORIGIN).toString(), "page list");
  for (const extraFile of extraFiles) enqueue(new URL(extraFile, ORIGIN).toString(), "site metadata");

  while (queue.length > 0) {
    await crawlOne(queue.shift());
  }

  const report = {
    origin: ORIGIN,
    pages: pagePaths,
    fetched: fetched.size,
    failures,
    generatedAt: new Date().toISOString(),
  };

  await writeFile(
    path.join(OUT_DIR, "static-archive-report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );

  if (failures.length > 0) {
    console.error(`Completed with ${failures.length} failed request(s). See public/static-archive-report.json.`);
    process.exitCode = 1;
  } else {
    console.log(`Completed successfully. Fetched ${fetched.size} URL(s).`);
  }
}

await main();
