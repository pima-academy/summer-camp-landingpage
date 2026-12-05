// Text contrast (spec #56, "Readability beats the guidelines"): axe-core's `color-contrast` rule
// (WCAG AA: 4.5:1, 3:1 for large text) over the published pages, at 390 and 1440 px, plus the open
// "Chương trình" nav dropdown, which is hidden on page load, and 3:1 for every icon that is a
// control's only label (hamburger, caret, slider and calendar arrows). No known failures are allowed.
//
// Which pages: every kind of element of the site, a tag with one of its classes in a page's <main>
// ("div.bookcover", "pre.css-variables"), is checked on the first page that has it (PAGES). A page
// made of kinds already checked (another camp year, another post) adds nothing a colour could fail
// on; a new page or post with a new kind is covered by itself. A formula is one kind, "span.katex":
// the spans inside it are KaTeX's layout, in the formula's colour. Each page loads once, is checked at 390 px and
// then again resized to 1440 px; the pages are checked side by side.
//
// Text axe cannot decide (over an image, a gradient or a pseudo-element: its "incomplete"
// results) is listed as a test diagnostic and checked by eye.
//
// Needs a fresh `npm run build`; skipped when dist/ is missing or stale (fails in CI).
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { builtPage, distSkip as skip, pagesInBrowser, publishedPages } from "./built-site.mjs";

/** The kinds of element in a page's <main>: each tag with each of its classes ("div.bookcover"). */
function kindsOf(url) {
  const kinds = [];
  let formula = 0; // inside a formula: how many of its <span>s are open
  for (const [, close, tag, attributes] of builtPage(url).main.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/g)) {
    if (formula) {
      if (tag === "span") formula += close ? -1 : 1;
      continue;
    }
    if (close) continue;
    const classes = (attributes.match(/\sclass="([^"]*)"/)?.[1] ?? "").split(/\s+/).filter((c) => c && !c.startsWith("astro-"));
    kinds.push(...classes.map((c) => `${tag}.${c}`));
    if (tag === "span" && classes.includes("katex")) formula = 1;
  }
  return kinds;
}

/** The published pages that have a kind of element no page before them has. */
function pagesToCheck() {
  const seen = new Set();
  return publishedPages().filter((url) => {
    const fresh = kindsOf(url).filter((k) => !seen.has(k));
    fresh.forEach((k) => seen.add(k));
    return fresh.length > 0;
  });
}

const PAGES = skip ? [] : pagesToCheck();
const WIDTHS = [390, 1440];

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const openPage = pagesInBrowser();

/**
 * Opens `path` at `width` with motion reduced (so no section is caught half-faded in), offline
 * apart from the local server, every <details> unfolded, with axe loaded. Its lazy images need not
 * load: axe leaves text over an <img> undecided whether it has loaded or not.
 */
async function open(path, width) {
  // The scholarships page follows the real date: the fixture's own, so its open ones stay open.
  const setup = path === "/hoc-bong/" ? (page) => page.clock.setFixedTime(new Date("2026-12-01T09:00:00+07:00")) : undefined;
  const page = await openPage(path, { width, setup });
  // Folded text is text too.
  await page.evaluate(() => document.querySelectorAll("main details").forEach((d) => (d.open = true)));
  await page.addScriptTag({ content: axeSource });
  return page;
}

/** Resizes an open page to `width` and waits until it has laid out again. */
async function resize(page, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
}

/** axe's color-contrast results for the page (or `include`, a selector) as it stands. */
const contrast = (page, include) =>
  page.evaluate(async (include) => {
    const { violations, incomplete } = await window.axe.run(include ? { include: [include] } : document, {
      runOnly: { type: "rule", values: ["color-contrast"] },
    });
    const list = (results) =>
      results.flatMap((r) =>
        r.nodes.map((n) => {
          const d = n.any[0]?.data ?? {};
          const pair = d.fgColor ? `${d.fgColor} on ${d.bgColor} = ${d.contrastRatio}:1 (needs ${d.expectedContrastRatio})` : d.messageKey ?? "";
          return `${n.target.join(" ")}: ${pair}`;
        }),
      );
    return { violations: list(violations), incomplete: list(incomplete) };
  }, include);

describe("every text pair passes WCAG AA", { concurrency: true }, () => {
  for (const path of PAGES) {
    test(`on ${path} at ${WIDTHS.join(" and ")} px`, { skip }, async (t) => {
      const page = await open(path, WIDTHS[0]);
      for (const width of WIDTHS) {
        if (width !== WIDTHS[0]) await resize(page, width);
        const { violations, incomplete } = await contrast(page);
        for (const line of incomplete) t.diagnostic(`check by eye at ${width} px: ${line}`);
        assert.deepEqual(violations, [], `failing pairs on ${path} at ${width} px`);
      }
      await page.context().close();
    });
  }
});

test("every text pair of the open nav dropdown passes WCAG AA", { skip }, async () => {
  for (const width of WIDTHS) {
    const page = await open("/", width);
    if (width < 992) await page.click('[aria-controls="nav-menu"]');
    await page.click('[aria-controls^="nav-dropdown-list-"]');
    await page.waitForTimeout(500);
    const { violations } = await contrast(page, "header");
    assert.deepEqual(violations, [], `failing pairs in the nav at ${width} px`);
    await page.context().close();
  }
});

