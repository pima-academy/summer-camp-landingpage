// Drives the scholarship suggestion form of /hoc-bong/ in headless Chromium against a MOCKED
// endpoint, as contact-form.test.mjs does the contact form: no real Apps Script is ever called.
// What the two forms share (SheetForm: every kind of failure, the honeypot) is checked there; here,
// what a suggestion asks for, sends and says. Needs a fresh `npm run build`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { distSkip as skip, pagesInBrowser } from "./built-site.mjs";

const ENDPOINT = "https://script.google.com/macros/s/**";
const openPage = pagesInBrowser();

/** /hoc-bong/ with the endpoint answering `answer`; `requests` records what was sent. */
async function open({ answer = { ok: true }, width = 1280 } = {}) {
  const requests = [];
  const page = await openPage("/hoc-bong/", {
    width,
    height: 900,
    setup: (p) =>
      p.route(ENDPOINT, (route) => {
        requests.push(Object.fromEntries(new URLSearchParams(route.request().postData() ?? "")));
        return route.fulfill({
          contentType: "application/json",
          headers: { "access-control-allow-origin": "*" },
          body: JSON.stringify(answer),
        });
      }),
  });
  const section = page.locator('[data-section="scholarship-suggestion"]');
  return {
    page,
    requests,
    section,
    link: section.getByLabel("Link học bổng", { exact: true }),
    note: section.getByLabel("Ghi chú (không bắt buộc)", { exact: true }),
    send: section.getByRole("button", { name: "Gửi đề xuất", exact: true }),
    done: section.getByRole("status"),
    fail: section.getByRole("alert"),
  };
}

test("a link alone is enough: it is sent as a scholarship suggestion and the form thanks the reader", { skip }, async () => {
  const f = await open();
  await f.link.fill("https://truong.edu.vn/hoc-bong?id=1");
  await f.send.click();
  await f.done.waitFor({ state: "visible" });
  assert.match(await f.done.innerText(), /Đã gửi đề xuất/);
  assert.equal(await f.link.isVisible(), false);
  assert.deepEqual(f.requests, [
    { form: "scholarship", page: "/hoc-bong/", link: "https://truong.edu.vn/hoc-bong?id=1", note: "", website: "" },
  ]);

  await f.section.getByRole("button", { name: "Gửi đề xuất khác" }).click();
  assert.equal(await f.link.inputValue(), "");
  assert.equal(await f.link.evaluate((el) => el === document.activeElement), true);
});

test("the form asks for a link and a note, never a name or an email", { skip }, async () => {
  const { section } = await open();
  const names = await section.locator("input:visible:not([type=submit]), textarea").evaluateAll((els) =>
    els.filter((el) => !el.closest("[aria-hidden]")).map((el) => el.name),
  );
  assert.deepEqual(names, ["link", "note"]);
  assert.match(await section.innerText(), /không cần để lại tên hay email/);
});

test("a link without https:// is accepted; text that is no link is not sent", { skip }, async () => {
  const f = await open();
  for (const bad of ["", "học bổng Vallet", "javascript:alert(1.2)", "ban@truong.edu.vn", "ten.ho@gmail.com"]) {
    await f.link.fill(bad);
    await f.send.click();
    assert.equal(await f.link.evaluate((el) => el.validity.valid), false, JSON.stringify(bad));
  }
  assert.equal(f.requests.length, 0);
  await f.link.fill(" truong.edu.vn/hoc-bong ");
  await f.note.fill("Hạn nộp cuối tháng");
  await f.send.click();
  await f.done.waitFor({ state: "visible" });
  assert.equal(f.requests[0].link.trim(), "truong.edu.vn/hoc-bong");
  assert.equal(f.requests[0].note, "Hạn nộp cuối tháng");
});

test("a suggestion that was not stored keeps the link and offers the email", { skip }, async () => {
  const f = await open({ answer: { ok: false } });
  await f.link.fill("https://truong.edu.vn/a");
  await f.send.click();
  await f.fail.waitFor({ state: "visible" });
  assert.match(await f.fail.innerText(), /Chưa gửi được đề xuất/);
  assert.equal(await f.fail.getByRole("link").getAttribute("href"), "mailto:contact@pimavn.com");
  assert.equal(await f.link.inputValue(), "https://truong.edu.vn/a");
});

test("the section fits the page at every width", { skip }, async () => {
  const { page, section } = await open();
  for (const width of [320, 390, 768, 991, 992, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const right = await section.locator("form").evaluate((el) => el.getBoundingClientRect().right);
    assert.ok(right <= width, `${width} px: the form ends at ${right} px`);
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= width, `${width} px: no sideways scroll`);
  }
});
