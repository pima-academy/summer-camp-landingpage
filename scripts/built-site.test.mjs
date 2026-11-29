// The one way tests reach the built site (built-site.mjs): URL to file, the stale-build rule,
// the parsed page, the page list and the browser.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { builtPage, distSkip as skip, distState, fileOf, isBuilt, pagesInBrowser, publishedPages, urlOf } from "./built-site.mjs";

test("a URL names its file under dist/, and back", () => {
  for (const [url, file] of [
    ["/", "index.html"],
    ["/khoa-hoc/", "khoa-hoc/index.html"],
    ["/blog/softmax/", "blog/softmax/index.html"],
    ["/404.html", "404.html"],
    ["/khoa-hoc.html", "khoa-hoc.html"],
    ["/sitemap-0.xml", "sitemap-0.xml"],
  ]) {
    assert.equal(fileOf(url), file, url);
    assert.equal(urlOf(file), url, file);
  }
  assert.equal(fileOf("/khoa-hoc/?x=1#top"), "khoa-hoc/index.html", "query and hash dropped");
  assert.throws(() => fileOf("khoa-hoc/index.html"), /starts with \//, "a dist/ path is not a URL");
  assert.equal(fileOf("/../package.json"), "package.json", "never above dist/");
});

/** A dist/ next to its sources, each file's mtime `seconds` after a fixed time. */
function fixture({ built, sources }) {
  const dir = mkdtempSync(join(tmpdir(), "built-site-"));
  const at = (file, seconds) => {
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, "");
    const t = new Date(Date.UTC(2026, 0, 1, 0, 0, seconds));
    utimesSync(file, t, t);
  };
  if (built !== undefined) at(join(dir, "dist/index.html"), built);
  for (const [path, seconds] of Object.entries(sources)) at(join(dir, path), seconds);
  return { dist: join(dir, "dist"), sources: ["src", "public", "astro.config.mjs"].map((p) => join(dir, p)) };
}

test("dist/ is missing, stale when a source changed after the build, else fresh", () => {
  assert.equal(distState(fixture({ sources: { "src/a.astro": 1 } })), "missing");
  assert.equal(distState(fixture({ built: 5, sources: { "src/a.astro": 1, "src/deep/b.ts": 9 } })), "stale");
  assert.equal(distState(fixture({ built: 5, sources: { "public/robots.txt": 9 } })), "stale");
  assert.equal(distState(fixture({ built: 5, sources: { "astro.config.mjs": 9 } })), "stale");
  assert.equal(distState(fixture({ built: 5, sources: { "src/a.astro": 1, "astro.config.mjs": 2 } })), "fresh");
});

// ---- Against the real build --------------------------------------------------------------------

test("builtPage parses a built page by its URL", { skip }, () => {
  const page = builtPage("/khoa-hoc/");
  assert.match(page.html, /^<!DOCTYPE html>/i);
  assert.match(page.head, /^<head[\s>]/);
  assert.match(page.header, /^<header[\s>][\s\S]*<\/header>$/);
  assert.match(page.footer, /^<footer[\s>][\s\S]*<\/footer>$/);
  assert.ok(page.main && !page.main.includes("<main"), "main is the inside of <main>");
  assert.deepEqual(page.sectionNames(), ["opening", "contact-section"]);
  assert.match(page.section("opening"), /^<section\b[^>]*data-section="opening"/);
  assert.ok(page.links().some((l) => l.href === "/" && /^<a\b/.test(l.tag)), "a link home");
});

test("builtPage throws on a page that was not built; isBuilt says which are", { skip }, () => {
  assert.throws(() => builtPage("/no-such-page/"), /not built/);
  assert.equal(isBuilt("/no-such-page/"), false);
  assert.equal(isBuilt("/khoa-hoc/"), true);
});

test("publishedPages are the sitemap's pages and the 404 page, as URLs", { skip }, () => {
  const pages = publishedPages();
  for (const url of ["/", "/khoa-hoc/", "/blog/", "/404.html"]) assert.ok(pages.includes(url), url);
  assert.ok(!pages.includes("/khoa-hoc.html"), "a redirect is not a published page");
  for (const url of pages) assert.ok(isBuilt(url), `${url} is built`);
});

const open = pagesInBrowser();

test("a page opens offline, at the asked width, with motion reduced by default", { skip }, async () => {
  const page = await open("/", { width: 390 });
  assert.equal(await page.evaluate(() => innerWidth), 390);
  assert.equal(await page.evaluate(() => innerHeight), 900);
  assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
  const outside = await page.evaluate(() => fetch("https://example.com/").then(() => "reached", () => "blocked"));
  assert.equal(outside, "blocked");
  await page.context().close();
});

test("setup runs before the page loads, after the offline rule, so it can answer a route", { skip }, async () => {
  const page = await open("/", {
    width: 1440,
    motion: "no-preference",
    setup: (p) => p.route("https://endpoint.test/", (route) => route.fulfill({ body: "mocked", headers: { "access-control-allow-origin": "*" } })),
  });
  assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), false);
  assert.equal(await page.evaluate(() => fetch("https://endpoint.test/").then((r) => r.text())), "mocked");
  await page.context().close();
});

test("opening a page that was not built fails", { skip }, async () => {
  await assert.rejects(open("/no-such-page/", { width: 390 }), /404/);
});
