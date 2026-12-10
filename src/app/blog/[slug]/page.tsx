import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LuArrowLeft, LuCalendarDays, LuClock3, LuUserRound } from "react-icons/lu";
import { getAllBlogPosts, getBlogPost, getRelatedPosts } from "../../lib/blog";
import { PostCard } from "../../components/PostCard";
import { ShareBar } from "../../components/Blog/ShareBar";
import { Cta } from "../../components/Home/Cta";
import styles from "./style.module.scss";

const SITE = "https://www.farvalle.edu.br";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 600;

export async function generateStaticParams() {
  return (await getAllBlogPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return { title: "Blog" };
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  return {
    title,
    description,
    keywords: post.tags.length ? post.tags : undefined,
    authors: post.author ? [{ name: post.author }] : undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    robots: post.draft ? { index: false } : undefined,
    openGraph: {
      type: "article",
      locale: "pt_BR",
      siteName: "Farvalle — Faculdade Regional do Valle",
      title,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: post.date,
      modifiedTime: post.updated,
      section: post.category,
      tags: post.tags.length ? post.tags : undefined,
      images: post.cover ? [{ url: post.cover, alt: post.coverAlt }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: post.cover ? [post.cover] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) notFound();

  const related = await getRelatedPosts(post, 3);
  const url = `${SITE}/blog/${post.slug}`;
  const cover = post.cover ? (post.cover.startsWith("http") ? post.cover : `${SITE}${post.cover}`) : undefined;
  const isOrganization = !post.author || /equipe|farvalle/i.test(post.author);
  const publisher = {
    "@type": "CollegeOrUniversity",
    name: "Farvalle — Faculdade Regional do Valle",
    url: SITE,
    logo: { "@type": "ImageObject", url: `${SITE}/farvalle-logo.png` },
  };
  const graph: Record<string, unknown>[] = [
    {
      "@type": "BlogPosting",
      headline: post.title,
      description: post.seoDescription || post.excerpt,
      datePublished: post.date,
      dateModified: post.updated || post.date,
      mainEntityOfPage: url,
      url,
      inLanguage: "pt-BR",
      image: cover ? [cover] : undefined,
      articleSection: post.category,
      keywords: post.tags.length ? post.tags.join(", ") : undefined,
      wordCount: post.wordCount,
      author: isOrganization
        ? { "@type": "Organization", name: post.author || "Farvalle", url: SITE }
        : { "@type": "Person", name: post.author },
      publisher,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
        { "@type": "ListItem", position: 3, name: post.category, item: `${SITE}/blog/categoria/${post.categorySlug}` },
        { "@type": "ListItem", position: 4, name: post.title, item: url },
      ],
    },
  ];
  if (post.faq.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: post.faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`]/g, "") },
      })),
    });
  }
  const jsonLd = { "@context": "https://schema.org", "@graph": graph };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className={styles.article}>
        <header className={styles.header}>
          <div className={`fv-container ${styles.headerInner}`}>
            <nav className="fv-breadcrumb" aria-label="Você está em">
              <Link href="/">Início</Link>
              <span aria-hidden="true">›</span>
              <Link href="/blog">Blog</Link>
              <span aria-hidden="true">›</span>
              <Link href={`/blog/categoria/${post.categorySlug}`}>{post.category}</Link>
            </nav>
            {post.draft && <span className={styles.draft}>Rascunho — só aparece na prévia</span>}
            <Link href={`/blog/categoria/${post.categorySlug}`} className={styles.category}>
              {post.category}
            </Link>
            <h1 className={styles.title}>{post.title}</h1>
            {post.excerpt && post.source === "arquivo" && <p className={styles.lead}>{post.excerpt}</p>}
            <div className={styles.meta}>
              <span>
                <LuCalendarDays size={16} aria-hidden="true" />
                <time dateTime={post.date}>{post.dateLabel}</time>
              </span>
              <span>
                <LuClock3 size={16} aria-hidden="true" />
                {post.readingMinutes} min de leitura
              </span>
              {post.author && (
                <span>
                  <LuUserRound size={16} aria-hidden="true" />
                  {post.author}
                </span>
              )}
            </div>
          </div>
        </header>

        <div className={`fv-container ${styles.body}`}>
          {post.cover && (
            <figure className={styles.cover}>
              <Image
                src={post.cover}
                alt={post.coverAlt}
                width={1800}
                height={1125}
                priority
                quality={90}
                sizes="(max-width: 900px) 100vw, 900px"
                unoptimized={post.cover.startsWith("http")}
              />
            </figure>
          )}

          <div className={styles.prose} dangerouslySetInnerHTML={{ __html: post.html }} />

          {post.tags.length > 0 && (
            <ul className={styles.tags} aria-label="Assuntos">
              {post.tags.map((tag) => (
                <li key={tag}>#{tag}</li>
              ))}
            </ul>
          )}

          <div className={styles.footer}>
            <ShareBar url={url} title={post.title} />
            <Link href="/blog" className="fv-btn fv-btn--outline">
              <LuArrowLeft size={16} aria-hidden="true" /> Voltar para o blog
            </Link>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className={`fv-section ${styles.related}`} aria-labelledby="related-title">
          <div className="fv-container">
            <span className="fv-eyebrow">Leia também</span>
            <h2 id="related-title" className="fv-title">
              Mais do blog
            </h2>
            <div className={styles.relatedGrid}>
              {related.map((item) => (
                <PostCard key={item.slug} post={item} variant="tall" showCategory />
              ))}
            </div>
          </div>
        </section>
      )}

      <Cta compact />
    </>
  );
}
