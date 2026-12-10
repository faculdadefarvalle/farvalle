import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  aprovacaoLigada,
  chaveValida,
  etapaDe,
  linkWhatsApp,
  mensagemParaDiretor,
  nomeResponsavel,
  numeroResponsavel,
  postsDoPainel,
  quando,
  htmlComFotos,
  urlFoto,
} from "../../../lib/blog-aprovacao";
import { PainelAprovacao, type PostPainel } from "./PainelAprovacao";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Aprovação do blog", robots: { index: false, follow: false, nocache: true } };

type Props = { params: Promise<{ chave: string }> };

export default async function PainelPage({ params }: Props) {
  const { chave } = await params;
  if (!chaveValida(chave)) notFound();

  let posts: PostPainel[] = [];
  let erro = "";
  try {
    posts = (await postsDoPainel()).map((p) => {
      const q = quando(p.date);
      return {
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
        when: q,
        etapa: etapaDe(p),
        ajuste: p.adjustNote,
        seoTitle: `${p.seoTitle || p.title} | Farvalle`,
        seoDescription: p.seoDescription || p.excerpt,
        whatsapp: linkWhatsApp(numeroResponsavel(), mensagemParaDiretor(p, q)),
      };
    });
  } catch (error) {
    console.error("[blog/aprovar] painel", error);
    erro = "Não foi possível carregar os posts agora. Atualize a página em instantes.";
  }
  return <PainelAprovacao chave={chave} posts={posts} ligada={aprovacaoLigada()} erro={erro} responsavel={nomeResponsavel()} />;
}
