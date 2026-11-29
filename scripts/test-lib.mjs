// Shared helpers for scripts/*.test.mjs: the skip rule, file walking, the blog posts read from
// src/content/blog/, and pure markup helpers. Not a test file itself (no `.test.` in the name).
// Reaching the built site (dist/) is built-site.mjs.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Repo root, with a trailing separator. */
export const root = fileURLToPath(new URL("../", import.meta.url));

/**
 * `skip` option for tests that need the build: false when `built`, else `reason`
 * (shown by `node --test`). In CI (`CI` set, as on GitHub Actions) a missing build
 * throws instead, so the test file fails rather than skipping silently.
 */
export function buildSkip(built, reason, env = process.env) {
  if (built) return false;
  if (env.CI) throw new Error(`${reason} (CI never skips build-dependent tests)`);
  return reason;
}

/** Every file under `dir`, recursively ([] when `dir` does not exist). */
export function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

// ---- The blog posts, read from the content folder (not through Astro) -----------------------

/** The scalar fields of a post's front matter (enough YAML for `key: value` lines). */
function frontMatter(file) {
  const yaml = readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  return Object.fromEntries(
    [...yaml.matchAll(/^(\w+):\s*(.*?)\s*$/gm)].map(([, key, value]) => [key, value.replace(/^(["'])(.*)\1$/, "$2")]),
  );
}

/**
 * Every post of src/content/blog/ (`<slug>/index.md` or `<slug>.md`, not the author guide
 * README.md) as `{ slug, ...front matter }`, by slug.
 */
export function blogPosts(content = join(root, "src/content/blog")) {
  return (existsSync(content) ? readdirSync(content, { withFileTypes: true }) : [])
    .map((e) =>
      e.isDirectory()
        ? { slug: e.name, file: join(content, e.name, "index.md") }
        : { slug: e.name.replace(/\.md$/, ""), file: join(content, e.name) },
    )
    .filter(({ file }) => file.endsWith(".md") && !file.endsWith("README.md") && existsSync(file))
    .map(({ slug, file }) => ({ slug, ...frontMatter(file) }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/** The non-draft posts, newest `date` first (posts of one day by slug). */
export const publishedBlogPosts = () =>
  blogPosts()
    .filter((p) => p.draft !== "true")
    .sort((a, b) => b.date.localeCompare(a.date));

/** The content of the first <main> of a page. */
export const mainOf = (html) => html.match(/<main[^>]*>([\s\S]*)<\/main>/)?.[1] ?? "";

/**
 * The markup of the section `name` of a page: its whole `<section data-section="name">` element,
 * a <section> nested inside it included ("" when the page has none).
 */
export function sectionOf(html, name) {
  const at = html.indexOf(`data-section="${name}"`);
  const start = html.lastIndexOf("<section", at);
  if (at < 0 || start < 0) return "";
  const tags = /<(\/?)section\b[^>]*>/g;
  tags.lastIndex = start;
  for (let depth = 0, m; (m = tags.exec(html)); ) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, tags.lastIndex);
  }
  return html.slice(start);
}

/** From the first `start` to the first `end` after it, both included ("" when either is missing). */
export function between(html, start, end) {
  const i = html.indexOf(start);
  const j = html.indexOf(end, i);
  return i < 0 || j < 0 ? "" : html.slice(i, j + end.length);
}

/** The `data-section` names of a fragment, in order (nested sections included). */
export const sectionNamesOf = (html) => [...html.matchAll(/data-section="([^"]+)"/g)].map((m) => m[1]);

/** The links of a fragment as `{ tag, href, text }`: the opening tag, its href and its visible text. */
export const linksIn = (html) =>
  [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map(([whole, inner]) => {
    const tag = whole.match(/^<a\b[^>]*>/)[0];
    return { tag, href: tag.match(/\shref="([^"]*)"/)?.[1], text: textOf(inner) };
  });

// The entities Astro escapes in text, back to their characters.
const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

/** The visible text of a fragment: tags dropped, entities read back, whitespace collapsed. */
export const textOf = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e])
    .replace(/\s+/g, " ")
    .trim();
