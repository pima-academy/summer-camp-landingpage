// Checks the redirects of the removed camp pages, /chi-tiet-trai-he/ (#107) and the camp's
// URLs before /trai-he-pima/ in the build: each old URL is an instant meta refresh to its camp archive page, with noindex and a
// canonical link to the target, and stays out of the sitemap.
// Needs a fresh `npm run build`; skipped when dist/ is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { distSkip as skip, readBuilt } from "./test-lib.mjs";

const REDIRECTS = [
  { from: "trai-he-toan-hoc-2025", to: "/trai-he-pima/2025/" },
  { from: "trai-he-pima-2026", to: "/trai-he-pima/2026/" },
  { from: "chi-tiet-trai-he", to: "/trai-he-pima/2024/" },
  // The camp's pages before it took the name Trại hè PiMA.
  { from: "trai-he-toan-hoc-pima", to: "/trai-he-pima/" },
  ...["2016", "2017", "2018", "2019", "2021", "2023", "2024", "2025", "2026"].map((year) => ({
    from: `trai-he-toan-hoc-pima/${year}`,
    to: `/trai-he-pima/${year}/`,
  })),
];

for (const { from, to } of REDIRECTS) {
  test(`/${from}/ redirects to ${to}`, { skip }, () => {
    const html = readBuilt(`${from}/index.html`);
    assert.ok(html, `dist/${from}/index.html missing`);
    assert.match(html, new RegExp(`<meta http-equiv="refresh" content="0;url=${to}"`));
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.match(html, new RegExp(`<link rel="canonical" href="https://pimavn\\.com${to}"`));
  });
}

test("no redirected URL is in the sitemap", { skip }, () => {
  const sitemap = readBuilt("sitemap-0.xml");
  assert.ok(sitemap, "dist/sitemap-0.xml missing");
  assert.match(sitemap, /<loc>https:\/\/pimavn\.com\/trai-he-pima\/2024\/<\/loc>/);
  for (const { from } of REDIRECTS) assert.doesNotMatch(sitemap, new RegExp(`pimavn\\.com/${from}/`));
});
