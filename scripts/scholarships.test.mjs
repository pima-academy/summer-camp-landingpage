// The scholarships page (spec #153, ADR 0008): the snapshot module (src/lib/scholarship-snapshot.ts),
// imported directly and fed small inline snapshots, and /hoc-bong/ as built from the fixture
// (SCHOLARSHIPS unset). The built-page tests need a fresh `npm run build`; skipped when dist/ is
// missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSnapshot, scholarshipList } from "../src/lib/scholarship-snapshot.ts";
import { scholarshipGroups } from "../src/sections/hoc-bong/scholarships.ts";
import { builtFile, builtPage, distSkip as skip } from "./built-site.mjs";
import { linksIn, root, textOf as text } from "./test-lib.mjs";

/** The fixture the build reads when SCHOLARSHIPS is unset, as parsed JSON. */
const fixture = JSON.parse(readFileSync(join(root, "src/data/scholarship-fixture.json"), "utf8"));

// ---- scholarshipList: open or closed, and the order of each group ----------------------------

/** A snapshot of the given scholarships, generated at `generatedAt`, from one source. */
function snapshot(scholarships, generatedAt = "2026-12-01T08:30:00+07:00") {
  return {
    schemaVersion: 1,
    generatedAt,
    sources: [{ id: "src", name: "Nguồn", url: "https://example.edu.vn" }],
    scholarships,
  };
}

/** A scholarship with one call, and the given deadline when there is one. */
function scholarship(title, deadline) {
  return {
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title,
    ...(deadline ? { deadline } : {}),
    announcements: [{ kind: "call", title: `Thông báo ${title}`, url: "https://example.edu.vn/a", source: "src", publishedAt: "2026-11-01" }],
  };
}

const titles = (group) => group.map((s) => s.title);

test("a scholarship whose deadline is today is open", () => {
  const { open, closed } = scholarshipList(snapshot([scholarship("A", "2026-12-01")]));
  assert.deepEqual(titles(open), ["A"]);
  assert.deepEqual(closed, []);
});

test("today is the date of generatedAt in Vietnam time: 18:00 UTC on 1/12 is already 2/12", () => {
  const { open, closed } = scholarshipList(snapshot([scholarship("A", "2026-12-01")], "2026-12-01T18:00:00Z"));
  assert.deepEqual(open, []);
  assert.deepEqual(titles(closed), ["A"]);
});

test("an empty snapshot gives two empty groups", () => {
  const { open, closed } = scholarshipList(snapshot([]));
  assert.deepEqual([open, closed], [[], []]);
});

test("open scholarships come nearest deadline first, those without a deadline last", () => {
  const list = scholarshipList(
    snapshot([scholarship("Không hạn"), scholarship("Muộn", "2027-01-15"), scholarship("Sớm", "2026-12-04")]),
  );
  assert.deepEqual(titles(list.open), ["Sớm", "Muộn", "Không hạn"]);
});

test("closed scholarships come latest deadline first", () => {
  const list = scholarshipList(
    snapshot([scholarship("Cũ", "2025-06-10"), scholarship("Mới", "2026-11-23"), scholarship("Giữa", "2026-01-08")]),
  );
  assert.deepEqual(titles(list.closed), ["Mới", "Giữa", "Cũ"]);
});

test("ties go by title, in both groups and among open ones without a deadline", () => {
  const list = scholarshipList(
    snapshot([
      scholarship("Học bổng Vallet 2025 cho sinh viên đại học", "2025-06-10"),
      scholarship("Học bổng Vallet 2025 cho học viên cao học", "2025-06-10"),
      scholarship("Đồng Hành", "2026-12-04"),
      scholarship("AmCham", "2026-12-04"),
      scholarship("VPBank"),
      scholarship("Báo Giác ngộ"),
    ]),
  );
  assert.deepEqual(titles(list.open), ["AmCham", "Đồng Hành", "Báo Giác ngộ", "VPBank"]);
  assert.deepEqual(titles(list.closed), [
    "Học bổng Vallet 2025 cho học viên cao học",
    "Học bổng Vallet 2025 cho sinh viên đại học",
  ]);
});

