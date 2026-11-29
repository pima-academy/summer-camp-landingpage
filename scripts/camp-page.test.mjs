// Checks the built camp overview page, trai-he-pima (#35, redesigned in spec #140).
// Needs a fresh `npm run build`; skipped when dist/ is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { builtPage, distSkip as skip, isBuilt } from "./built-site.mjs";
import { textOf as text } from "./test-lib.mjs";

// Read only when the build is there: builtPage throws on a missing page.
const { html, main, section, sectionNames } = skip ? {} : builtPage("/trai-he-pima/");

const LEAD =
  "Trại hè PiMA là chương trình trại hè học thuật về Toán học và ứng dụng, tổ chức trong 8–10 ngày dưới hình thức học tập và sinh hoạt tập trung, dành cho học sinh THPT trên toàn quốc.";

test("camp overview page is built with its own title, description and canonical URL", { skip }, () => {
  assert.match(html, /<title>Trại hè Toán học và Ứng dụng PiMA - PiMA Academy<\/title>/);
  assert.ok(html.includes(`<meta name="description" content="${LEAD}"`), "the description is the lead");
  assert.match(html, /<link rel="canonical" href="https:\/\/pimavn\.com\/trai-he-pima\/">/);
});

test("camp overview page has the eight sections of spec #140, in order", { skip }, () => {
  assert.deepEqual(sectionNames(), ["opening", "goals", "activities", "selection", "seasons", "testimonials", "partners", "contact-section"]);
});

test("the opening is the page's one dark-green band: h1, the lead once, the camp's four figures", { skip }, () => {
  const opening = section("opening");
  assert.match(opening, /<h1\b[^>]*>Trại hè Toán học và Ứng dụng PiMA<\/h1>/);
  assert.equal(text(main).split(LEAD).length - 1, 1, "the lead appears once on the page");
  const figures = [...opening.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]));
  // The camp seasons and their span are counted from the camp archive, so they grow each year.
  assert.match(figures.shift(), /^\d+ mùa trại hè 2016–20\d\d$/);
  assert.deepEqual(figures, [
    "200+ trại sinh từ 35+ tỉnh thành",
    "50+ dự án nghiên cứu của học sinh",
    "80+ bài giảng Toán cao cấp và ứng dụng",
  ]);
  assert.match(text(opening), /Số liệu tháng 10\/2026\./);
  const darkBands = [...html.matchAll(/<section\b[^>]*>/g)].filter((m) => /data-tone="dark-green"/.test(m[0]));
  assert.equal(darkBands.length, 1, "one dark-green band");
  assert.match(darkBands[0][0], /data-section="opening"/);
});

test("goals and activities follow report ch. 05.1", { skip }, () => {
  assert.match(text(section("goals")), /Trang bị kiến thức Toán cao cấp nền tảng và các mô hình ứng dụng\./);
  assert.match(text(section("goals")), /theo đuổi các ngành học và sự nghiệp trong lĩnh vực STEM/);
  const titles = [...section("activities").matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => text(m[1]));
  assert.deepEqual(titles, [
    "Các buổi học lý thuyết và kỹ năng lập trình",
    "Tham quan công ty công nghệ và tọa đàm với diễn giả khách mời",
    "Làm dự án nghiên cứu theo nhóm",
  ]);
  assert.equal(section("activities").match(/<figcaption\b/g)?.length, 3, "every activity photo has a caption");
});

test("selection gives the two rounds of 2025–2026 and no cost, quota, scholarship or phone", { skip }, () => {
  const s = section("selection");
  const rounds = [...s.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => text(m[1]));
  assert.deepEqual(rounds, ["Vòng đơn", "Vòng phỏng vấn"]);
  assert.match(text(s), /hai mùa trại 2025 và 2026/);
  assert.doesNotMatch(text(s), /tài chính|trên trang của từng mùa trại/);
  // The latest entrance exam: 2026's PDF on Drive.
  assert.match(s, /href="https:\/\/drive\.google\.com\/file\/d\/1ebTtevFUhDbDAbaYGKB0hzrDdYuRxqIy\/view"/);
  assert.match(text(s), /Đề tuyển sinh 2026/);
  assert.doesNotMatch(text(s), /VNĐ|học bổng|chỉ tiêu|\b0\d{2,3}[ .]?\d{3}[ .]?\d{3,4}\b/i);
});

