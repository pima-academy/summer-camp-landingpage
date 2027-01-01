// Runs apps-script/Code.gs in a Node vm with fake Apps Script globals
// (SpreadsheetApp, ContentService, LockService) and drives it through doPost.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../apps-script/Code.gs", import.meta.url), "utf8");

const HEADER = ["Thời điểm", "Trang", "Họ và tên", "Email", "Số điện thoại", "Đơn vị/Tổ chức", "Nội dung"];

const SUGGESTIONS = "Đề xuất học bổng";
const SUGGESTION_HEADER = ["Thời điểm", "Link", "Ghi chú"];

/**
 * Loads Code.gs against a fake Spreadsheet whose tabs are `tabs` ([name, rows], in order).
 * Returns doPost, the rows of the contact form's tab, and the rows of any tab by name.
 */
function loadTabs(tabs) {
  const sheets = tabs.map(([name, rows]) => fakeSheet(name, rows));
  const spreadsheet = {
    getSheets: () => [...sheets],
    getSheetByName: (name) => sheets.find((s) => s.getName() === name) ?? null,
    insertSheet: (name, index) => {
      const sheet = fakeSheet(name, []);
      sheets.splice(index, 0, sheet);
      return sheet;
    },
  };
  const context = {
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet, flush() {} },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (text) => ({ text, setMimeType() { return this; } }),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  const post = (parameter) => JSON.parse(context.doPost({ parameter }).text);
  return { post, names: () => sheets.map((s) => s.getName()), rowsOf: (name) => sheets.find((s) => s.getName() === name)?.rows };
}

function fakeSheet(name, initialRows) {
  const rows = initialRows.map((r) => [...r]);
  return { rows, getName: () => name, getLastRow: () => rows.length, appendRow: (row) => rows.push([...row]) };
}

/** Code.gs with the contact form's tab alone, as it was first deployed. */
function load(initialRows = []) {
  const { post, rowsOf } = loadTabs([["Trang tính1", initialRows]]);
  return { post, rows: rowsOf("Trang tính1") };
}

const valid = {
  page: "/lien-he/",
  name: "Nguyễn Văn A",
  email: "a@example.com",
  phone: "0909 000 000",
  organization: "Trường THPT X",
  message: "Xin chào PiMA",
};

test("a valid submission writes the header to an empty tab, then one row", () => {
  const { post, rows } = load();
  assert.deepEqual(post(valid), { ok: true });
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], HEADER);
  const [time, ...rest] = rows[1];
  assert.ok(time instanceof Date || Object.prototype.toString.call(time) === "[object Date]");
  assert.deepEqual(rest, ["/lien-he/", "Nguyễn Văn A", "a@example.com", "0909 000 000", "Trường THPT X", "Xin chào PiMA"]);
});

test("the header is not written again when the tab already has rows", () => {
  const { post, rows } = load([HEADER]);
  assert.deepEqual(post(valid), { ok: true });
  assert.equal(rows.length, 2);
  assert.equal(rows[1][2], "Nguyễn Văn A");
});

test("optional fields may be missing", () => {
  const { post, rows } = load([HEADER]);
  const { phone, organization, ...rest } = valid;
  assert.deepEqual(post(rest), { ok: true });
  assert.deepEqual(rows[1].slice(4, 6), ["", ""]);
});

test("a missing or blank required field is rejected and nothing is written", () => {
  for (const field of ["name", "email", "message"]) {
    for (const value of [undefined, "", "   "]) {
      const { post, rows } = load([HEADER]);
      const params = { ...valid, [field]: value };
      if (value === undefined) delete params[field];
      assert.deepEqual(post(params), { ok: false }, `${field}=${JSON.stringify(value)}`);
      assert.equal(rows.length, 1);
    }
  }
});

test("an invalid email is rejected", () => {
  const { post, rows } = load([HEADER]);
  assert.deepEqual(post({ ...valid, email: "not-an-email" }), { ok: false });
  assert.equal(rows.length, 1);
});

test("a filled honeypot is dropped silently: ok, but nothing written", () => {
  const { post, rows } = load([HEADER]);
  assert.deepEqual(post({ ...valid, website: "http://spam.example" }), { ok: true });
  assert.equal(rows.length, 1);
});

test("an empty honeypot is accepted", () => {
  const { post, rows } = load([HEADER]);
  assert.deepEqual(post({ ...valid, website: "" }), { ok: true });
  assert.equal(rows.length, 2);
});

test("values starting with = + - @ are written as text, not formulas", () => {
  const { post, rows } = load([HEADER]);
  post({
    ...valid,
    name: "=HYPERLINK(\"http://x\")",
    phone: "+84 90 955 1721",
    organization: "-1+1",
    message: "@SUM(A1)",
  });
  assert.deepEqual(rows[1].slice(2, 7), [
    "'=HYPERLINK(\"http://x\")",
    "a@example.com",
    "'+84 90 955 1721",
    "'-1+1",
    "'@SUM(A1)",
  ]);
});

