import Image from "next/image";
import Link from "next/link";
import { LuArrowRight, LuNewspaper } from "react-icons/lu";
import type { BlogSummary } from "../../lib/blog";
import styles from "./style.module.scss";

type PostCardProps = {
  post: BlogSummary;
  /** "tall": capa mais alta (listagem do blog); padrão: faixa larga do layout aprovado da home. */
  variant?: "wide" | "tall";
  /** Mostra a categoria acima do título. */
  showCategory?: boolean;
};

export function PostCard({
  post,
  variant = "wide",
  showCategory = false,
}: PostCardProps) {
  const href = `/blog/${post.slug}`;
  return (
    <article
      className={`fv-card ${styles.card} ${variant === "tall" ? styles.tall : ""}`}
    >
      <div className={styles.inner}>
        <Link
          href={href}
          className={styles.media}
          aria-hidden="true"
          tabIndex={-1}
        >
          {post.cover ? (
            <Image
              src={post.cover}
              alt={post.coverAlt}
              width={1280}
              height={800}
              sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw"
              style={
                post.coverPosition
                  ? { objectPosition: post.coverPosition }
                  : undefined
              }
              unoptimized={post.cover.startsWith("http")}
            />
          ) : (
            <span className={styles.placeholder}>
              <LuNewspaper size={36} aria-hidden="true" />
            </span>
          )}
          {post.draft && <span className={styles.draft}>Rascunho</span>}
        </Link>
        <div className={styles.body}>
          <div className={styles.metaRow}>
            {showCategory && (
              <Link
                href={`/blog/categoria/${post.categorySlug}`}
                className={styles.category}
              >
                {post.category}
              </Link>
            )}
            <time dateTime={post.date} className={styles.date}>
              {post.dateLabel}
            </time>
          </div>
          <h3>
            <Link href={href}>{post.title}</Link>
          </h3>
          {post.excerpt && <p>{post.excerpt}</p>}
          <Link href={href} className={styles.more}>
            Ler mais <LuArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
