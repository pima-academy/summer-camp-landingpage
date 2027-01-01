/**
 * pimavn.com forms backend: the contact form and the scholarship suggestion form.
 *
 * A Google Apps Script web app bound to the "pimavn.com – Liên hệ" Sheet.
 * Deploy: Execute as "Me", Who has access "Anyone". After any change, publish a
 * new version of the SAME deployment (Deploy > Manage deployments > Edit >
 * Version: New version) so the web app URL in src/data/site.ts stays valid.
 *
 * The site's SheetForm POSTs a form-urlencoded body (a CORS simple request). `form` says which form:
 *   (none), the contact form: page, name, email, phone, organization, message → the first tab
 *   "scholarship", a scholarship suggestion: link, note (its page is ignored) → the tab
 *     "Đề xuất học bổng", made by the script on the first suggestion
 * Both carry website (honeypot). The answer is JSON: { "ok": true } or { "ok": false }.
 */

var HEADER = ["Thời điểm", "Trang", "Họ và tên", "Email", "Số điện thoại", "Đơn vị/Tổ chức", "Nội dung"];

var SUGGESTION_TAB = "Đề xuất học bổng";
var SUGGESTION_HEADER = ["Thời điểm", "Link", "Ghi chú"];

// Same caps as the forms' maxlength attributes.
var MAX_LENGTH = { page: 256, name: 256, email: 256, phone: 256, organization: 256, message: 5000, link: 2048, note: 2000 };

var HONEYPOT = "website";

var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A web link, its scheme optional; the same rule as the suggestion form's `pattern`.
var LINK_PATTERN = /^(https?:\/\/)?[^\s\/:@?#]+\.[^\s\/:@?#]+([\/:?#]\S*)?$/i;

function doPost(e) {
  var params = (e && e.parameter) || {};

  // Bots that fill the hidden field get the same answer as people, but nothing is stored.
  if (clean(params[HONEYPOT], 256) !== "") return json({ ok: true });

  return json({ ok: params.form === "scholarship" ? saveSuggestion(params) : saveContact(params) });
}

/** Stores one contact form submission; false when a required field is missing or wrong. */
function saveContact(params) {
  var row = {
    page: clean(params.page, MAX_LENGTH.page),
    name: clean(params.name, MAX_LENGTH.name),
    email: clean(params.email, MAX_LENGTH.email),
    phone: clean(params.phone, MAX_LENGTH.phone),
    organization: clean(params.organization, MAX_LENGTH.organization),
    message: clean(params.message, MAX_LENGTH.message),
  };
  if (row.name === "" || row.message === "" || !EMAIL_PATTERN.test(row.email)) return false;

  append(contactSheet, HEADER, [row.page, row.name, row.email, row.phone, row.organization, row.message]);
  return true;
}

/** Stores one scholarship suggestion; false without a web link. Nothing about who sent it is asked or stored. */
function saveSuggestion(params) {
  var link = clean(params.link, MAX_LENGTH.link);
  if (!LINK_PATTERN.test(link)) return false;
  if (!/^https?:\/\//i.test(link)) link = "https://" + link;

  append(suggestionSheet, SUGGESTION_HEADER, [link, clean(params.note, MAX_LENGTH.note)]);
  return true;
}

/** The first tab that is not the suggestions', so that moving tabs around cannot mix the two. */
function contactSheet(spreadsheet) {
  return spreadsheet.getSheets().filter(function (sheet) {
    return sheet.getName() !== SUGGESTION_TAB;
  })[0];
}

/** The suggestions' tab, made after the others when it is not there. */
function suggestionSheet(spreadsheet) {
  return (
    spreadsheet.getSheetByName(SUGGESTION_TAB) ||
    spreadsheet.insertSheet(SUGGESTION_TAB, spreadsheet.getSheets().length)
  );
}

/** Adds a row, the time and then `values` as text, to the tab `findSheet` gives; `header` first when it is empty. */
function append(findSheet, header, values) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = findSheet(SpreadsheetApp.getActiveSpreadsheet());
    if (sheet.getLastRow() === 0) sheet.appendRow(header);
    sheet.appendRow([new Date()].concat(values.map(asText)));
    // Written before the lock goes, so the next request sees the tab and its header.
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

/** Trimmed string, capped at `max` characters; "" for a missing value. */
function clean(value, max) {
  if (value === undefined || value === null) return "";
  return String(value).trim().slice(0, max);
}

/**
 * Guards against formula injection: a cell value starting with = + - @ (or a
 * tab / carriage return) gets a leading apostrophe, so the Sheet stores it as
 * text. The apostrophe is not shown in the cell.
 */
function asText(value) {
  return /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
}

function json(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
