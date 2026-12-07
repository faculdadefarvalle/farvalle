import type { Metadata } from "next";
import { BlogList } from "../components/Blog/BlogList";
import { getBlogSummaries, getCategories, POSTS_PER_PAGE } from "../lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Blog da Farvalle: novidades, eventos, dicas de carreira e a vida acadêmica da Faculdade Regional do Valle.",
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
};

export const revalidate = 600;

export default async function BlogPage() {
  const [posts, categories] = await Promise.all([getBlogSummaries(), getCategories()]);
  const [featured, ...rest] = posts;
  const totalPages = Math.max(1, Math.ceil(rest.length / POSTS_PER_PAGE));
  return (
    <BlogList
      featured={featured}
      posts={rest.slice(0, POSTS_PER_PAGE)}
      categories={categories}
      page={1}
      totalPages={totalPages}
    />
  );
}
