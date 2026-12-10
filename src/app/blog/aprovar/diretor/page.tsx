import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  dataAoAprovar,
  etapaDe,
  linkDiretor,
  listaDiretorValida,
  nomeResponsavel,
  todosOsPosts,
  urlFoto,
} from "../../../lib/blog-aprovacao";
import { NexusRodape, NexusTopo } from "../NexusTopo";
import s from "../aprovacao.module.scss";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Posts do blog para aprovar", robots: { index: false, follow: false, nocache: true } };

type Props = { searchParams: Promise<{ s?: string }> };

/** Lista do diretor: todos os posts que estão esperando o OK dele, cada um com o link individual de aprovação. */
export default async function ListaDiretorPage({ searchParams }: Props) {
  const { s: assinatura } = await searchParams;
  if (!listaDiretorValida(assinatura)) notFound();
  const todos = await todosOsPosts().catch(() => []);
  const lista = todos
    .filter((p) => etapaDe(p) === "farvalle")
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((p) => ({ p, prevista: dataAoAprovar(p, todos) }));
  const nome = nomeResponsavel();
  return (
    <div className={s.page}>
      <NexusTopo selo="Aprovação final">
        <span className={s.eyebrow}>Blog da Farvalle</span>
        <h1 className={s.title}>Olá, {nome}! Posts para aprovar</h1>
        {lista.length === 0 ? (
          <p className={s.lead}>Nenhum post esperando a sua aprovação agora. Obrigado!</p>
        ) : (
          <p className={s.lead}>
            {lista.length === 1 ? "Há 1 post esperando o seu OK." : `Há ${lista.length} posts esperando o seu OK.`} Toque em um post para ler, aprovar ou pedir
            ajuste.
          </p>
        )}
        <div className={s.grid}>
          {lista.map(({ p, prevista }, i) => (
            <a key={p.slug} href={linkDiretor(p.slug)} className={s.card}>
              <div className={s.cardImg}>
                {p.cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urlFoto(p.cover)} alt={p.coverAlt} style={{ objectPosition: p.coverPosition || "50% 25%" }} loading="lazy" />
                )}
                <span className={s.num}>{i + 1}</span>
              </div>
              <div className={s.cardBody}>
                <span className={s.cat}>{p.category}</span>
                <h2>{p.title}</h2>
                <small>{prevista.expirado ? "Data comemorativa já passou" : `Vai ao ar: ${prevista.texto}`}</small>
                <span className={`${s.status} ${s.farvalle}`}>Ler e aprovar</span>
              </div>
            </a>
          ))}
        </div>
      </NexusTopo>
      <NexusRodape />
    </div>
  );
}
