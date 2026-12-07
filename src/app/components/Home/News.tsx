import Link from "next/link";
import { LuArrowRight, LuChevronRight } from "react-icons/lu";
import { getLatestBlogPosts } from "../../lib/blog";
import { PostCard } from "../PostCard";
import styles from "./News.module.scss";

type NewsProps = {
  title?: string;
};

export async function News({ title }: NewsProps) {
  const posts = await getLatestBlogPosts(3);

  return (
    <section className={`fv-section ${styles.section}`} aria-labelledby="news-title">
      <div className="fv-container">
        <div className={styles.head}>
          <div>
            <span className="fv-eyebrow">Blog Farvalle</span>
            <h2 id="news-title" className="fv-title">
              {title && title !== "Últimas Novidades" ? title : "Acontece na Farvalle"}
            </h2>
            <p className="fv-lead">Fique por dentro das novidades, eventos e iniciativas da nossa instituição.</p>
          </div>
          <Link href="/blog" className="fv-btn fv-btn--outline">
            Ver todos os posts <LuChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {posts.length ? (
          <div className={styles.grid}>
            {posts.map((post, index) => (
              <PostCard key={post.slug || index} post={post} />
            ))}
          </div>
        ) : (
          <div className={`fv-card ${styles.empty}`}>
            <p>Em breve, novidades da Farvalle por aqui.</p>
            <Link href="/blog">
              Ir para o blog <LuArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
