// Checks the shared Testimonials and Partners sections (spec #131, "Shared sections") on the
// built pages that show them, home and /trai-he-pima/: one quote at a time, the
// partners with their roles. Also home's Impact (home-only since spec #140): the cleared
// figures with their source line, the report card in HTML.
// Needs a fresh `npm run build`; skipped when dist/ is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { builtPage, distSkip as skip } from "./built-site.mjs";
import { textOf as text } from "./test-lib.mjs";

const PAGES = ["/", "/trai-he-pima/"];

/** The markup of one section of a built page. */
const sectionOf = (url, name) => builtPage(url).section(name);

test(`Impact shows the camp seasons, the four cleared figures and their source line`, { skip }, () => {
  const impact = sectionOf("/", "impact");
  assert.ok(impact, "impact section present");
  const figures = [...impact.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]));
  // The camp seasons and their span are counted from the camp archive, so they grow each year.
  assert.match(figures.shift(), /^\d+ mùa trại hè 2016–20\d\d$/);
  assert.deepEqual(figures, [
    "200+ trại sinh từ 35+ tỉnh thành",
    "50+ dự án nghiên cứu của học sinh",
    "80+ bài giảng Toán cao cấp và ứng dụng",
    "1.000+ người tham gia các hoạt động của PiMA Academy",
  ]);
  assert.match(text(impact), /Số liệu tháng 10\/2026\./);
  assert.doesNotMatch(text(impact), /hàng đầu/i);
});

test(`Impact's report card is HTML text beside the real cover, linking Issuu`, { skip }, () => {
  const impact = sectionOf("/", "impact");
  const card = impact.match(/<a\b[^>]*href="https:\/\/issuu\.com\/pimavn\/[^"]*"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? "";
  assert.ok(card, "a link to the report on Issuu");
  assert.match(text(card), /Báo cáo tác động 2016–2024/);
  assert.match(text(card), /Đọc báo cáo/);
  const img = card.match(/<img\b[^>]*>/)?.[0] ?? "";
  assert.match(img, /src="\/_astro\/impact-report-cover\.[^"]*"/, "the cover file");
  assert.doesNotMatch(impact, /pima-impact-report/, "not the old baked-text card image");
});

for (const page of PAGES) {
  test(`${page}: Testimonials shows one former camper's quote at a time`, { skip }, () => {
    const t = sectionOf(page, "testimonials");
    assert.ok(t, "testimonials section present");
    assert.match(t, /<h2\b[^>]*>Cảm nhận của cựu trại sinh<\/h2>/);
    const slider = t.match(/<div[^>]*data-slider[^>]*>/)?.[0] ?? "";
    assert.match(slider, /data-layout="single"/);
    const quotes = [...t.matchAll(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/g)].map((m) => text(m[1]));
    assert.equal(quotes.length, 6);
    for (const q of quotes) assert.match(q, /^“[\s\S]+”$/, "typographic quotes");
    assert.doesNotMatch(t, /PIMA/);
    // One name style: every name carries the same single class.
    const names = [...t.matchAll(/<span class="([^"]*)"[^>]*>(Đinh Lâm Kiều Phương|Nguyễn Mạc Nam Trung|Nguyễn Trung Nghĩa|Vòng Vĩnh Toàn|Võ Thục Khánh Huyền|Hoàng Ngọc Dung)<\/span>/g)];
    assert.equal(names.length, 6);
    assert.equal(new Set(names.map((m) => m[1])).size, 1);
  });

  test(`${page}: Partners lists the five cleared partners with their roles and years, no lead`, { skip }, () => {
    const p = sectionOf(page, "partners");
    assert.ok(p, "partners section present");
    assert.match(text(p), /Những đơn vị đã đồng hành cùng PiMA Academy/);
    assert.doesNotMatch(text(p), /Từ các trường đại học danh tiếng|hàng đầu/);
    const rows = [...p.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
    assert.deepEqual(
      rows.map(text),
      [
        "Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM Bảo trợ chuyên môn và đồng tổ chức 2017–2026",
        "BioTuring Giảng dạy tại trại hè 2023, đồng hành cùng PiMA Academy 2023–2026",
        "FPT Software Đón trại sinh Trại hè PiMA 2024 tại FTown 3 2024",
        "Viện Nghiên cứu Cao cấp về Toán (VIASM) Đồng tổ chức khóa học trực tuyến Mô hình Toán học 2024",
        "Trường ĐH Quốc tế, ĐHQG-HCM Nơi tổ chức Trại hè PiMA 2017 2017",
      ],
    );
    for (const row of rows) assert.match(row, /<img\b[^>]*data-logo/);
  });
}

test("the two shared sections are the same markup on home and the camp overview page", { skip }, () => {
  // Astro inlines a widget's script where the page first renders it: not part of the section.
  const markup = (page, name) => sectionOf(page, name).replace(/<script\b[\s\S]*?<\/script>/g, "");
  for (const name of ["testimonials", "partners"]) {
    assert.equal(markup(PAGES[0], name), markup(PAGES[1], name), name);
  }
});
