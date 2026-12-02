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

/** A scholarship with one listing, its call, and the given deadline when there is one. */
function scholarship(title, deadline) {
  return {
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title,
    listings: [{ source: "src", ...(deadline ? { deadline } : {}) }],
    announcements: [{ kind: "call", title: `Thông báo ${title}`, url: "https://example.edu.vn/a", source: "src", publishedAt: "2026-11-01" }],
  };
}

const titles = (group) => group.map((s) => s.title);

test("a scholarship whose deadline is today is open", () => {
  const { open, closed } = scholarshipList(snapshot([scholarship("A", "2026-12-01")]));
  assert.deepEqual(titles(open), ["A"]);
  assert.deepEqual(closed, []);
});

test("a scholarship closes after the latest deadline its listings state", () => {
  const listings = [{ source: "a", deadline: "2026-12-02" }, { source: "b", deadline: "2026-11-23" }];
  const on = (generatedAt) => scholarshipList(snapshot([{ ...scholarship("A"), listings }], generatedAt));
  assert.deepEqual(titles(on("2026-12-02T08:30:00+07:00").open), ["A"]);
  assert.deepEqual(titles(on("2026-12-03T08:30:00+07:00").closed), ["A"]);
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
        listings: [{ source: "a", deadline: "2026-06-30" }],
        announcements: [
          post("result", "ket-qua", "b", "2026-08-01"),
          post("update", "gia-han", "a", "2026-06-20"),
          post("call", "thong-bao", "a", "2026-07-01"),
          post("update", "bo-sung", "a", "2026-06-10"),
        ],
      },
    ],
  });
  assert.deepEqual(closed[0].announcements, [
    { kind: "call", title: "thong-bao", url: "https://a.edu.vn/thong-bao", publishedAt: "2026-07-01", source: { name: "Nguồn A", url: "https://a.edu.vn" } },
    { kind: "update", title: "bo-sung", url: "https://a.edu.vn/bo-sung", publishedAt: "2026-06-10", source: { name: "Nguồn A", url: "https://a.edu.vn" } },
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
  const listings = all.flatMap((s) => s.listings);
  const states = (s, fact) => s.listings.some((l) => fact in l);
  const kinds = (s) => s.announcements.map((a) => a.kind).sort().join();
  assert.ok(open.some((s) => states(s, "deadline")), "an open scholarship with a deadline");
  assert.ok(open.some((s) => !states(s, "deadline")), "an open scholarship without a deadline");
  assert.ok(closed.some((s) => kinds(s) === "call"), "a closed scholarship with a call only");
  assert.ok(all.some((s) => kinds(s) === "call,update"), "a call with an update");
  assert.ok(all.some((s) => kinds(s) === "call,result"), "a call with a result");
  const results = all.flatMap((s) => s.announcements.filter((a) => a.kind === "result").map((a) => a.url));
  assert.ok(results.some((url, i) => results.indexOf(url) !== i), "one result shared by two scholarships");
  assert.ok(listings.some((l) => l.level === "graduate"), 'level: "graduate"');
  assert.ok(listings.some((l) => l.schools?.length), "schools set");
  // Every call of the source states an amount, and the fixture leaves out only what a post leaves
  // out (spec #153), so no listing of it lacks `amount`.
  assert.ok(all.some((s) => !("provider" in s)), "provider left out on a scholarship");
  for (const field of ["deadline", "eligibility", "schools", "level"]) {
    assert.ok(listings.some((l) => !(field in l)), `${field} left out on a listing`);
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
    "h3 Chương trình Global Young Leaders 2024/25",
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

/**
 * Each scholarship of the list, by its h3: its title, its facts as [label, value] (a <dl>'s
 * <dt>/<dd> pairs) and its announcements as { text, links } (the items of its list).
 */
function scholarshipsOn(html) {
  return html
    .split(/(?=<h3\b)/)
    .slice(1)
    .map((part) => {
      const card = part.split(/<h2\b/)[0];
      const pairs = [...card.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/g)];
      const items = [...card.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)];
      return {
        title: text(card.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/)[1]),
        facts: pairs.map(([, dt, dd]) => [text(dt), text(dd)]),
        announcements: items.map(([, inner]) => ({ text: text(inner), links: linksIn(inner).map(({ href, text }) => ({ href, text })) })),
      };
    });
}

const VALLET_PROVIDER = "Tổ chức Khoa học & Giáo dục Gặp gỡ Việt Nam (Rencontres du Vietnam) và Giáo sư Odon Vallet";

