import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BlogList } from "../../../components/Blog/BlogList";
import { getBlogSummaries, getCategories, POSTS_PER_PAGE } from "../../../lib/blog";

type Props = { params: Promise<{ pagina: string }> };

export const revalidate = 600;

export async function generateStaticParams() {
  const total = Math.max(1, Math.ceil(((await getBlogSummaries()).length - 1) / POSTS_PER_PAGE));
  return Array.from({ length: Math.max(0, total - 1) }, (_, i) => ({ pagina: String(i + 2) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pagina } = await params;
  return { title: `Blog — página ${pagina}`, alternates: { canonical: `/blog/pagina/${pagina}` } };
}

export default async function BlogPaginaPage({ params }: Props) {
  const { pagina } = await params;
  const page = Number(pagina);
  if (!Number.isInteger(page) || page < 1) notFound();
  if (page === 1) redirect("/blog");

  const [posts, categories] = await Promise.all([getBlogSummaries(), getCategories()]);
  const rest = posts.slice(1); // o mais recente fica em destaque na página 1
  const totalPages = Math.max(1, Math.ceil(rest.length / POSTS_PER_PAGE));
  if (page > totalPages) notFound();

  return (
    <BlogList
      posts={rest.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE)}
      categories={categories}
      page={page}
      totalPages={totalPages}
    />
  );
}
