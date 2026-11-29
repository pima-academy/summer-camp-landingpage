// The old site's `.html` URLs (#143): its own nav and footer linked `ve-chung-toi.html`, so
// those are the URLs visitors bookmarked and search engines found. Each is built as a file of
// that name, dist/<page>.html, holding a redirect to the page's URL in the rebuild. Not a page:
// no layout, noindex, and the sitemap leaves endpoints out.
import type { APIRoute, GetStaticPaths } from "astro";
import { htmlRedirects, redirectPage } from "../lib/old-urls.ts";

export const getStaticPaths = (() =>
  Object.entries(htmlRedirects).map(([page, to]) => ({ params: { page }, props: { to } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params, props, site }) =>
  new Response(redirectPage(`/${params.page}.html`, props.to, site!.href), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
