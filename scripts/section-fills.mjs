// The "a section never paints its own background" rule (docs/brand.md, "Sections, buttons and
// footer"), applied to section files: a band takes Section's `tone`, a card inside it takes a
// tone with `data-tone`. Used by scripts/sections.test.mjs. Not a test file itself.
import { styleBlocks } from "./astro-file.mjs";
import { parseCss } from "./guardrail-lib.mjs";

/**
 * Fills a section may still paint, because they are no tone: small shapes and marks, not a
 * band or a card. Each needs a reason here.
 */
export const SECTION_FILLS = {
  // PiMA Green marks: the timeline axis and dots (Milestone), the scholarship calendar's bars.
  "--color-background-accent": "timeline axis and dots, calendar bars",
  // The scholarship calendar's bars, its countdown tag and their legend (ScholarshipCalendar), chart colours.
  "--color-background-calendar-soon": "calendar bar and countdown tag, deadline close",
  "--color-background-calendar-past": "calendar bar, days already past",
  "--color-background-calendar-soon-past": "calendar bar, deadline close, days already past",
  "--color-background-calendar-deadline": "calendar bar, the dot of a deadline",
  // The dev-only "No items found." box of an empty CMS list (content gaps only).
  "--color-background-empty-list": "dev-only empty-list box",
  // The header row of a blog post's Markdown table (PostBody): generated markup takes no data-tone.
  "--color-background-table-header": "table header row",
  // A blog post's code blocks (PostBody): Shiki paints them through --astro-code-background.
  "--color-background-code": "code block panel",
  "--color-background-code-output": "code output panel",
};

// Shiki's css-variables theme paints a code block with --astro-code-background, so setting it is a fill.
const BACKGROUND = /^(background(-color)?|--astro-code-background)$/;

/** The background declarations of a section file that are not an allowed fill, as messages. */
export function sectionFillProblems(path, text) {
  const out = [];
  const visit = (nodes) =>
    nodes.forEach((n) => {
      if (n.type === "decl" && BACKGROUND.test(n.prop)) {
        // Colour tokens only; literal colours are the guardrail's business.
        const colours = [...n.value.matchAll(/var\(\s*(--color-[\w-]+)/g)].map((m) => m[1]);
        const ok = colours.every((name) => name in SECTION_FILLS);
        if (!ok) out.push(`${path}:${n.line} ${n.prop}: ${n.value} (use Section's tone or data-tone)`);
      }
      if (n.children) visit(n.children);
    });
  for (const { css, line } of styleBlocks(text)) visit(parseCss(css, line));
  return out;
}
