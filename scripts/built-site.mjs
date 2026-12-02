// The built site, as the tests see it: the only module of scripts/ that knows dist/'s file
// layout, serves it or opens it in a browser. A test names a page by its URL ("/khoa-hoc/",
// "/404.html") and gets either its parsed markup (builtPage) or a Playwright page (pagesInBrowser).
// Used by every scripts/*.test.mjs that needs `npm run build`; scripts/shots.mjs serves its two
// builds with serveDist.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { after } from "node:test";
import { extname, join, normalize, relative, sep } from "node:path";
import { between, buildSkip, linksIn, mainOf, root, sectionNamesOf, sectionOf, walk } from "./test-lib.mjs";

/** The build output, with a trailing separator. */
export const dist = join(root, "dist") + sep;

// ---- Missing or stale --------------------------------------------------------------------------

/** What the build is made from: a change here after the build makes dist/ stale. */
const SOURCES = ["src", "public", "astro.config.mjs"].map((p) => join(root, p));

/** The newest mtime (ms) of a file or of any file under a directory; 0 when missing. */
function newest(path) {
  if (!existsSync(path)) return 0;
  const files = statSync(path).isDirectory() ? walk(path) : [path];
  return Math.max(0, ...files.map((f) => statSync(f).mtimeMs));
}

/**
 * "missing" without dist/index.html, "stale" when a source changed after it was written
 * (a build rewrites it), else "fresh".
 */
export function distState({ dist: dir = dist, sources = SOURCES } = {}) {
  const index = join(dir, "index.html");
  if (!existsSync(index)) return "missing";
  const builtAt = statSync(index).mtimeMs;
  return sources.some((s) => newest(s) > builtAt) ? "stale" : "fresh";
}

const state = distState();

/**
 * `skip` option for every test that needs the build: false when dist/ is fresh, else the reason.
 * In CI a missing or stale build throws instead (buildSkip).
 */
export const distSkip = buildSkip(
  state === "fresh",
  state === "missing"
    ? "dist/ missing: run `npm run build` first"
    : "dist/ is older than src/, public/ or astro.config.mjs: run `npm run build` first",
);

// ---- URL and file ------------------------------------------------------------------------------

/** The file under dist/ that serves `url` ("/khoa-hoc/" → "khoa-hoc/index.html"). */
export function fileOf(url) {
  if (!url.startsWith("/")) throw new Error(`${url}: a URL starts with /`);
  const path = decodeURIComponent(url.replace(/[?#].*$/, ""));
  // An absolute path normalises inside "/", so "/../x" stays in dist/.
  return normalize(path.endsWith("/") ? path + "index.html" : path).slice(1).split(sep).join("/");
}

/** The URL a file under dist/ is served at ("khoa-hoc/index.html" → "/khoa-hoc/"). */
export const urlOf = (file) => "/" + file.split(sep).join("/").replace(/(^|\/)index\.html$/, "$1");

/** Whether the build (dist/, or another build output `dir`) has a file for `url`. */
export function isBuilt(url, dir = dist) {
  const file = join(dir, fileOf(url));
  return existsSync(file) && statSync(file).isFile();
}

/** The text of the built file for `url` (a page, the sitemap…); throws when it was not built. */
export function builtFile(url) {
  if (!isBuilt(url)) throw new Error(`${url} is not built (dist/${fileOf(url)})`);
  return readFileSync(join(dist, fileOf(url)), "utf8");
}

/** The bytes of the built file for `url` (an image, a font…); throws when it was not built. */
export function builtBytes(url) {
  if (!isBuilt(url)) throw new Error(`${url} is not built (dist/${fileOf(url)})`);
  return readFileSync(join(dist, fileOf(url)));
}

/** Every built .html file as its URL, redirects included. */
export const builtUrls = () =>
  walk(dist)
    .filter((f) => f.endsWith(".html"))
    .map((f) => urlOf(relative(dist, f)))
    .sort();

/** The site's pages: the sitemap's URLs (no redirects, no drafts) and "/404.html". */
export const publishedPages = () => [
  ...[...builtFile("/sitemap-0.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname),
  "/404.html",
];

// ---- The parsed page ---------------------------------------------------------------------------

/**
 * A built page by its URL, as markup: the whole `html`, its `head`, `header`, `footer` and the
 * inside of `main`; `section(name)` is one section's element, `sectionNames()` the sections of
 * <main> in order, `links()` its links as `{ tag, href, text }`. Throws when the page was not built.
 */
export function builtPage(url) {
  const html = builtFile(url);
  const main = mainOf(html);
  return {
    url,
    html,
    head: between(html, "<head", "</head>"),
    header: between(html, "<header", "</header>"),
    footer: between(html, "<footer", "</footer>"),
    main,
    section: (name) => sectionOf(html, name),
    sectionNames: () => sectionNamesOf(main),
    links: () => linksIn(html),
  };
}

// ---- Serving and browsing ----------------------------------------------------------------------

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

/**
 * Serves dist/ (or another build output `dir`, as `npm run shots` does for its base ref) on
 * 127.0.0.1; a directory serves its index.html. Resolves to its origin and close().
 */
export async function serveDist(dir = dist) {
  const base = dir.endsWith(sep) ? dir : dir + sep;
  const server = createServer((req, res) => {
    let path = normalize(join(base, decodeURIComponent(new URL(req.url, "http://x").pathname)));
    if (!path.startsWith(base) && path !== base.slice(0, -1)) path = "";
    if (path && existsSync(path) && statSync(path).isDirectory()) path = join(path, "index.html");
    if (!path || !existsSync(path)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(path).toLowerCase()] ?? "application/octet-stream" });
    createReadStream(path).pipe(res);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

/**
 * Call once at the top of a test file. Returns `open(url, options)`, which opens a built page in
 * headless Chromium, in a context of its own, and resolves to the Playwright page once it loaded.
 * The server and the browser start on the first `open` and close after the file's tests.
 *
 * Options: `width` (required), `height` (900), `motion` ("reduce"; "no-preference" for a test of
 * motion), `touch` (false), `javaScript` (true), `offline` (true: every request not to the local
 * server is aborted), `loadImages` (false: true scrolls through the page once so lazy images
 * load, then back to the top), `setup(page)` (runs before the page loads and after the offline
 * rule, so a route it adds wins: mock an endpoint, install a clock). Fails unless the page answers
 * 200.
 */
export function pagesInBrowser() {
  let started;
  after(async () => {
    if (!started) return;
    const { server, browser } = await started;
    await browser.close();
    server.close();
  });
  return async function open(
    url,
    { width, height = 900, motion = "reduce", touch = false, javaScript = true, offline = true, loadImages = false, setup } = {},
  ) {
    if (!width) throw new Error(`open(${url}): width is required`);
    started ??= (async () => {
      const { chromium } = await import("playwright");
      const [server, browser] = await Promise.all([serveDist(), chromium.launch()]);
      return { server, browser };
    })();
    const { server, browser } = await started;
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: motion,
      hasTouch: touch,
      javaScriptEnabled: javaScript,
    });
    const page = await context.newPage();
    if (offline) {
      await page.route("**/*", (route) =>
        route.request().url().startsWith(`${server.origin}/`) ? route.continue() : route.abort(),
      );
    }
    await setup?.(page);
    const response = await page.goto(server.origin + url, { waitUntil: "load" });
    if (response.status() !== 200) {
      await context.close();
      throw new Error(`${url} answered ${response.status()} (dist/${fileOf(url)})`);
    }
    if (loadImages) {
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => requestAnimationFrame(r));
        }
        window.scrollTo(0, 0);
      });
    }
    return page;
  };
}
