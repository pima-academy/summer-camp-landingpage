// Drives the built home page in headless Chromium to check the Footer's layout and hover
// states. Needs a fresh `npm run build`; skipped when dist/ is missing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { distSkip as skip, pagesInBrowser } from "./built-site.mjs";

const openPage = pagesInBrowser();
const open = (width) => openPage("/", { width });

// The brand cell is the logo link's grid item: the first child of the footer's top grid.
const brandCell = (page) =>
  page.evaluate(() => {
    const logo = document.querySelector('footer a[aria-label="PiMA Academy, trang chủ"]');
    const cell = logo.parentElement;
    return { cell: cell.getBoundingClientRect().width, row: cell.parentElement.getBoundingClientRect().width };
  });

test("the footer's logo-and-name cell spans its row when stacked (≤ 991 px), and sits beside the link columns above", { skip }, async () => {
  const page = await open(390);
  for (const width of [390, 600, 768, 991, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const { cell, row } = await brandCell(page);
    if (width <= 991) assert.ok(Math.abs(cell - row) <= 1, `${width} px: cell ${cell} px, row ${row} px`);
    else assert.ok(cell < row / 2, `${width} px: beside the link columns: cell ${cell} px, row ${row} px`);
  }
  await page.context().close();
});

/** Waits until the colour transitions a hover or its end started have run. */
const transitionsDone = (page) =>
  page.evaluate(async () => {
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    await Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {})));
  });

test("in the footer only links change colour on hover", { skip }, async () => {
  const page = await open(1440);
  const colourOf = (locator) => locator.evaluate((el) => getComputedStyle(el).color);
  const hovered = async (locator) => {
    const before = await colourOf(locator);
    await locator.hover();
    await transitionsDone(page);
    const after = await colourOf(locator);
    await page.mouse.move(0, 0);
    await transitionsDone(page);
    return before !== after;
  };
  const footer = page.locator("footer");
  for (const label of ["Facebook", "Email", "Địa chỉ"]) {
    assert.equal(await hovered(footer.getByText(label, { exact: true })), false, `"${label}" is a label`);
  }
  const address = footer.locator(".contact").last().locator("div > div").last();
  assert.equal(await address.evaluate((el) => el.closest("a")), null, "the address is not a link");
  assert.equal(await hovered(address), false, "the address text");
  assert.equal(await hovered(footer.locator('a[href^="mailto:"]')), true, "the email link");
  assert.equal(await hovered(footer.locator("ul a").first()), true, "a column link");
  await page.context().close();
});
