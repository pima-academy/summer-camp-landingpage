// Checks that content gaps never reach the production build.
// Needs a fresh `npm run build`; skipped when dist/ is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, extname, join, relative, sep } from "node:path";
import { builtFile, dist, distSkip as skip, isBuilt } from "./built-site.mjs";
import { root, walk } from "./test-lib.mjs";

const gapPages = join(root, "src/gap-pages");

// Gap page slugs as the dev route serves them: path under src/gap-pages without extension.
const gapSlugs = walk(gapPages)
  .filter((f) => extname(f) === ".astro")
  .map((f) => relative(gapPages, f).slice(0, -".astro".length).replace(/(^|\/)index$/, ""));

test("no built file carries a content gap marker", { skip }, () => {
  const text = walk(dist).filter((f) => /\.(html|css|js|xml)$/.test(f));
  for (const f of text) {
    const body = readFileSync(f, "utf8");
    assert.ok(!body.includes("CONTENT GAP"), `${relative(dist, f)} contains "CONTENT GAP"`);
    assert.ok(!body.includes("data-content-gap"), `${relative(dist, f)} contains data-content-gap`);
  }
});

test("no gap page is built or listed in the sitemap", { skip }, () => {
  const sitemaps = readdirSync(dist).filter((f) => /^sitemap.*\.xml$/.test(f));
  const xml = sitemaps.map((f) => builtFile(`/${f}`)).join("\n");
  for (const slug of gapSlugs) {
    assert.equal(isBuilt(`/${slug}/`), false, `gap page /${slug}/ was built`);
    assert.ok(!xml.includes(`https://pimavn.com/${slug}/`), `sitemap lists gap page /${slug}/`);
  }
});

test("gap pages are only reachable through the dev route", () => {
  const pages = join(root, "src/pages");
  for (const slug of gapSlugs) {
    const name = basename(slug);
    assert.ok(
      !existsSync(join(pages, `${slug}.astro`)) && !existsSync(join(pages, slug, "index.astro")),
      `${name} is both a gap page and a published page`,
    );
  }
});

// Asset files imported by gap pages (or by their sections in src/sections/<gap slug>/) and by
// nothing else under src/.
const gapSections = gapSlugs.map((slug) => join(root, "src/sections", slug) + sep);
const isGapFile = (f) => f.startsWith(gapPages) || gapSections.some((dir) => f.startsWith(dir));
const assetImports = (files) =>
  new Set(
    files.flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/from\s+["'][^"']*\/assets\/[^"']*?([^/"']+)\.\w+["']/g)].map((m) => m[1]),
    ),
  );
const srcFiles = walk(join(root, "src")).filter((f) => /\.(astro|ts|mjs|js)$/.test(f));
const usedOutsideGaps = assetImports(srcFiles.filter((f) => !isGapFile(f)));
const gapOnlyAssets = [...assetImports(srcFiles.filter(isGapFile))].filter(
  (name) => !usedOutsideGaps.has(name),
);

test("the gap-only asset scan finds the detail-course images", () => {
  assert.ok(gapOnlyAssets.includes("blank-avatar"), `expected blank-avatar in ${gapOnlyAssets}`);
});

test("no asset imported only by gap pages is emitted to dist", { skip }, () => {
  // Built names are `<name>.<hash>[_<variant>].<ext>`.
  const leaked = readdirSync(join(dist, "_astro")).filter((f) => gapOnlyAssets.includes(f.split(".")[0]));
  assert.deepEqual(leaked, []);
});
