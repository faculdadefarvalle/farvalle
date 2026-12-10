import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { aprovacaoLigada, assinaturaValida, etapaDe, lerPost, nomeResponsavel, quando, slugValido, htmlComFotos, urlFoto, todosOsPosts, dataAoAprovar } from "../../../../lib/blog-aprovacao";
import { DiretorAprovacao } from "./DiretorAprovacao";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Aprovação de post do blog", robots: { index: false, follow: false, nocache: true } };


function avisoDaData(p: { draft: boolean; fixedDate: boolean; date: string }, prevista: { mudou: boolean; motivo?: string; expirado?: boolean }) {
  if (!p.draft) return undefined;
  if (prevista.expirado) return "⚠️ A data comemorativa deste post já passou. Ele não vai ao ar.";
  if (prevista.mudou)
    return prevista.motivo === "passou"
      ? "⏰ A data original passou. Se for aprovado agora, entra no próximo dia livre (data acima)."
      : "⏰ Esse dia já tem outro post agendado. Se for aprovado agora, entra no próximo dia livre (data acima).";
  return undefined;
}

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ s?: string }> };

export default async function DiretorPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { s } = await searchParams;
  if (!slugValido(slug) || !assinaturaValida(slug, s)) notFound();
  const p = await lerPost(slug);
  if (!p) notFound();
  const prevista = dataAoAprovar(p, await todosOsPosts());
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
        when: p.draft ? prevista.texto : quando(p.date),
        avisoData: avisoDaData(p, prevista),
        seoTitle: `${p.seoTitle || p.title} | Farvalle`,
        seoDescription: p.seoDescription || p.excerpt,
      }}
    />
  );
}