test("each scholarship shows the facts its source gave, under their labels, and leaves out the rest", { skip }, () => {
  const facts = Object.fromEntries(scholarshipsOn(page.section("scholarship-list")).map((s) => [s.title, s.facts]));
  assert.deepEqual(facts, {
    "Học bổng Đồng Hành kỳ 49, năm học 2026-2027": [
      ["Đơn vị cấp", "Quỹ Đồng Hành"],
      ["Hạn nộp hồ sơ", "04/12/2026"],
      ["Giá trị", "10.000.000 VND"],
      ["Đối tượng", "Sinh viên năm thứ nhất và năm thứ hai có hoàn cảnh gia đình khó khăn, học lực từ khá trở lên và có tư cách đạo đức tốt."],
      ["Bậc học", "Đại học"],
    ],
    "Học bổng Báo Giác ngộ 2026": [
      ["Hạn nộp hồ sơ", "11/12/2026"],
      ["Giá trị", "5.000.000 đồng/suất"],
      ["Đối tượng", "Sinh viên có thành tích học tập, rèn luyện <b>tốt</b> và có hoàn cảnh khó khăn."],
    ],
    "Học bổng Future VPBanker 2026": [
      ["Đơn vị cấp", "VPBank"],
      ["Giá trị", "Học bổng xuất sắc trị giá 20 triệu đồng/suất; học bổng tiềm năng trị giá 15 triệu đồng/suất."],
      [
        "Đối tượng",
        "Sinh viên năm 3, năm 4 các chuyên ngành Công nghệ thông tin, Khoa học Dữ liệu và các ngành liên quan, có GPA tích lũy tối thiểu 8.0/10 hoặc 3.2/4.0, chưa nhận học bổng của VPBank trong hai năm 2024, 2025.",
      ],
      ["Bậc học", "Đại học"],
    ],
    "Học bổng AmCham 2026": [
      ["Đơn vị cấp", "AmCham Việt Nam"],
      ["Hạn nộp hồ sơ", "23/11/2026"],
      ["Giá trị", "15.000.000 VNĐ"],
      [
        "Đối tượng",
        "Sinh viên năm cuối và năm cận cuối có điểm trung bình tích lũy từ 7.0/10 hoặc 3.0/4.0 trở lên, năng động trong hoạt động ngoại khóa và giao tiếp tiếng Anh tốt.",
      ],
      ["Bậc học", "Đại học"],
    ],
    "Học bổng Synopsys IC Design 2026": [
      ["Đơn vị cấp", "Công ty TNHH Synopsys Việt Nam"],
      ["Hạn nộp hồ sơ", "30/06/2026"],
      ["Giá trị", "500 USD/suất"],
      [
        "Đối tượng",
        "Sinh viên các khoa liên quan đến thiết kế vi mạch (Vật lý, Điện tử Viễn thông…). Với sinh viên năm 1–2, ưu tiên sinh viên có hoàn cảnh khó khăn và GPA trên 7.",
      ],
      ["Bậc học", "Đại học"],
    ],
    "Học bổng Sau đại học CT Group 2025": [
      ["Đơn vị cấp", "Tập đoàn CT Group"],
      ["Hạn nộp hồ sơ", "08/01/2026"],
      ["Giá trị", "100% học phí cho nghiên cứu sinh (03 năm), 50% học phí cho học viên (02 năm)"],
      [
        "Đối tượng",
        "Học viên năm thứ nhất ngành Công nghệ bán dẫn, Thiết kế vi mạch và nghiên cứu sinh năm thứ nhất, năm thứ hai có hướng nghiên cứu thuộc hai lĩnh vực này, tại các cơ sở đào tạo của ĐHQG-HCM.",
      ],
      ["Bậc học", "Sau đại học"],
    ],
    "Học bổng Vallet 2025 cho học viên cao học": [
      ["Đơn vị cấp", VALLET_PROVIDER],
      ["Hạn nộp hồ sơ", "10/06/2025"],
      ["Giá trị", "32.000.000 đồng/học viên"],
      [
        "Đối tượng",
        "Học viên cao học đang là cán bộ giảng dạy, nghiên cứu viên tại các khoa Kỹ thuật hoặc Khoa học của trường, có thành tích học tập và nghiên cứu tốt.",
      ],
      ["Bậc học", "Sau đại học"],
    ],
    "Học bổng Vallet 2025 cho sinh viên đại học": [
      ["Đơn vị cấp", VALLET_PROVIDER],
      ["Hạn nộp hồ sơ", "10/06/2025"],
      ["Giá trị", "32.000.000 đồng/sinh viên"],
      [
        "Đối tượng",
        "Sinh viên từ năm thứ 2 trở lên có điểm trung bình các học kỳ chính khóa từ 7,5 (thang 10) hoặc 3,0 (thang 4) trở lên, chưa nhận học bổng nào trong năm.",
      ],
      [
        "Chỉ dành cho sinh viên",
        "Trường Đại học Bách khoa; Trường Đại học Khoa học Tự nhiên; Trường Đại học Kinh tế Luật; Trường Đại học Sư phạm Kỹ thuật Thành phố Hồ Chí Minh; Trường Đại học Kinh tế Thành phố Hồ Chí Minh; Trường Đại học Sư phạm Thành phố Hồ Chí Minh; Đại học Y Dược Thành phố Hồ Chí Minh; Trường Đại học Y-Dược Cần Thơ; Đại học Cần Thơ",
      ],
      ["Bậc học", "Đại học"],
    ],
    "Chương trình Global Young Leaders 2024/25": [
      ["Đơn vị cấp", "POSTECH và POSCO Group"],
      ["Hạn nộp hồ sơ", "21/04/2024"],
      ["Giá trị", "Vé máy bay khứ hồi (chi phí thực tế cho hạng phổ thông), trợ cấp lưu trú 500,000 KRW và chi phí sinh hoạt 1,000,000 KRW mỗi tháng"],
    ],
  });
});

