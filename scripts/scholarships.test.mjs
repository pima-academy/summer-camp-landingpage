// The scholarships page (spec #153, ADR 0008): the snapshot module (src/lib/scholarship-snapshot.ts),
// imported directly and fed small inline snapshots, and /hoc-bong/ as built from the fixture
// (SCHOLARSHIPS unset). The built-page tests need a fresh `npm run build`; skipped when dist/ is
// missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSnapshot, scholarshipList } from "../src/lib/scholarship-snapshot.ts";
import { builtFile, builtPage, distSkip as skip } from "./built-site.mjs";
import { linksIn, root, textOf as text } from "./test-lib.mjs";

/** The fixture the build reads when SCHOLARSHIPS is unset, as parsed JSON. */
const fixture = JSON.parse(readFileSync(join(root, "src/data/scholarship-fixture.json"), "utf8"));

// ---- scholarshipList: open or closed, and the order of each group ----------------------------

/** A snapshot of the given scholarships, generated at `generatedAt`, from up to three sources. */
function snapshot(scholarships, generatedAt = "2026-12-01T08:30:00+07:00") {
  return {
    schemaVersion: 1,
    generatedAt,
    sources: ["src", "src-2", "src-3"].map((id) => ({ id, name: `Nguồn ${id}`, url: "https://example.edu.vn" })),
    scholarships,
  };
}

/**
 * A scholarship with one listing and its call per deadline given, the first from source "src",
 * then "src-2", …; undefined for a listing that states none, and one such listing by default.
 */
function scholarship(title, ...deadlines) {
  const listings = (deadlines.length ? deadlines : [undefined]).map((deadline, i) => ({
    source: i ? `src-${i + 1}` : "src",
    ...(deadline ? { deadline } : {}),
  }));
  return {
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title,
    listings,
    announcements: listings.map(({ source }) => ({
      kind: "call",
      title: `Thông báo ${title}`,
      url: `https://example.edu.vn/${source}`,
      source,
      publishedAt: "2026-11-01",
    })),
  };
}

const titles = (group) => group.map((s) => s.title);

test("a scholarship whose deadline is today is open", () => {
  const { open, closed } = scholarshipList(snapshot([scholarship("A", "2026-12-01")]));
  assert.deepEqual(titles(open), ["A"]);
  assert.deepEqual(closed, []);
});

test("a scholarship closes after the latest deadline its listings state", () => {
  const on = (generatedAt) => scholarshipList(snapshot([scholarship("A", "2026-12-02", "2026-11-23")], generatedAt));
  assert.deepEqual(titles(on("2026-12-02T08:30:00+07:00").open), ["A"]);
  assert.deepEqual(titles(on("2026-12-03T08:30:00+07:00").closed), ["A"]);
});

