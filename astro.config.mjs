// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { unified } from "@astrojs/markdown-remark";
import { mathRehypePlugins, mathRemarkPlugins } from "./src/lib/markdown-math.ts";
import rehypeFigures from "./src/lib/rehype-figures.ts";

export default defineConfig({
  site: "https://pimavn.com",
  integrations: [sitemap()],
  // Blog posts (src/content/blog/, ADR 0007) go through remark/rehype.
  markdown: {
    // Code blocks: Shiki colours them with CSS variables, which PostBody points at the brand's
    // code colours (tokens.css), so they pass WCAG AA (#114).
    shikiConfig: { theme: "css-variables" },
    processor: unified({
      // Formulas: `$…$` and `$$…$$` typeset by KaTeX at build time (#112).
      remarkPlugins: [...mathRemarkPlugins],
      rehypePlugins: [
        ...mathRehypePlugins,
        // Body images as figures opening the post's Lightbox (#113).
        rehypeFigures,
      ],
    }),
  },
  // The removed camp pages and /chi-tiet-trai-he/ (#107) point to their camp archive pages,
  // the camp's old URLs to their new ones.
  // Astro builds each as an instant meta refresh with noindex and a canonical link, and the
  // sitemap leaves redirects out (scripts/redirects.test.mjs).
  redirects: {
    "/trai-he-toan-hoc-2025": "/trai-he-pima/2025/",
    "/trai-he-pima-2026": "/trai-he-pima/2026/",
    "/chi-tiet-trai-he": "/trai-he-pima/2024/",
    // The camp's pages moved from /trai-he-toan-hoc-pima/ when the camp took the name Trại hè PiMA.
    // One entry per year that had a page there; a dynamic redirect would drop the trailing slash.
    "/trai-he-toan-hoc-pima": "/trai-he-pima/",
    ...Object.fromEntries(
      ["2016", "2017", "2018", "2019", "2021", "2023", "2024", "2025", "2026"].map((year) => [
        `/trai-he-toan-hoc-pima/${year}`,
        `/trai-he-pima/${year}/`,
      ]),
    ),
  },
});