const CTSV = "Phòng Công tác Sinh viên, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM";
const NEWS = "https://ctsv.hcmus.edu.vn/news/";

/** An announcement as the page should show it: kind label, title (the link), source, date. */
const shown = (kind, title, slug, date) => ({ text: `${kind} ${title} ${CTSV} ${date}`, links: [{ href: NEWS + slug, text: title }] });

const VALLET_RESULT = shown("Kết quả", "Kết quả học bổng Vallet năm 2025", "ket-qua-hoc-bong-vallet-nam-2025", "18/08/2025");

test("each scholarship lists its announcements, call first, each with its kind, link, source and date", { skip }, () => {
  const announcements = Object.fromEntries(scholarshipsOn(page.section("scholarship-list")).map((s) => [s.title, s.announcements]));
  assert.deepEqual(announcements, {
    "Học bổng Đồng Hành kỳ 49, năm học 2026-2027": [
      shown(
        "Thông báo",
        "THÔNG BÁO CHƯƠNG TRÌNH HỌC BỔNG ĐỒNG HÀNH KỲ 49 NĂM HỌC 2026-2027",
        "thong-bao-chuong-trinh-hoc-bong-dong-hanh-ky-49-nam-hoc-2026-2027",
        "13/11/2026",
      ),
    ],
    "Học bổng Báo Giác ngộ 2026": [
      shown("Thông báo", "Chương trình Học bổng Báo Giác ngộ 2026", "chuong-trinh-hoc-bong-bao-giac-ngo-2026", "30/11/2026"),
    ],
    "Học bổng Future VPBanker 2026": [
      shown("Thông báo", "Chương trình học bổng Future VPBanker 2026", "chuong-trinh-hoc-bong-future-vpbanker-2026", "24/09/2026"),
    ],
    "Học bổng AmCham 2026": [
      shown("Thông báo", "CHƯƠNG TRÌNH HỌC BỔNG AMCHAM NĂM 2026", "chuong-trinh-hoc-bong-amcham-nam-2026", "13/11/2026"),
    ],
    "Học bổng Synopsys IC Design 2026": [
      shown(
        "Thông báo",
        "Thông tin về Chương trình Học bổng Synopsys IC Design Scholarship 2026",
        "thong-tin-ve-chuong-trinh-hoc-bong-synopsys-ic-design-scholarship-2026",
        "01/06/2026",
      ),
    ],
    "Học bổng Sau đại học CT Group 2025": [
      shown(
        "Thông báo",
        "Thông báo Chương trình học bổng Sau Đại học do tập đoàn CT Group tài trợ năm 2025",
        "thong-bao-chuong-trinh-hoc-bong-sau-dai-hoc-do-tap-doan-ct-group-tai-tro-nam-2025",
        "23/12/2025",
      ),
      shown(
        "Cập nhật",
        "Thông báo gia hạn Chương trình học bổng Sau Đại học do tập đoàn CT Group tài trợ năm 2025",
        "thong-bao-gia-han-chuong-trinh-hoc-bong-sau-dai-hoc-do-tap-doan-ct-group-tai-tro-nam-2025",
        "30/12/2025",
      ),
    ],
    "Học bổng Vallet 2025 cho học viên cao học": [
      shown(
        "Thông báo",
        "THÔNG BÁO HỌC BỔNG VALLET 2025 (Dành cho học viên Cao học)",
        "thong-bao-hoc-bong-vallet-2025-danh-cho-hoc-vien-cao-hoc",
        "26/05/2025",
      ),
      VALLET_RESULT,
    ],
    // The fixture lists this one's result before its call.
    "Học bổng Vallet 2025 cho sinh viên đại học": [
      shown(
        "Thông báo",
        "THÔNG BÁO HỌC BỔNG VALLET 2025 (Dành cho sinh viên Đại học)",
        "thong-bao-hoc-bong-vallet-2025-danh-cho-sinh-vien-dai-hoc",
        "26/05/2025",
      ),
      VALLET_RESULT,
    ],
    "Chương trình Global Young Leaders 2024/25": [
      shown(
        "Thông báo",
        "[THÔNG BÁO] Chương trình Global Young Leaders 2024/25 – POSTECH và POSCO Group",
        "thong-bao-chuong-trinh-global-young-leaders-2024-25-postech-va-posco-group",
        "27/03/2024",
      ),
    ],
  });
});

test("the markup-like string shows as text, and no element is made from it", { skip }, () => {
  const list = page.section("scholarship-list");
  assert.ok(list.includes("rèn luyện &lt;b&gt;tốt&lt;/b&gt; và"), "the string, escaped");
  assert.doesNotMatch(list, /<b>/);
});