test("values are trimmed and capped at the form's maxlength", () => {
  const { post, rows } = load([HEADER]);
  post({ ...valid, name: `  ${"a".repeat(300)}  `, message: "b".repeat(6000) });
  assert.equal(rows[1][2].length, 256);
  assert.equal(rows[1][6].length, 5000);
});

test("a request without parameters answers ok: false", () => {
  const { post, rows } = load([HEADER]);
  assert.deepEqual(post({}), { ok: false });
  assert.equal(rows.length, 1);
});

// ---- Scholarship suggestions (form=scholarship) ------------------------------------------------

const suggestion = { form: "scholarship", page: "/hoc-bong/", link: "https://truong.edu.vn/hoc-bong?id=1", note: "Cho sinh viên năm nhất" };

test("a scholarship suggestion goes to a tab of its own, made after the contact form's, with its header", () => {
  const { post, names, rowsOf } = loadTabs([["Trang tính1", [HEADER]]]);
  assert.deepEqual(post(suggestion), { ok: true });
  assert.deepEqual(names(), ["Trang tính1", SUGGESTIONS]);
  const [header, [time, ...rest]] = rowsOf(SUGGESTIONS);
  assert.deepEqual(header, SUGGESTION_HEADER);
  assert.equal(Object.prototype.toString.call(time), "[object Date]");
  assert.deepEqual(rest, ["https://truong.edu.vn/hoc-bong?id=1", "Cho sinh viên năm nhất"]);
  assert.equal(rowsOf("Trang tính1").length, 1, "nothing in the contact form's tab");
});

test("a second suggestion is added to the same tab, without a second header", () => {
  const { post, names, rowsOf } = loadTabs([["Trang tính1", [HEADER]]]);
  post(suggestion);
  post({ ...suggestion, link: "https://quy.vn/b" });
  assert.equal(names().length, 2);
  assert.deepEqual(rowsOf(SUGGESTIONS).map((r) => r[1]), ["Link", "https://truong.edu.vn/hoc-bong?id=1", "https://quy.vn/b"]);
});

test("a contact submission stays out of the suggestions' tab, even when someone moved that tab first", () => {
  const { post, rowsOf } = loadTabs([[SUGGESTIONS, [SUGGESTION_HEADER]], ["Trang tính1", [HEADER]]]);
  assert.deepEqual(post(valid), { ok: true });
  assert.equal(rowsOf("Trang tính1").length, 2);
  assert.equal(rowsOf(SUGGESTIONS).length, 1);
});

test("a suggestion needs only its link, and a link without a scheme gets https://", () => {
  const { post, rowsOf } = loadTabs([["Trang tính1", []]]);
  assert.deepEqual(post({ form: "scholarship", link: "  truong.edu.vn/hoc-bong " }), { ok: true });
  assert.deepEqual(post({ form: "scholarship", link: "HTTP://quy.vn" }), { ok: true });
  for (const link of ["https://quy.vn:8080/a", "quy.vn?id=1", "https://medium.com/@quy/hoc-bong", "https://quy.vn/học-bổng"]) {
    assert.deepEqual(post({ form: "scholarship", link }), { ok: true }, link);
  }
  assert.deepEqual(rowsOf(SUGGESTIONS).slice(1, 3).map((r) => r.slice(1)), [["https://truong.edu.vn/hoc-bong", ""], ["HTTP://quy.vn", ""]]);
});

test("a suggestion without a web link is rejected and nothing is written", () => {
  for (const link of [undefined, "", "   ", "học bổng Vallet", "=HYPERLINK(\"http://x.vn\")", "javascript:alert(1.2)", "ftp://a.vn/b", "ban@truong.edu.vn", "ten.ho@gmail.com", "https://"]) {
    const { post, names } = loadTabs([["Trang tính1", [HEADER]]]);
    assert.deepEqual(post({ ...suggestion, link }), { ok: false }, JSON.stringify(link));
    assert.deepEqual(names(), ["Trang tính1"]);
  }
});

test("a suggestion's note is written as text and capped; a filled honeypot is dropped", () => {
  const { post, rowsOf } = loadTabs([["Trang tính1", [HEADER]]]);
  assert.deepEqual(post({ ...suggestion, website: "spam" }), { ok: true });
  assert.equal(rowsOf(SUGGESTIONS), undefined);
  post({ ...suggestion, note: "=1+1" });
  post({ ...suggestion, note: "a".repeat(3000) });
  assert.equal(rowsOf(SUGGESTIONS)[1][2], "'=1+1");
  assert.equal(rowsOf(SUGGESTIONS)[2][2].length, 2000);
});
