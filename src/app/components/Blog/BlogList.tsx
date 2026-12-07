import Image from "next/image";
import Link from "next/link";
import { LuArrowRight, LuChevronLeft, LuChevronRight, LuClock3, LuNewspaper, LuRss } from "react-icons/lu";
import { PageHero } from "../PageHero";
import { PostCard } from "../PostCard";
import { Cta } from "../Home/Cta";
import type { BlogSummary } from "../../lib/blog";
import styles from "./BlogList.module.scss";

type Category = { slug: string; name: string; count: number };

type BlogListProps = {
  posts: BlogSummary[];
  categories: Category[];
  activeCategory?: Category;
  page?: number;
  totalPages?: number;
  /** Destaque grande do post mais recente (só na primeira página do blog). */
  featured?: BlogSummary;
};

export function BlogList({ posts, categories, activeCategory, page = 1, totalPages = 1, featured }: BlogListProps) {
  const base = activeCategory ? `/blog/categoria/${activeCategory.slug}` : "/blog";
  const pageHref = (n: number) => (n <= 1 ? base : `/blog/pagina/${n}`);

  return (
    <>
      <PageHero
        crumbs={activeCategory ? [{ label: "Blog", href: "/blog" }, { label: activeCategory.name }] : [{ label: "Blog" }]}
        eyebrow={activeCategory ? `Blog · ${activeCategory.name}` : "Blog Farvalle"}
        title={activeCategory ? activeCategory.name : "Acontece na Farvalle"}
        text="Novidades, eventos, dicas de carreira e tudo o que movimenta a vida acadêmica da Farvalle."
        compact
      />

      <section className={`fv-section ${styles.section}`}>
        <div className="fv-container">
          {categories.length > 1 && (
            <nav className={styles.chips} aria-label="Categorias do blog">
              <Link href="/blog" className={!activeCategory ? styles.chipActive : styles.chip} aria-current={!activeCategory ? "page" : undefined}>
                Todos
              </Link>
              {categories.map((cat) => {
                const active = activeCategory?.slug === cat.slug;
                return (
                  <Link
                    key={cat.slug}
                    href={`/blog/categoria/${cat.slug}`}
                    className={active ? styles.chipActive : styles.chip}
                    aria-current={active ? "page" : undefined}
                  >
                    {cat.name}
                    <span className={styles.count}>{cat.count}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {featured && (
            <article className={`fv-card ${styles.featured}`}>
              <Link href={`/blog/${featured.slug}`} className={styles.featuredMedia} aria-hidden="true" tabIndex={-1}>
                {featured.cover ? (
                  <Image
                    src={featured.cover}
                    alt={featured.coverAlt}
                    width={1600}
                    height={1000}
                    priority
                    sizes="(max-width: 900px) 100vw, 60vw"
                    style={featured.coverPosition ? { objectPosition: featured.coverPosition } : undefined}
                    unoptimized={featured.cover.startsWith("http")}
                  />
                ) : (
                  <span className={styles.placeholder}>
                    <LuNewspaper size={48} aria-hidden="true" />
                  </span>
                )}
              </Link>
              <div className={styles.featuredBody}>
                <span className={styles.badge}>Mais recente</span>
                <Link href={`/blog/categoria/${featured.categorySlug}`} className={styles.category}>
                  {featured.category}
                </Link>
                <h2>
                  <Link href={`/blog/${featured.slug}`}>{featured.title}</Link>
                </h2>
                <p>{featured.excerpt}</p>
                <div className={styles.meta}>
                  <time dateTime={featured.date}>{featured.dateLabel}</time>
                  <span>
                    <LuClock3 size={14} aria-hidden="true" /> {featured.readingMinutes} min de leitura
                  </span>
                </div>
                <Link href={`/blog/${featured.slug}`} className="fv-btn fv-btn--primary">
                  Ler o post <LuArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          )}

          {posts.length ? (
            <div className={styles.grid}>
              {posts.map((post) => (
                <PostCard key={post.slug} post={post} variant="tall" showCategory />
              ))}
            </div>
          ) : !featured ? (
            <div className={`fv-card ${styles.empty}`}>
              <span className="fv-icon-circle">
                <LuNewspaper size={22} aria-hidden="true" />
              </span>
              <p>Ainda não há posts por aqui. Em breve, novidades da Farvalle!</p>
            </div>
          ) : null}

          {totalPages > 1 && (
            <nav className={styles.pagination} aria-label="Páginas do blog">
              {page > 1 ? (
                <Link href={pageHref(page - 1)} className={styles.pageBtn}>
                  <LuChevronLeft size={16} aria-hidden="true" /> Anteriores
                </Link>
              ) : (
                <span />
              )}
              <span className={styles.pageInfo}>
                Página {page} de {totalPages}
              </span>
              {page < totalPages ? (
                <Link href={pageHref(page + 1)} className={styles.pageBtn}>
                  Mais posts <LuChevronRight size={16} aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}

          <p className={styles.rss}>
            <a href="/blog/rss.xml">
              <LuRss size={14} aria-hidden="true" /> Assine o feed do blog
            </a>
          </p>
        </div>
      </section>

      <Cta compact />
    </>
  );
}