test("a listing without a deadline does not keep a scholarship open when another states one", () => {
  const { open, closed } = scholarshipList(snapshot([scholarship("A", undefined, "2026-11-23"), scholarship("B", undefined, undefined)]));
  assert.deepEqual(titles(open), ["B"]);
  assert.deepEqual(titles(closed), ["A"]);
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

test("an open scholarship with several deadlines is placed by the nearest one on or after today", () => {
  const list = scholarshipList(
    snapshot([
      scholarship("Hạn gần đã qua", "2026-11-20", "2026-12-20"),
      scholarship("Một hạn", "2026-12-10"),
      scholarship("Hạn gần còn lại", "2027-01-15", undefined, "2026-12-05"),
      scholarship("Hôm nay", "2027-02-01", "2026-12-01"),
    ]),
  );
  assert.deepEqual(titles(list.open), ["Hôm nay", "Hạn gần còn lại", "Một hạn", "Hạn gần đã qua"]);
});

test("a closed scholarship with several deadlines is placed by its latest one", () => {
  const list = scholarshipList(
    snapshot([scholarship("A", "2026-11-04"), scholarship("B", "2026-11-23", "2026-10-01"), scholarship("C", "2026-11-10")]),
  );
  assert.deepEqual(titles(list.closed), ["B", "C", "A"]);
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

test("a scholarship gives the distinct deadlines its listings state, earliest first, and the day of its earliest call", () => {
  const { open } = scholarshipList(
    snapshot([
      scholarship("A", "2026-12-20", undefined, "2026-12-05"),
      scholarship("B", "2026-12-10", "2026-12-10"),
      scholarship("C", undefined, undefined),
    ]),
  );
  assert.deepEqual(open.map((s) => s.deadlines), [["2026-12-05", "2026-12-20"], ["2026-12-10"], []]);
  assert.deepEqual(scholarshipList(manySources()).open.map((s) => s.calledOn), ["2026-11-01"]);
});

/** A scholarship three sources called for ("c" first, "a" and "b" on one day) and "d" and "e" gave only results of. */
const manySources = () => {
  const post = (kind, title, source, publishedAt) => ({ kind, title, url: `https://${source}.edu.vn/${title}`, source, publishedAt });
  return {
    ...snapshot([]),
    sources: ["a", "b", "c", "d", "e"].map((id) => ({ id, name: `Nguồn ${id}`, url: `https://${id}.edu.vn` })),
    scholarships: [
      {
        id: "x",
        title: "X",
        listings: [{ source: "b", deadline: "2026-12-20" }, { source: "a", amount: "1.000 USD" }, { source: "c" }],
        announcements: [
          post("result", "ket-qua-e", "e", "2026-11-25"),
          post("result", "ket-qua-a", "a", "2026-11-30"),
          post("update", "gia-han-a", "a", "2026-10-30"),
          post("call", "thong-bao-a", "a", "2026-11-02"),
          post("result", "ket-qua-d", "d", "2026-11-28"),
          post("call", "thong-bao-b", "b", "2026-11-02"),
          post("result", "ket-qua-d-som", "d", "2026-11-26"),
          post("call", "thong-bao-c", "c", "2026-11-01"),
        ],
      },
    ],
  };
};

/** Each entry's source name and its announcements' titles. */
const bySource = (entries) => entries.map((e) => [e.source.name, e.announcements.map((a) => a.title)]);

test("listings come by their call's date, then source id, each with its source's announcements, call first", () => {
  const { listings } = scholarshipList(parseSnapshot(manySources())).open[0];
  assert.deepEqual(bySource(listings), [
    ["Nguồn c", ["thong-bao-c"]],
    ["Nguồn a", ["thong-bao-a", "gia-han-a", "ket-qua-a"]],
    ["Nguồn b", ["thong-bao-b"]],
  ]);
  assert.deepEqual(listings.map((l) => [l.deadline, l.amount]), [[undefined, undefined], [undefined, "1.000 USD"], ["2026-12-20", undefined]]);
});

test("sources without a listing come apart, each with its announcements by date, earliest first", () => {
  const { otherSources } = scholarshipList(parseSnapshot(manySources())).open[0];
  assert.deepEqual(bySource(otherSources), [
    ["Nguồn e", ["ket-qua-e"]],
    ["Nguồn d", ["ket-qua-d-som", "ket-qua-d"]],
  ]);
});

// ---- The fixture ------------------------------------------------------------------------------

test("the fixture parses: two sources, ctsv.hcmus.edu.vn and iuoss.com, generated on the morning of 1/12/2026", () => {
  const parsed = parseSnapshot(fixture);
  assert.deepEqual(parsed.sources, [
    { id: "ctsv-hcmus", name: "Phòng Công tác Sinh viên, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM", url: "https://ctsv.hcmus.edu.vn" },
    { id: "ctsv-hcmiu", name: "Phòng Công tác Sinh viên, Trường ĐH Quốc tế, ĐHQG-HCM", url: "https://iuoss.com" },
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
  assert.deepEqual([...new Set(listings.flatMap((l) => l.level ?? []))].sort(), ["both", "graduate", "undergraduate"]);
  assert.ok(listings.some((l) => l.schools?.length), "schools set");
  const several = all.filter((s) => s.listings.length > 1);
  assert.ok(several.some((s) => s.deadlines.length === 2), "two listings with different deadlines");
  assert.ok(several.some((s) => s.deadlines.length === 1), "two listings with the same deadline");
  assert.ok(all.some((s) => !("provider" in s)), "provider left out on a scholarship");
  for (const field of ["deadline", "amount", "eligibility", "schools", "level", "study", "hardship"]) {
    assert.ok(listings.some((l) => !(field in l)), `${field} left out on a listing`);
  }
  assert.deepEqual([...new Set(listings.flatMap((l) => l.study ?? []))].sort(), ["degree-abroad", "in-vietnam", "short-abroad"]);
  assert.deepEqual([...new Set(listings.flatMap((l) => l.hardship ?? []))].sort(), ["not-required", "partly", "required"]);
  assert.ok(listings.some((l) => !l.study && !l.hardship), "a listing with neither study nor hardship");
  assert.ok(listings.every((l) => !l.hardship === !l.eligibility), "hardship goes with who may apply");
  const schools = listings.flatMap((l) => l.schools ?? []);
  assert.ok(schools.some((name, i) => schools.indexOf(name) !== i), "two listings naming the same school");
  const texts = JSON.stringify(fixture.scholarships);
  assert.match(texts, /<b>/, "a string that looks like markup");
});

test("updatedAt is generatedAt in Vietnam time, HH:mm, dd/mm/yyyy", () => {
  assert.equal(scholarshipList(snapshot([], "2026-12-01T08:30:00+07:00")).updatedAt, "08:30, 01/12/2026");
  assert.equal(scholarshipList(snapshot([], "2026-12-01T18:05:00Z")).updatedAt, "01:05, 02/12/2026");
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

test("/hoc-bong/ lists the fixture's scholarships by title in one table, open ones under one tab and closed ones under the other", { skip }, () => {
  assert.deepEqual(page.sectionNames(), ["opening", "scholarship-filter", "scholarship-calendar", "scholarship-list", "scholarship-suggestion"]);
  const list = page.section("scholarship-list");
  assert.deepEqual(headings(list), [
    "h2 Chi tiết học bổng",
    "h3 Học bổng Đồng Hành kỳ 49, năm học 2026-2027",
    "h3 Học bổng Báo Giác ngộ 2026",
    "h3 Học bổng Future VPBanker 2026",
    "h3 Học bổng AmCham 2026",
    "h3 Học bổng Mitsubishi UFJ năm học 2026-2027",
    "h3 Học bổng Chắp cánh ước mơ của Công ty Dương Nhật đợt 2 năm 2026",
    "h3 Học bổng Power On 2026-2027",
    "h3 Học bổng Synopsys IC Design 2026",
    "h3 Học bổng Cao Minh Thì 2026",
    "h3 Học bổng Sunwah 55 Excellence Fellowship 2026",
    "h3 Học bổng Sau đại học CT Group 2025",
    "h3 Học bổng Vallet 2025 cho học viên cao học",
    "h3 Học bổng Vallet 2025 cho sinh viên đại học",
    "h3 Chương trình Global Young Leaders 2024/25",
  ]);
  // Each tab with its number of rows; the closed group starts where its panel does.
  assert.deepEqual(texts(list, "button").slice(0, 2), ["Đang nhận hồ sơ 3", "Đã hết hạn 11"]);
  const [open, closed] = list.split(/<div\b[^>]*role="tabpanel"/).slice(1);
  assert.deepEqual([texts(open, "h3").length, texts(closed, "h3").length], [3, 11]);
  assert.deepEqual(texts(list.split(/<div\b[^>]*role="tabpanel"/)[0].split(/class="head"/)[1], "span"), ["Học bổng", "Giá trị", "Bậc học", "Hạn nộp"]);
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

/** The inside of every <tag> of `html`, as text. */
const texts = (html, tag) => [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "g"))].map((m) => text(m[1]));

/** The facts of `html`: its <dt> and <dd> pairs as "label: value". */
const factsIn = (html) => texts(html, "dt").map((label, i) => `${label}: ${texts(html, "dd")[i]}`);

/**
 * Each scholarship of the list by its title (an h3 starts one): its provider, the cells of its row,
 * each after its label, then an entry per source (an h4 starts one) with its facts (its updates and
 * results among them) and its call: where it leads, and the words of the button, of the link that
 * stands for it once the scholarship is closed, and of its date.
 */
const rows = () =>
  Object.fromEntries(
    page
      .section("scholarship-list")
      .split(/(?=<li\b[^>]*\bid=)/)
      .slice(1)
      .map((row) => {
        const [summary] = row.match(/<summary\b[\s\S]*?<\/summary>/);
        const [name, ...cells] = summary.split(/(?=<span\b[^>]*class="label")/);
        const [, ...entries] = row.split(/(?=<h4\b)/);
        return [
          texts(name, "h3")[0],
          {
            provider: text(name.split("</h3>")[1]),
            cells: cells.map(text),
            entries: entries.map((entry) => {
              const [call = ""] = entry.match(/<p\b[^>]*class="call"[\s\S]*?<\/p>/) ?? [];
              return {
                source: texts(entry, "h4")[0],
                facts: factsIn(entry),
                call: call && [[...new Set(linksIn(call).map((l) => l.href))].join(" "), text(call)],
              };
            }),
          },
        ];
      }),
  );

const CTSV = "Phòng Công tác Sinh viên, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM";
const IU = "Phòng Công tác Sinh viên, Trường ĐH Quốc tế, ĐHQG-HCM";
const NEWS = "https://ctsv.hcmus.edu.vn/news/";

test("a row of one source: its provider and cells, then the source with who may apply and its call", { skip }, () => {
  assert.deepEqual(rows()["Học bổng Đồng Hành kỳ 49, năm học 2026-2027"], {
    provider: "Quỹ Đồng Hành",
    cells: ["Giá trị 10.000.000 VND", "Bậc học Đại học", "Hạn nộp 04/12/2026 Còn 3 ngày"],
    entries: [
      {
        source: CTSV,
        facts: [
          "Nơi học: Việt Nam",
          "Đối tượng: Sinh viên năm thứ nhất và năm thứ hai có hoàn cảnh gia đình khó khăn, học lực từ khá trở lên và có tư cách đạo đức tốt.",
          "Trường: Chỉ dành cho sinh viên Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM",
        ],
        call: [`${NEWS}thong-bao-chuong-trinh-hoc-bong-dong-hanh-ky-49-nam-hoc-2026-2027`, "Xem thông báo đăng ngày 13/11/2026"],
      },
    ],
  });
});

/** What an entry says of who may apply when its source does not. */
const WHO_NOT_STATED = "Đối tượng: Chưa có thông tin. Bạn vui lòng xem thông báo trên trang nguồn.";

test("a scholarship for both levels gives both in its row", { skip }, () => {
  assert.equal(rows()["Học bổng Cao Minh Thì 2026"].cells[1], "Bậc học Đại học, Sau đại học");
});

test("a fact no source states: no provider line, a dash for the level, and the deadline cell and who may apply say so", { skip }, () => {
  const { [`Học bổng Báo Giác ngộ 2026`]: noProvider, [`Học bổng Future VPBanker 2026`]: noDeadline, [`Chương trình Global Young Leaders 2024/25`]: noEligibility } = rows();
  assert.equal(noProvider.provider, "");
  assert.deepEqual(noProvider.cells, ["Giá trị 5.000.000 đồng/suất", "Bậc học – Chưa có thông tin", "Hạn nộp 11/12/2026 Còn 10 ngày"]);
  assert.equal(noDeadline.cells[2], "Hạn nộp Chưa có thông tin");
  assert.deepEqual(noEligibility.entries[0].facts, ["Nơi học: Nước ngoài, ngắn hạn", WHO_NOT_STATED]);
  assert.deepEqual(rows()["Học bổng Power On 2026-2027"].entries[0].facts, [WHO_NOT_STATED]);
});

test("a closed scholarship's row gives its latest deadline without a countdown", { skip }, () => {
  assert.equal(rows()["Học bổng Synopsys IC Design 2026"].cells[2], "Hạn nộp 30/06/2026");
});

test("updates and results stand under their own titles among the source's facts", { skip }, () => {
  const { [`Học bổng Sau đại học CT Group 2025`]: update, [`Học bổng Vallet 2025 cho sinh viên đại học`]: result } = rows();
  assert.equal(
    update.entries[0].facts.at(-1),
    "Cập nhật: Thông báo gia hạn Chương trình học bổng Sau Đại học do tập đoàn CT Group tài trợ năm 2025 30/12/2025",
  );
  // The fixture lists this one's result before its call.
  assert.equal(result.entries[0].facts.at(-1), "Kết quả: Kết quả học bổng Vallet năm 2025 18/08/2025");
  assert.equal(result.entries[0].call[1], "Xem thông báo đăng ngày 26/05/2025");
});

test("amounts worded differently: one source's in the row, which counts the other, and each source's own; several schools are counted and listed", { skip }, () => {
  const { cells, entries } = rows()["Học bổng AmCham 2026"];
  assert.deepEqual(cells, ["Giá trị 15.000.000 VNĐ", "Bậc học Đại học", "Hạn nộp 23/11/2026 Xem thêm 1 nguồn khác"]);
  assert.deepEqual(
    entries.map(({ source, facts }) => [source, facts[0]]),
    [
      [CTSV, "Giá trị: 15.000.000 VNĐ"],
      [IU, "Giá trị: 15,000,000 VND/suất"],
    ],
  );
  assert.deepEqual(
    entries[0].facts.map((fact) => fact.split(":")[0]),
    ["Giá trị", "Nơi học", "Đối tượng"],
    "no school where the source names none",
  );
  assert.match(entries[1].facts[3], /^Trường: Chỉ dành cho sinh viên của 21 trường: Đại học Quốc tế Miền đông .* Trường Đại học Bách khoa, ĐHQG-HCM$/);
});

test("deadlines that differ: the latest in a closed row, which counts the other source, and each source's own", { skip }, () => {
  const { cells, entries } = rows()["Học bổng Mitsubishi UFJ năm học 2026-2027"];
  assert.equal(cells[2], "Hạn nộp 04/11/2026 Xem thêm 1 nguồn khác");
  assert.deepEqual(
    entries.map(({ source, facts }) => [source, facts[0]]),
    [
      [IU, "Hạn nộp: 02/11/2026"],
      [CTSV, "Hạn nộp: 04/11/2026"],
    ],
  );
});

test("the markup-like string shows as text, and no element is made from it", { skip }, () => {
  const list = page.section("scholarship-list");
  assert.ok(list.includes("rèn luyện &lt;b&gt;tốt&lt;/b&gt; và"), "the string, escaped");
  assert.doesNotMatch(list, /<b>/);
});
