import {
  aprovacaoLigada,
  chaveValida,
  dataAoAprovar,
  etapaDe,
  linkDiretor,
  linkListaDiretor,
  linkPainel,
  nomeResponsavel,
  SITE_URL,
  todosOsPosts,
} from "../../../lib/blog-aprovacao";

export const dynamic = "force-dynamic";

/**
 * Leitura para o n8n (ciclo mensal do blog): situação dos posts, links do painel e do diretor.
 * Só responde com o cabeçalho x-blog-chave certo (a mesma chave do painel, guardada como credencial no n8n).
 */
export async function GET(request: Request) {
  if (!chaveValida(request.headers.get("x-blog-chave"))) return Response.json({ error: "Não autorizado." }, { status: 403 });
  if (!aprovacaoLigada()) return Response.json({ error: "Aprovação não configurada." }, { status: 503 });
  const todos = await todosOsPosts();
  const agora = Date.now();
  const posts = todos
    .filter((p) => p.draft || new Date(p.date).getTime() > agora - 3 * 86_400_000)
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((p) => {
      const etapa = etapaDe(p);
      const prevista = p.draft ? dataAoAprovar(p, todos) : null;
      return {
        slug: p.slug,
        titulo: p.title,
        etapa,
        data: p.date,
        data_se_aprovar: prevista?.iso || p.date,
        data_fixa: p.fixedDate,
        expirado: Boolean(prevista?.expirado),
        ajuste: Boolean(p.adjustNote),
        url: `${SITE_URL}/blog/${p.slug}`,
        link_diretor: etapa === "farvalle" ? linkDiretor(p.slug) : null,
      };
    });
  return Response.json(
    {
      cliente: "farvalle",
      nome: "Farvalle",
      responsavel: nomeResponsavel(),
      painel: linkPainel(),
      lista_diretor: linkListaDiretor(),
      agora: new Date(agora).toISOString(),
      posts,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
