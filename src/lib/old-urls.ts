// Where the old site's URLs now lead (#107, #143). Read by astro.config.mjs (its `redirects`)
// and by src/pages/[page].html.ts (the `.html` URLs).
// Plain, erasable TypeScript so astro.config.mjs and `node --test` can import it directly.

const campYears = ["2016", "2017", "2018", "2019", "2021", "2023", "2024", "2025", "2026"];

/**
 * Paths without `.html` that no longer hold a page, and their targets: Astro `redirects`.
 * The removed camp pages and /chi-tiet-trai-he/ point to their camp archive pages, the camp's
 * pages before it took the name Trại hè PiMA to their new URLs, and the old site's empty
 * "Sự kiện & Blog" page to the blog that replaced it.
 */
export const redirects: Record<string, string> = {
  "/trai-he-toan-hoc-2025": "/trai-he-pima/2025/",
  "/trai-he-pima-2026": "/trai-he-pima/2026/",
  "/chi-tiet-trai-he": "/trai-he-pima/2024/",
  "/su-kien-blog": "/blog/",
  "/trai-he-toan-hoc-pima": "/trai-he-pima/",
  // One entry per year that had a page there; a dynamic redirect would drop the trailing slash.
  ...Object.fromEntries(campYears.map((year) => [`/trai-he-toan-hoc-pima/${year}`, `/trai-he-pima/${year}/`])),
};

/**
 * The old site's published pages by their file name (its own links read `ve-chung-toi.html`),
 * and where each one's `.html` URL leads. The Webflow-only pages (`detail_*`, `style-guide`,
 * `401`) are left out: they answer 404. `index.html` needs no entry, the home page is that file.
 */
export const htmlRedirects: Record<string, string> = {
  "ve-chung-toi": "/ve-chung-toi/",
  "khoa-hoc": "/khoa-hoc/",
  "lien-he": "/lien-he/",
  "trai-he-toan-hoc-pima": "/trai-he-pima/",
  "trai-he-toan-hoc-2025": "/trai-he-pima/2025/",
  "trai-he-pima-2026": "/trai-he-pima/2026/",
  "chi-tiet-trai-he": "/trai-he-pima/2024/",
  "su-kien-blog": "/blog/",
};

/**
 * The page Astro writes for a redirect in a static build: an instant meta refresh, noindex, and a
 * canonical link to the target, which search engines treat as a permanent redirect (#86).
 */
export function redirectPage(from: string, to: string, site: string): string {
  const canonical = new URL(to, site).href;
  return (
    `<!doctype html><title>Redirecting to: ${to}</title>` +
    `<meta http-equiv="refresh" content="0;url=${to}">` +
    `<meta name="robots" content="noindex">` +
    `<link rel="canonical" href="${canonical}">` +
    `<body>\t<a href="${to}">Redirecting from <code>${from}</code> to <code>${to}</code></a></body>`
  );
}
