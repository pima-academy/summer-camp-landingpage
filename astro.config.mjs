// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { unified } from "@astrojs/markdown-remark";
import { mathRehypePlugins, mathRemarkPlugins } from "./src/lib/markdown-math.ts";
import rehypeFigures from "./src/lib/rehype-figures.ts";
import { redirects } from "./src/lib/old-urls.ts";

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
  // The old site's URLs that no longer hold a page (src/lib/old-urls.ts, #107, #143).
  // Astro builds each as an instant meta refresh with noindex and a canonical link, and the
  // sitemap leaves redirects out (scripts/redirects.test.mjs). Their `.html` forms are
  // src/pages/[page].html.ts.
  redirects,
});
