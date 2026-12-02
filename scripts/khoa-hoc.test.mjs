// Checks the built khoa-hoc page (/khoa-hoc/): the opening and the contact section in order, the
// card saying no course is open for enrolment and new ones are coming, no course list, no stale
// address, images only from the Astro pipeline.
// Needs a fresh `npm run build`; skipped when dist/ is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { builtPage, distSkip as skip } from "./built-site.mjs";
import { root } from "./test-lib.mjs";

// Read only when the build is there: builtPage throws on a missing page.
const { html, main, sectionNames } = skip ? {} : builtPage("/khoa-hoc/");

test("khoa-hoc has a specific title, description and canonical", { skip }, () => {
  assert.match(html, /<title>Khóa học Toán ứng dụng - PiMA Academy<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{50,}"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/pimavn\.com\/khoa-hoc\/">/);
});

test("khoa-hoc renders the opening, then the contact section", { skip }, () => {
  const order = [
    'data-section="opening"',
    ">Khóa học</h1>",
    "Khóa học Toán ứng dụng tại PiMA Academy được thiết kế",
    'data-section="contact-section"',
  ].map((s) => main.indexOf(s));
  assert.ok(order.every((i) => i >= 0), `all sections present: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order, "sections in order");
  assert.deepEqual(sectionNames(), ["opening", "contact-section"], "two sections");
});

test("khoa-hoc says no course is open and new ones are coming, with a way to follow", { skip }, () => {
  const card = main.match(/<div[^>]*data-upcoming[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? "";
  assert.match(card, /Khóa học sắp mở/);
  assert.match(card, /chưa mở đăng ký khóa học nào/);
  assert.match(card, /href="https:\/\/www\.facebook\.com\/pima\.academy\.vn"/);
  assert.match(card, /href="#contact-form"/);
  assert.match(main, /id="contact-form"/, "the link's target");
});

test("khoa-hoc has no course list, even in dev", { skip }, () => {
  assert.doesNotMatch(main, /Danh sách các khóa học|No items found|data-section="course-list"/);
  assert.doesNotMatch(readFileSync(join(root, "src/pages/khoa-hoc.astro"), "utf8"), /ContentGap|CourseList/);
});

test("the khoa-hoc page file is only its sections: no class, no w-node id", () => {
  const page = readFileSync(join(root, "src/pages/khoa-hoc.astro"), "utf8").replace(/^---[\s\S]*?\n---\n/, "");
  assert.doesNotMatch(page, /\sclass(:list)?=/);
  assert.doesNotMatch(page, /w-node-/);
});

test("khoa-hoc shows the unified address only", { skip }, () => {
  assert.doesNotMatch(html, /Phường 13/);
  assert.match(html, /35 Văn Chung, Phường Tân Bình/);
});

test("khoa-hoc images all come from the Astro pipeline", { skip }, () => {
  const srcs = [...html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(srcs.length > 0);
  for (const src of srcs) assert.match(src, /^\/_astro\//, src);
  assert.doesNotMatch(html, /["'(]\/?(site|images)\//);
});
