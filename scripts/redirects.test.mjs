// Checks the redirects of the old site's URLs in the build: the removed camp pages and
// /chi-tiet-trai-he/ (#107), the camp's URLs before /trai-he-pima/, /su-kien-blog/ and the old
// site's `.html` URLs (#143). Each is an instant meta refresh to its target, with noindex and a
// canonical link to the target, and stays out of the sitemap.
// Needs a fresh `npm run build`; skipped when dist/ is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { distSkip as skip, readBuilt } from "./test-lib.mjs";

const REDIRECTS = [
  { from: "trai-he-toan-hoc-2025", to: "/trai-he-pima/2025/" },
  { from: "trai-he-pima-2026", to: "/trai-he-pima/2026/" },
  { from: "chi-tiet-trai-he", to: "/trai-he-pima/2024/" },
  // The old site's empty "Sự kiện & Blog" page, replaced by the blog.
  { from: "su-kien-blog", to: "/blog/" },
  // The camp's pages before it took the name Trại hè PiMA.
  { from: "trai-he-toan-hoc-pima", to: "/trai-he-pima/" },
  ...["2016", "2017", "2018", "2019", "2021", "2023", "2024", "2025", "2026"].map((year) => ({
    from: `trai-he-toan-hoc-pima/${year}`,
    to: `/trai-he-pima/${year}/`,
  })),
];

// The old site's own links end in `.html` (`ve-chung-toi.html`); each published page's file
// redirects to its page in the rebuild, built as a file of the same name.
const HTML_REDIRECTS = [
  { from: "ve-chung-toi.html", to: "/ve-chung-toi/" },
  { from: "khoa-hoc.html", to: "/khoa-hoc/" },
  { from: "lien-he.html", to: "/lien-he/" },
  { from: "trai-he-toan-hoc-pima.html", to: "/trai-he-pima/" },
  { from: "trai-he-toan-hoc-2025.html", to: "/trai-he-pima/2025/" },
  { from: "trai-he-pima-2026.html", to: "/trai-he-pima/2026/" },
  { from: "chi-tiet-trai-he.html", to: "/trai-he-pima/2024/" },
  { from: "su-kien-blog.html", to: "/blog/" },
];

function assertRedirect(html, file, to) {
  assert.ok(html, `dist/${file} missing`);
  assert.match(html, new RegExp(`<meta http-equiv="refresh" content="0;url=${to}"`));
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, new RegExp(`<link rel="canonical" href="https://pimavn\\.com${to}"`));
}

for (const { from, to } of REDIRECTS) {
  test(`/${from}/ redirects to ${to}`, { skip }, () => {
    assertRedirect(readBuilt(`${from}/index.html`), `${from}/index.html`, to);
  });
}

for (const { from, to } of HTML_REDIRECTS) {
  test(`/${from} redirects to ${to}`, { skip }, () => {
    assertRedirect(readBuilt(from), from, to);
  });
}

test("the old site's Webflow-only pages have no file: they answer 404", { skip }, () => {
  for (const page of ["detail_course", "detail_blog-event", "detail_team", "detail_teaching-staff-brief", "style-guide", "401"]) {
    assert.equal(readBuilt(`${page}.html`), "", `dist/${page}.html`);
    assert.equal(readBuilt(`${page}/index.html`), "", `dist/${page}/index.html`);
  }
});

test("no redirected URL is in the sitemap", { skip }, () => {
  const sitemap = readBuilt("sitemap-0.xml");
  assert.ok(sitemap, "dist/sitemap-0.xml missing");
  assert.match(sitemap, /<loc>https:\/\/pimavn\.com\/trai-he-pima\/2024\/<\/loc>/);
  for (const { from } of REDIRECTS) assert.doesNotMatch(sitemap, new RegExp(`pimavn\\.com/${from}/`));
  assert.doesNotMatch(sitemap, /\.html<\/loc>/);
});
