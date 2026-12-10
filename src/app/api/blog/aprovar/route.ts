import {
  adicionarNaGaleria,
  aprovacaoLigada,
  dataAoAprovar,
  dataCabecalho,
  todosOsPosts,
  lerFoto,
  posicaoDaGaleria,
  removerDaGaleria,
  trocarCapa,
  urlFoto,
  assinaturaValida,
  chaveValida,
  etapaDe,
  lerPost,
  linkWhatsApp,
  avisarN8n,
  linkDiretor,
  mensagemParaDiretor,
  mudarEtapa,
  numeroNexus,
  numeroResponsavel,
  quando,
  slugValido,
} from "../../../lib/blog-aprovacao";

export const dynamic = "force-dynamic";

/**
 * Ações:
 *  - aprovar_nexus  (chave)        nexus → farvalle; devolve o link de WhatsApp para o diretor
 *  - ajuste_nexus   (chave)        continua com a Nexus, guarda o pedido
 *  - aprovar_final  (chave ou s)   farvalle → aprovado (agendado)
 *  - ajuste_diretor (s)            farvalle → nexus, guarda o pedido; devolve o link de WhatsApp para a Nexus
 *  - voltar         (chave)        qualquer etapa → nexus (desfaz)
 *  - foto_capa / galeria_add / galeria_remover / galeria_posicao  (chave, ou s na etapa do diretor)
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const { acao, slug, chave, s } = body;
  const comentario = typeof body.comentario === "string" ? body.comentario.trim().slice(0, 2000) : "";

  if (!slugValido(slug)) return Response.json({ error: "Post inválido." }, { status: 400 });
  const ehNexus = chaveValida(chave);
  const ehDiretor = assinaturaValida(slug, s);
  if (!ehNexus && !ehDiretor) return Response.json({ error: "Link de aprovação inválido." }, { status: 403 });
  if (!aprovacaoLigada()) return Response.json({ error: "Aprovação ainda não configurada no site." }, { status: 503 });

  try {
    const post = await lerPost(slug);
    if (!post) return Response.json({ error: "Post não encontrado." }, { status: 404 });
    const etapa = etapaDe(post);

    const podeFotos = ehNexus || (ehDiretor && etapa === "farvalle");
    if (typeof acao === "string" && (acao.startsWith("foto_") || acao.startsWith("galeria_"))) {
      if (!podeFotos) return Response.json({ error: "Este post não está mais com você para mudar as fotos." }, { status: 409 });
      if (acao === "foto_capa" || acao === "galeria_add") {
        const foto = lerFoto(body.imagem);
        if (!foto) return Response.json({ error: "Foto inválida ou grande demais (máx. 3 MB)." }, { status: 400 });
        if (acao === "foto_capa") {
          const src = await trocarCapa(slug, foto);
          return Response.json({ ok: true, capa: urlFoto(src) });
        }
        const galeria = await adicionarNaGaleria(slug, foto);
        return Response.json({ ok: true, galeria: galeria.map((g) => ({ src: g, url: urlFoto(g) })) });
      }
      if (acao === "galeria_remover" && typeof body.src === "string") {
        const galeria = await removerDaGaleria(slug, body.src);
        return Response.json({ ok: true, galeria: galeria.map((g) => ({ src: g, url: urlFoto(g) })) });
      }
      if (acao === "galeria_posicao" && (body.posicao === "meio" || body.posicao === "fim")) {
        await posicaoDaGaleria(slug, body.posicao);
        return Response.json({ ok: true, posicao: body.posicao });
      }
      return Response.json({ error: "Ação de foto inválida." }, { status: 400 });
    }

    if (acao === "aprovar_nexus" && ehNexus) {
      await mudarEtapa(slug, "farvalle", { ajuste: null, motivo: "aprovado pela Nexus, enviado ao diretor" });
      const numero = numeroResponsavel();
      const prevista = dataAoAprovar(post, await todosOsPosts());
      const enviadoAuto = await avisarN8n("diretor", { slug, titulo: post.title, quando: prevista.texto, link: linkDiretor(slug) });
      return Response.json({ ok: true, etapa: "farvalle", enviadoAuto, whatsapp: linkWhatsApp(numero, mensagemParaDiretor(post, prevista.texto)) });
    }
    if (acao === "ajuste_nexus" && ehNexus) {
      if (!comentario) return Response.json({ error: "Escreva o que precisa mudar." }, { status: 400 });
      await mudarEtapa(slug, "nexus", { ajuste: comentario, motivo: "ajuste pedido pela Nexus" });
      return Response.json({ ok: true, etapa: "nexus" });
    }
    if (acao === "aprovar_final" && (ehNexus || (ehDiretor && etapa === "farvalle"))) {
      const prevista = dataAoAprovar(post, await todosOsPosts());
      if (prevista.expirado) {
        return Response.json({ error: "A data comemorativa deste post já passou, então ele não vai ao ar. Fale com a Nexus." }, { status: 409 });
      }
      await mudarEtapa(slug, "aprovado", {
        ajuste: null,
        data: prevista.mudou ? dataCabecalho(prevista.iso) : undefined,
        motivo: (ehNexus ? "aprovação final (Nexus)" : "aprovado pelo diretor") + (prevista.mudou ? `, data ajustada para ${dataCabecalho(prevista.iso)}` : ""),
      });
      return Response.json({ ok: true, etapa: "aprovado", quando: prevista.texto, dataMudou: prevista.mudou });
    }
    if (acao === "ajuste_diretor" && ehDiretor && etapa === "farvalle") {
      if (!comentario) return Response.json({ error: "Escreva o que precisa mudar." }, { status: 400 });
      await mudarEtapa(slug, "nexus", { ajuste: comentario, motivo: "ajuste pedido pelo diretor" });
      const texto = `Ajuste pedido no post do blog da Farvalle "${post.title}":\n\n${comentario}`;
      await avisarN8n("ajuste_diretor", { slug, titulo: post.title, comentario });
      return Response.json({ ok: true, etapa: "nexus", whatsapp: linkWhatsApp(numeroNexus(), texto) });
    }
    if (acao === "voltar" && ehNexus) {
      await mudarEtapa(slug, "nexus", { motivo: "voltou para a Nexus" });
      return Response.json({ ok: true, etapa: "nexus" });
    }
    if (ehDiretor && etapa !== "farvalle") {
      return Response.json({ error: etapa === "aprovado" ? "Este post já foi aprovado." : "Este post voltou para ajuste." }, { status: 409 });
    }
    return Response.json({ error: "Ação inválida." }, { status: 400 });
  } catch (error) {
    console.error("[blog/aprovar]", error);
    return Response.json({ error: "Não foi possível concluir agora. Tente de novo em instantes." }, { status: 502 });
  }
}
