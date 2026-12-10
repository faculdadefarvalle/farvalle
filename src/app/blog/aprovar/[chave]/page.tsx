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
  todosOsPosts,
  dataAoAprovar,
  quando,
  htmlComFotos,
  urlFoto,
} from "../../../lib/blog-aprovacao";
import { PainelAprovacao, type PostPainel } from "./PainelAprovacao";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Aprovação do blog", robots: { index: false, follow: false, nocache: true } };


function avisoDaData(p: { draft: boolean; fixedDate: boolean; date: string }, prevista: { mudou: boolean; motivo?: string; expirado?: boolean }) {
  if (!p.draft) return undefined;
  if (prevista.expirado) return "⚠️ A data comemorativa deste post já passou. Ele não vai ao ar.";
  if (prevista.mudou)
    return prevista.motivo === "passou"
      ? "⏰ A data original passou. Se for aprovado agora, entra no próximo dia livre (data acima)."
      : "⏰ Esse dia já tem outro post agendado. Se for aprovado agora, entra no próximo dia livre (data acima).";
  return undefined;
}

type Props = { params: Promise<{ chave: string }> };

export default async function PainelPage({ params }: Props) {
  const { chave } = await params;
  if (!chaveValida(chave)) notFound();

  let posts: PostPainel[] = [];
  let erro = "";
  try {
    const todos = await todosOsPosts();
    posts = (await postsDoPainel(todos)).map((p) => {
      const prevista = dataAoAprovar(p, todos);
      const q = p.draft ? prevista.texto : quando(p.date);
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
        avisoData: avisoDaData(p, prevista),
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
