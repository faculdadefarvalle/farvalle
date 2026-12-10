import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { aprovacaoLigada, assinaturaValida, etapaDe, lerPost, nomeResponsavel, quando, slugValido, htmlComFotos, urlFoto } from "../../../../lib/blog-aprovacao";
import { DiretorAprovacao } from "./DiretorAprovacao";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Aprovação de post do blog", robots: { index: false, follow: false, nocache: true } };

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ s?: string }> };

export default async function DiretorPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { s } = await searchParams;
  if (!slugValido(slug) || !assinaturaValida(slug, s)) notFound();
  const p = await lerPost(slug);
  if (!p) notFound();
  return (
    <DiretorAprovacao
      assinatura={s as string}
      ligada={aprovacaoLigada()}
      nome={nomeResponsavel()}
      etapa={etapaDe(p)}
      post={{
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        category: p.category,
        cover: urlFoto(p.cover),
        coverAlt: p.coverAlt,
        coverPosition: p.coverPosition,
        html: htmlComFotos(p.html),
        gallery: p.gallery.map((g) => ({ src: g.src, url: urlFoto(g.src) || g.src })),
        galleryPosition: p.galleryPosition,
        when: quando(p.date),
        seoTitle: `${p.seoTitle || p.title} | Farvalle`,
        seoDescription: p.seoDescription || p.excerpt,
      }}
    />
  );
}
