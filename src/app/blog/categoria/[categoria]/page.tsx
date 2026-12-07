import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogList } from "../../../components/Blog/BlogList";
import { getBlogSummaries, getCategories } from "../../../lib/blog";

type Props = { params: Promise<{ categoria: string }> };

export const revalidate = 600;

export async function generateStaticParams() {
  return (await getCategories()).map((cat) => ({ categoria: cat.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoria } = await params;
  const cat = (await getCategories()).find((item) => item.slug === categoria);
  if (!cat) return { title: "Blog" };
  return {
    title: `${cat.name} — Blog`,
    description: `Posts de ${cat.name} no blog da Farvalle.`,
    alternates: { canonical: `/blog/categoria/${cat.slug}` },
  };
}

export default async function BlogCategoriaPage({ params }: Props) {
  const { categoria } = await params;
  const categories = await getCategories();
  const active = categories.find((item) => item.slug === categoria);
  if (!active) notFound();
  const posts = (await getBlogSummaries()).filter((post) => post.categorySlug === active.slug);
  return <BlogList posts={posts} categories={categories} activeCategory={active} />;
}
