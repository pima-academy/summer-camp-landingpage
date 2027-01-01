// The filters of /hoc-bong/ as plain functions (src/lib/scholarship-filter.ts). What they do on the page is in
// scripts/scholarship-calendar.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { filtersFor, passes } from "../src/lib/scholarship-filter.ts";

const [U, G] = ["undergraduate", "graduate"];
const names = (filters) => filters.map((f) => f.name);

test("a scholarship passes a level by its sources that are not over, and both when one of them states none", () => {
  const levels = (today, ...listings) =>
    [U, G].filter((level) => passes(listings.map(([deadline, level]) => ({ deadline, level })), today, { level }));
  const both = [["2026-12-04", U], ["2026-12-12", G]];
  assert.deepEqual(levels("2026-12-04", ...both), [U, G]);
  assert.deepEqual(levels("2026-12-05", ...both), [G], "the undergraduate source is over");
  assert.deepEqual(levels("2026-12-13", ...both), [U, G], "closed: every source's");
  assert.deepEqual(levels("2026-12-01", ["2026-12-04", U], ["2026-12-12"]), [U, G]);
  assert.deepEqual(levels("2026-12-05", ["2026-12-04", U], ["2026-12-12"]), [U, G], "only a source that is over states one");
  assert.deepEqual(levels("2026-12-05", ["2026-12-04"], ["2026-12-12", U]), [U], "the source that states none is over");
  assert.deepEqual(levels("2026-12-01", [undefined, undefined]), [U, G]);
});

test("nothing chosen, or all of a filter, lets every scholarship pass", () => {
  for (const choice of [{}, { level: "" }]) assert.equal(passes([{ level: U }], "2026-12-01", choice), true);
});

test("a filter shows only when the sources state two of its options", () => {
  assert.deepEqual(names(filtersFor([[{ level: U }], [{ level: G }, {}]])), ["level"]);
  assert.deepEqual(names(filtersFor([[{ level: U }], [{}]])), []);
  assert.deepEqual(names(filtersFor([])), []);
});

test("with several filters a scholarship has to pass each one chosen", () => {
  const filters = [
    { name: "level", label: "Bậc học", options: [], valuesOf: ({ level }) => (level ? [level] : []) },
    { name: "school", label: "Trường", options: [], valuesOf: ({ schools }) => schools ?? [] },
  ];
  const listings = [{ level: U, schools: ["A", "B"] }];
  const ok = (choice) => passes(listings, "2026-12-01", choice, filters);
  assert.deepEqual([ok({ level: U, school: "B" }), ok({ level: U, school: "C" }), ok({ level: G, school: "B" }), ok({ school: "A" })], [true, false, false, true]);
  const two = [{ level: U, schools: ["A"] }, { level: G, schools: ["B"] }];
  assert.equal(passes(two, "2026-12-01", { level: U, school: "B" }, filters), false, "no one source is for both");
  assert.equal(passes(two, "2026-12-01", { level: G, school: "B" }, filters), true);
});
