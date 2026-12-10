import type { ReactNode } from "react";
import postStyles from "../[slug]/style.module.scss";
import s from "./aprovacao.module.scss";

export type PostBase = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  cover?: string;
  coverAlt: string;
  coverPosition?: string;
  html: string;
  when: string;
  seoTitle: string;
  seoDescription: string;
  gallery: { src: string; url: string }[];
  galleryPosition: "meio" | "fim";
  /** Aviso quando a data muda ao aprovar (atraso) ou quando a data comemorativa passou. */
  avisoData?: string;
};

/** Post completo, como vai aparecer no site, com a área de ações embaixo. */
export function PostAprovacao({ post: p, numero, children }: { post: PostBase; numero?: string; children: ReactNode }) {
  return (
    <article id={p.slug} className={s.post}>
      <div className={s.postHead}>
        {numero && <span className={s.n}>{numero}</span>}
        <span className={s.cat}>{p.category}</span>
        <h2 className={s.postTitle}>{p.title}</h2>
        <p className={s.lead}>{p.excerpt}</p>
        <p className={s.when}>Publica: {p.when}</p>
        {p.avisoData && <p className={s.avisoData}>{p.avisoData}</p>}
        <details className={s.seo}>
          <summary>Como aparece no Google</summary>
          <span className={s.gt}>{p.seoTitle}</span>
          <span className={s.gd}>{p.seoDescription}</span>
        </details>
      </div>
      {p.cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={s.capa} src={p.cover} alt={p.coverAlt} style={{ objectPosition: p.coverPosition || "50% 25%" }} loading="lazy" />
      )}
      <div className={postStyles.prose} dangerouslySetInnerHTML={{ __html: p.html }} />
      <div className={s.acoes}>{children}</div>
      {numero && (
        <a className={s.topo} href="#top">
          ↑ Voltar à lista
        </a>
      )}
    </article>
  );
}
