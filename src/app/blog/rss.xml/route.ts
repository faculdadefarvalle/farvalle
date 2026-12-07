import { getBlogSummaries } from "../../lib/blog";

export const revalidate = 600;

const SITE = "https://www.farvalle.edu.br";
const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const posts = (await getBlogSummaries()).filter((post) => !post.draft).slice(0, 30);
  const items = posts
    .map((post) => {
      const url = `${SITE}/blog/${post.slug}`;
      const cover = post.cover ? (post.cover.startsWith("http") ? post.cover : `${SITE}${post.cover}`) : "";
      return `    <item>
      <title>${esc(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <category>${esc(post.category)}</category>
      <description>${esc(post.excerpt)}</description>${cover ? `\n      <enclosure url="${esc(cover)}" type="image/jpeg" length="0" />` : ""}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Blog da Farvalle</title>
    <link>${SITE}/blog</link>
    <atom:link href="${SITE}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>Novidades, eventos e dicas da Faculdade Regional do Valle.</description>
    <language>pt-BR</language>
${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