test("a scholarship's call comes first, then its other announcements by date, each with its source", () => {
  const sources = [
    { id: "a", name: "Nguồn A", url: "https://a.edu.vn" },
    { id: "b", name: "Nguồn B", url: "https://b.edu.vn" },
  ];
  const post = (kind, title, source, publishedAt) => ({ kind, title, url: `https://${source}.edu.vn/${title}`, source, publishedAt });
  const { closed } = scholarshipList({
    ...snapshot([]),
    sources,
    scholarships: [
      {
        id: "x",
        title: "X",
        deadline: "2026-06-30",
        announcements: [
          post("result", "ket-qua", "b", "2026-08-01"),
          post("update", "gia-han", "a", "2026-06-20"),
          post("call", "thong-bao", "a", "2026-07-01"),
          post("update", "bo-sung", "b", "2026-06-10"),
        ],
      },
    ],
  });
  assert.deepEqual(closed[0].announcements, [
    { kind: "call", title: "thong-bao", url: "https://a.edu.vn/thong-bao", publishedAt: "2026-07-01", source: { name: "Nguồn A", url: "https://a.edu.vn" } },
    { kind: "update", title: "bo-sung", url: "https://b.edu.vn/bo-sung", publishedAt: "2026-06-10", source: { name: "Nguồn B", url: "https://b.edu.vn" } },
    { kind: "update", title: "gia-han", url: "https://a.edu.vn/gia-han", publishedAt: "2026-06-20", source: { name: "Nguồn A", url: "https://a.edu.vn" } },
    { kind: "result", title: "ket-qua", url: "https://b.edu.vn/ket-qua", publishedAt: "2026-08-01", source: { name: "Nguồn B", url: "https://b.edu.vn" } },
  ]);
});

// ---- The fixture ------------------------------------------------------------------------------

test("the fixture parses: one source, ctsv.hcmus.edu.vn, generated on the morning of 1/12/2026", () => {
  const parsed = parseSnapshot(fixture);
  assert.deepEqual(parsed.sources, [
    { id: "ctsv-hcmus", name: "Phòng Công tác Sinh viên, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM", url: "https://ctsv.hcmus.edu.vn" },
  ]);
  assert.match(scholarshipList(parsed).updatedAt, /^0\d:\d\d, 01\/12\/2026$/);
});

test("the fixture holds every case of spec #153", () => {
  const { open, closed } = scholarshipList(parseSnapshot(fixture));
  const all = [...open, ...closed];
  const kinds = (s) => s.announcements.map((a) => a.kind).sort().join();
  assert.ok(open.some((s) => s.deadline), "an open scholarship with a deadline");
  assert.ok(open.some((s) => !s.deadline), "an open scholarship without a deadline");
  assert.ok(closed.some((s) => kinds(s) === "call"), "a closed scholarship with a call only");
  assert.ok(all.some((s) => kinds(s) === "call,update"), "a call with an update");
  assert.ok(all.some((s) => kinds(s) === "call,result"), "a call with a result");
  const results = all.flatMap((s) => s.announcements.filter((a) => a.kind === "result").map((a) => a.url));
  assert.ok(results.some((url, i) => results.indexOf(url) !== i), "one result shared by two scholarships");
  assert.ok(all.some((s) => s.level === "graduate"), 'level: "graduate"');
  assert.ok(all.some((s) => s.schools?.length), "schools set");
  for (const field of ["provider", "deadline", "amount", "eligibility", "schools", "level"]) {
    assert.ok(all.some((s) => !(field in s)), `${field} left out on a scholarship`);
  }
  const texts = JSON.stringify(fixture.scholarships);
  assert.match(texts, /<b>/, "a string that looks like markup");
});

test("updatedAt is generatedAt in Vietnam time, HH:mm, dd/mm/yyyy", () => {
  assert.equal(scholarshipList(snapshot([], "2026-12-01T08:30:00+07:00")).updatedAt, "08:30, 01/12/2026");
  assert.equal(scholarshipList(snapshot([], "2026-12-01T18:05:00Z")).updatedAt, "01:05, 02/12/2026");
});