// Icons that are a control's only label (docs/brand.md, "Icons"): 3:1 against the background
// behind them (WCAG 1.4.11; axe checks text only). Selectors: [path, width, selector].
const CONTROL_ICONS = [
  ["/", 390, '[aria-controls="nav-menu"] svg'],
  ["/", 1440, '[aria-controls^="nav-dropdown-list-"] svg'],
  ["/", 1440, "[data-slider] [role=button] svg"],
  // A paging arrow of the scholarship calendar; the one that has nothing to page to is inactive (exempt).
  ["/hoc-bong/", 1440, '[data-section=scholarship-calendar] button:not([aria-disabled="true"]) svg'],
  ["/hoc-bong/", 390, '[data-section=scholarship-calendar] button:not([aria-disabled="true"]) svg'],
];

test("every icon that is a control's only label has 3:1 against its background", { skip }, async () => {
  for (const [path, width, selector] of CONTROL_ICONS) {
    const page = await open(path, width);
    const pairs = await page.$$eval(selector, (icons) => {
      /** [r, g, b, a] (0–1) of a computed colour: rgb()/rgba() or color(srgb …). */
      const parse = (c) => {
        const n = c.match(/[\d.]+/g).map(Number);
        const srgb = c.startsWith("color(");
        const [r, g, b] = srgb ? n.slice(0, 3) : n.slice(0, 3).map((v) => v / 255);
        return [r, g, b, n[3] ?? 1];
      };
      const lum = ([r, g, b]) =>
        [r, g, b]
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
          .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      return icons
        .filter((icon) => icon.getBoundingClientRect().width > 0)
        .map((icon) => {
          let bg = null;
          for (let e = icon; e && !bg; e = e.parentElement) {
            const c = parse(getComputedStyle(e).backgroundColor);
            if (c[3] > 0) bg = c;
          }
          bg ??= [1, 1, 1, 1];
          const fg = parse(getComputedStyle(icon).color);
          const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
          return { icon: icon.dataset.icon, fg: getComputedStyle(icon).color, ratio: (hi + 0.05) / (lo + 0.05) };
        });
    });
    assert.ok(pairs.length > 0, `${path} at ${width} px: no ${selector}`);
    for (const p of pairs) {
      assert.ok(p.ratio >= 3, `${path} at ${width} px: ${p.icon} (${p.fg}) is ${p.ratio.toFixed(2)}:1`);
    }
    await page.context().close();
  }
});

// The black-grid tone (docs/brand.md, "Sections, buttons and footer"): its ground is two
// colours, the black and the grid's lines, and axe leaves text over a background image undecided.
// So each text role is checked against both: 4.5:1, or 3:1 for the heading role, which the tone
// keeps for large headings.
test("every text role of the black-grid tone passes against the black and against the grid's lines", { skip }, async () => {
  const page = await open("/ve-chung-toi/", 1440);
  const ratios = await page.evaluate(() => {
    const band = document.querySelector('[data-tone="black-grid"]');
    if (!band) return null;
    const probe = document.createElement("span");
    band.append(probe);
    /** [r, g, b] (0–1) of a role token, as the band resolves it. */
    const rgb = (token) => {
      probe.style.color = `var(${token})`;
      const c = getComputedStyle(probe).color;
      const n = c.match(/[\d.]+/g).map(Number);
      return c.startsWith("color(") ? n.slice(0, 3) : n.slice(0, 3).map((v) => v / 255);
    };
    const lum = (c) =>
      c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => {
      const [hi, lo] = [lum(rgb(a)), lum(rgb(b))].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };
    const grounds = ["--color-background-black-grid", "--color-border-black-grid"];
    const roles = ["--color-text", "--color-text-heading", "--color-text-accent", "--color-text-muted", "--color-link", "--color-link-hover"];
    const found = roles.flatMap((role) => grounds.map((ground) => [role, ground, ratio(role, ground)]));
    probe.remove();
    return found;
  });
  assert.ok(ratios, "/ve-chung-toi/ has no black-grid section");
  for (const [role, ground, ratio] of ratios) {
    const min = role === "--color-text-heading" ? 3 : 4.5;
    assert.ok(ratio >= min, `${role} on ${ground} is ${ratio.toFixed(2)}:1, under ${min}:1`);
  }
  await page.context().close();
});

// Section tones (src/components/Section.astro): a card takes a tone with data-tone wherever it
// sits, so a light card inside a dark-green section has the roles it has on the page itself.
const ROLES = [
  "color",
  "--color-text",
  "--color-text-heading",
  "--color-text-accent",
  "--color-text-muted",
  "--color-link",
  "--color-link-hover",
  "--color-icon-control",
  "--color-icon-circle",
  "--color-icon-circle-glyph",
  "--color-focus-ring",
];

test("a light-tone card inside a dark-green section takes the light text roles", { skip }, async () => {
  const page = await open("/", 1440);
  const found = await page.evaluate((roles) => {
    const read = (el) => {
      const s = getComputedStyle(el);
      return Object.fromEntries(roles.map((r) => [r, (r === "color" ? s.color : s.getPropertyValue(r)).trim()]));
    };
    const card = (tone, parent) => {
      const el = document.createElement("div");
      el.dataset.tone = tone;
      parent.append(el);
      return el;
    };
    const dark = card("dark-green", document.body);
    return Object.fromEntries(
      ["white", "surface", "pale-lime"].map((tone) => [tone, { alone: read(card(tone, document.body)), inDark: read(card(tone, dark)) }]),
    );
  }, ROLES);
  for (const [tone, { alone, inDark }] of Object.entries(found)) {
    assert.deepEqual(inDark, alone, `${tone} card inside dark-green`);
  }
  await page.context().close();
});
