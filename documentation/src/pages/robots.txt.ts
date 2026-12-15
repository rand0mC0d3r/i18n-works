import type { APIRoute } from "astro";

export const GET: APIRoute = () => {
  const isVercel = process.env.VERCEL === "1";
  const sitemapUrl = isVercel
    ? "https://www.i18n-works.com/sitemap-index.xml"
    : "https://rand0mc0d3r.github.io/i18n-works/sitemap-index.xml";

  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