test("seasons list every camp year, 2026 first, each row linking its built camp archive page", { skip }, () => {
  const rows = [...section("seasons").matchAll(/<li\b[^>]*class="row[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  const years = rows.map((r) => text(r).match(/^\d{4}/)?.[0]);
  assert.deepEqual(years, ["2026", "2025", "2024", "2023", "2021", "2019", "2018", "2017", "2016"]);
  for (const [i, r] of rows.entries()) {
    const href = r.match(/<h3\b[^>]*>\s*<a\b[^>]*href="([^"]*)"/)?.[1];
    assert.equal(href, `/trai-he-pima/${years[i]}/`, years[i]);
    assert.ok(isBuilt(href), `${href} is built`);
  }
  assert.match(text(rows[0]), /Toán học trong Trí tuệ Nhân tạo Mathematics in Artificial Intelligence/);
  assert.match(text(rows[1]), /TP\.HCM và Hà Nội/);
  for (const [i, r] of rows.entries()) assert.equal(r.match(/<img\b/g)?.length, 1, `${years[i]}: one poster, or the logo`);
  for (const r of rows.slice(-3)) assert.match(r, /class="poster no-poster"/, "2018 to 2016: no poster, the logo");
  assert.match(text(rows[4]), /Trực tuyến/);
  assert.doesNotMatch(text(section("seasons")), /VIASM|Quốc tế|Khoa học Tự nhiên/, "no venues");
});

test("the overview page carries no row of camp-year links of its own (the seasons list is it)", { skip }, () => {
  assert.doesNotMatch(html, /<nav[^>]*aria-label="Các mùa trại"/);
  assert.doesNotMatch(html, /href="#"/);
});

test("the camp overview page says nowhere, in text or meta, that the camp is free or fully funded", { skip }, () => {
  assert.doesNotMatch(html, /miễn phí|hỗ trợ toàn bộ chi phí/i);
});

test('the camp overview page praises no one as "hàng đầu", in text or meta (spec #131)', { skip }, () => {
  assert.doesNotMatch(html, /hàng đầu/i);
});

test("camp overview page markup carries no Webflow or utility class and no w-node id", { skip }, () => {
  assert.doesNotMatch(main, /id="w-node-/);
  const classes = new Set([...main.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)));
  const webflow = [...classes].filter((c) =>
    /^(w-|layout\d|section_|padding-|container-|margin-|spacer-|heading-style-|text-style-|text-size-|text-block-|icon-embed-|iconify|content-item-|camp-detail-link)/.test(c),
  );
  assert.deepEqual(webflow, []);
});

test("camp overview page images all go through <Image> and none point into site/", { skip }, () => {
  const srcs = [...html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(srcs.length > 10, `images found: ${srcs.length}`);
  for (const s of srcs) assert.match(s, /^\/_astro\//, `${s} is an Astro asset`);
  for (const tag of html.match(/<img[^>]*>/g) ?? []) {
    assert.match(tag, /\swidth="\d+"/, `width on ${tag}`);
    assert.match(tag, /\salt(="[^"]*")?[\s>]/, `alt on ${tag}`);
  }
  assert.doesNotMatch(html, /images\//);
});

test("camp overview page loads no third-party script or font and no Webflow leftovers", { skip }, () => {
  assert.doesNotMatch(html, /<script[^>]*src="https?:/);
  assert.doesNotMatch(html, /<link[^>]*href="https?:\/\/(?!pimavn\.com)[^"]*"[^>]*rel="(stylesheet|preload)"/);
  assert.doesNotMatch(html, /<link[^>]*rel="(stylesheet|preload)"[^>]*href="https?:/);
  assert.doesNotMatch(html, /data-w-id|data-wf-|translate3d\(0, 50px/);
});
