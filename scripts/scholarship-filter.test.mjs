// The filters of /hoc-bong/ as plain functions (src/lib/scholarship-filter.ts). What they do on the page is in
// scripts/scholarship-calendar.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chosenWords, FILTERS, filtersFor, OTHER_SCHOOL, passes, SCHOOLS } from "../src/lib/scholarship-filter.ts";

/** Three schools of the menu, and two it lacks. */
const [A, B, C] = SCHOOLS;
const [X, Y] = ["Đại học Cần Thơ", "Đại học Hoa Sen"];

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

/** The options of the filter `name` that a scholarship of these listings passes, none of them over. */
const passed = (name, options, ...listings) => options.filter((value) => passes(listings, "2026-12-01", { [name]: value }));

test("a scholarship passes each kind of study one of its listings is for, and every kind when one does not say", () => {
  const kinds = (...studies) => passed("study", ["in-vietnam", "short-abroad", "degree-abroad"], ...studies.map((study) => ({ study })));
  assert.deepEqual(kinds(["in-vietnam"]), ["in-vietnam"]);
  assert.deepEqual(kinds(["degree-abroad", "short-abroad"]), ["short-abroad", "degree-abroad"]);
  assert.deepEqual(kinds(["in-vietnam"], ["short-abroad"]), ["in-vietnam", "short-abroad"]);
  assert.deepEqual(kinds(undefined), ["in-vietnam", "short-abroad", "degree-abroad"]);
});

test("a school shows the scholarships limited to it and those open to every school", () => {
  const schools = (...lists) => passed("school", [A, B, C, OTHER_SCHOOL], ...lists.map((schools) => ({ schools })));
  assert.deepEqual(schools([A, B]), [A, B]);
  assert.deepEqual(schools([A], [C]), [A, C]);
  assert.deepEqual(schools(undefined), [A, B, C, OTHER_SCHOOL]);
});

test("another school shows what is open to every school or names a school the menu lacks, not what is only for the menu's", () => {
  const schools = (...lists) => passed("school", [A, B, OTHER_SCHOOL], ...lists.map((schools) => ({ schools })));
  assert.deepEqual(schools([A, B]), [A, B]);
  assert.deepEqual(schools([A, X]), [A, OTHER_SCHOOL]);
  assert.deepEqual(schools([X, Y]), [OTHER_SCHOOL], "no school of the menu is one of them");
});

test("a scholarship partly for learners in hardship passes both choices", () => {
  const choices = (hardship) => passed("hardship", ["required", "not-required"], { hardship });
  assert.deepEqual(["required", "partly", "not-required", undefined].map(choices), [
    ["required"],
    ["required", "not-required"],
    ["not-required"],
    ["required", "not-required"],
  ]);
});

test("a filter shows only when the sources state two of its options", () => {
  assert.deepEqual(names(filtersFor([[{ level: U }], [{ level: G }, {}]])), ["level"]);
  assert.deepEqual(names(filtersFor([[{ level: U }], [{}]])), []);
  assert.deepEqual(names(filtersFor([])), []);
  assert.deepEqual(names(filtersFor([[{ schools: [A] }], [{}]])), ["school"], "one school is enough: another school of the menu leaves it out");
  assert.deepEqual(names(filtersFor([[{ schools: [X] }]])), ["school"], "a school the menu lacks too");
  assert.deepEqual(names(filtersFor([[{}], [{ level: U }]])), [], "no listing names a school");
});

test("a filter does not show when every source that states a fact states all of its options", () => {
  assert.deepEqual(names(filtersFor([[{ hardship: "partly" }], [{ hardship: "partly" }, {}]])), []);
  assert.deepEqual(names(filtersFor([[{ hardship: "partly" }], [{ hardship: "not-required" }]])), ["hardship"]);
  assert.deepEqual(names(filtersFor([[{ study: ["degree-abroad", "short-abroad"] }]])), []);
});

test("the schools to choose from are the listed ones, whatever the snapshot names, by what tells their names apart, then another school", () => {
  const [school] = filtersFor([[{ schools: ["Trường Đại học Quốc tế, ĐHQG-HCM", "Học viện Ngân hàng"] }]]);
  assert.equal(school.menu, true);
  assert.deepEqual(school.options.map((o) => o.label), [
    "Đại học Bách khoa Hà Nội",
    "Trường Đại học Bách khoa, Đại học Đà Nẵng",
    "Trường Đại học Bách khoa, ĐHQG-HCM",
    "Trường Đại học Công nghệ Thông tin, ĐHQG-HCM",
    "Trường Đại học Công nghệ, ĐHQGHN",
    "Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM",
    "Trường Đại học Quốc tế, ĐHQG-HCM",
    "Trường khác",
  ]);
  assert.deepEqual(school.options.map((o) => o.value), [...school.options.slice(0, -1).map((o) => o.label), OTHER_SCHOOL]);
});

test("with several filters one source has to pass each one chosen", () => {
  const listings = [{ level: U, schools: [A, B] }];
  const ok = (choice) => passes(listings, "2026-12-01", choice);
  assert.deepEqual([ok({ level: U, school: B }), ok({ level: U, school: C }), ok({ level: G, school: B }), ok({ school: A })], [true, false, false, true]);
  const two = [{ level: U, schools: [A] }, { level: G, schools: [B] }];
  assert.equal(passes(two, "2026-12-01", { level: U, school: B }), false, "no one source is for both");
  assert.equal(passes(two, "2026-12-01", { level: G, school: B }), true);
  const all = { study: "in-vietnam", level: U, school: A, hardship: "required" };
  assert.deepEqual(Object.keys(all), names(FILTERS), "every filter");
  const one = { study: ["in-vietnam"], level: U, schools: [A], hardship: "partly" };
  assert.equal(passes([one], "2026-12-01", all), true);
  for (const other of [{ study: ["short-abroad"] }, { level: G }, { schools: [B] }, { hardship: "not-required" }]) {
    assert.equal(passes([{ ...one, ...other }], "2026-12-01", all), false, JSON.stringify(other));
  }
});

test("what the reader chose is worded by each filter's label and the option's, in the filters' order", () => {
  assert.deepEqual(chosenWords({}), []);
  assert.deepEqual(chosenWords({ level: "", school: "" }), []);
  assert.deepEqual(chosenWords({ hardship: "not-required", school: OTHER_SCHOOL, study: "short-abroad" }), [
    ["Nơi học", "Nước ngoài, ngắn hạn"],
    ["Trường đang học", "Trường khác"],
    ["Điều kiện hoàn cảnh", "Không yêu cầu"],
  ]);
});
