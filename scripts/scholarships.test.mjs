// The scholarships page (spec #153, ADR 0008): the snapshot module (src/lib/scholarship-snapshot.ts),
// imported directly and fed small inline snapshots, and /hoc-bong/ as built from the fixture
// (SCHOLARSHIPS unset). The built-page tests need a fresh `npm run build`; skipped when dist/ is
// missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { scholarshipList } from "../src/lib/scholarship-snapshot.ts";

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

test("updatedAt is generatedAt in Vietnam time, HH:mm, dd/mm/yyyy", () => {
  assert.equal(scholarshipList(snapshot([], "2026-12-01T08:30:00+07:00")).updatedAt, "08:30, 01/12/2026");
  assert.equal(scholarshipList(snapshot([], "2026-12-01T18:05:00Z")).updatedAt, "01:05, 02/12/2026");
});