// ---- The groups the page shows ----------------------------------------------------------------

test('"Đang nhận hồ sơ" is always shown, and says so when no scholarship is open', () => {
  const groups = scholarshipGroups(scholarshipList(snapshot([scholarship("Cũ", "2025-06-10")])));
  assert.deepEqual(
    groups.map((g) => [g.heading, titles(g.scholarships), g.empty]),
    [
      ["Đang nhận hồ sơ", [], "Hiện chưa có học bổng nào đang nhận hồ sơ."],
      ["Đã hết hạn", ["Cũ"], undefined],
    ],
  );
});

test('"Đã hết hạn" is left out when no scholarship is closed', () => {
  const groups = scholarshipGroups(scholarshipList(snapshot([])));
  assert.deepEqual(groups.map((g) => g.heading), ["Đang nhận hồ sơ"]);
});

// ---- /hoc-bong/, built from the fixture -------------------------------------------------------

// Read only when the build is there: builtPage throws on a missing page.
const page = skip ? {} : builtPage("/hoc-bong/");

/** The text of every h2 and h3 of `html`, in order, as "h2 …" or "h3 …". */
const headings = (html) => [...html.matchAll(/<(h[23])\b[^>]*>([\s\S]*?)<\/\1>/g)].map(([, h, inner]) => `${h} ${text(inner)}`);

const LEAD =
  "Danh sách này tổng hợp học bổng từ trang web của các trường đại học và đơn vị cấp học bổng; thông báo của từng học bổng trên trang nguồn là thông tin chính thức.";

test("/hoc-bong/ has its title, a description from the lead and a canonical", { skip }, () => {
  assert.match(page.head, /<title>Học bổng sinh viên - PiMA Academy<\/title>/);
  assert.ok(page.head.includes(`<meta name="description" content="${LEAD}">`), "the lead as description");
  assert.match(page.head, /<link rel="canonical" href="https:\/\/pimavn\.com\/hoc-bong\/">/);
});

test("/hoc-bong/ opens with its title, the lead and when the list was last updated", { skip }, () => {
  const opening = text(page.section("opening"));
  assert.match(page.main, /<h1[^>]*>Học bổng sinh viên<\/h1>/);
  assert.match(opening, /^PiMA academy > học bổng Học bổng sinh viên /);
  assert.ok(opening.includes(LEAD), "the lead");
  assert.ok(opening.includes("Cập nhật lần cuối: 08:30, 01/12/2026"), opening);
});

test("/hoc-bong/ lists the fixture's scholarships by title, open ones then closed ones", { skip }, () => {
  assert.deepEqual(page.sectionNames(), ["opening", "scholarship-list"]);
  assert.deepEqual(headings(page.section("scholarship-list")), [
    "h2 Đang nhận hồ sơ",
    "h3 Học bổng Đồng Hành kỳ 49, năm học 2026-2027",
    "h3 Học bổng Báo Giác ngộ 2026",
    "h3 Học bổng Future VPBanker 2026",
    "h2 Đã hết hạn",
    "h3 Học bổng AmCham 2026",
    "h3 Học bổng Synopsys IC Design 2026",
    "h3 Học bổng Sau đại học CT Group 2025",
    "h3 Học bổng Vallet 2025 cho học viên cao học",
    "h3 Học bổng Vallet 2025 cho sinh viên đại học",
  ]);
});

test("the sitemap lists /hoc-bong/, and neither the nav nor the footer links to it", { skip }, () => {
  assert.match(builtFile("/sitemap-0.xml"), /<loc>https:\/\/pimavn\.com\/hoc-bong\/<\/loc>/);
  for (const url of ["/", "/hoc-bong/"]) {
    const { header, footer } = builtPage(url);
    for (const part of [header, footer]) {
      assert.deepEqual(linksIn(part).filter((l) => l.href?.includes("hoc-bong")), [], url);
    }
  }
});
