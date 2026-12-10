"use client";

import { useState } from "react";
import { AjusteBox, type TipoAjuste } from "../AjusteBox";
import { FotosEditor } from "../FotosEditor";
import { NexusRodape, NexusTopo } from "../NexusTopo";
import { PostAprovacao, type PostBase } from "../PostAprovacao";
import s from "../aprovacao.module.scss";

export type Etapa = "nexus" | "farvalle" | "aprovado";
export type PostPainel = PostBase & { etapa: Etapa; ajuste?: string; whatsapp: string };

type Props = { chave: string; posts: PostPainel[]; ligada: boolean; erro: string; responsavel: string };

export function PainelAprovacao({ chave, posts, ligada, erro, responsavel }: Props) {
  const [lista, setLista] = useState(posts);
  const [aberto, setAberto] = useState<{ slug: string; tipo: TipoAjuste } | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [fotosDe, setFotosDe] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Record<string, string>>({});

  const rotulo: Record<Etapa, string> = {
    nexus: "Aguardando você",
    farvalle: `Aguardando ${responsavel}`,
    aprovado: "Aprovado · agendado",
  };

  async function agir(p: PostPainel, acao: string, comentario = "") {
    setEnviando(p.slug);
    setAviso((a) => ({ ...a, [p.slug]: "" }));
    try {
      const r = await fetch("/api/blog/aprovar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chave, slug: p.slug, acao, comentario }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "Não deu certo. Tente de novo.");
      setLista((l) =>
        l.map((x) => (x.slug === p.slug ? { ...x, etapa: data.etapa, when: data.quando || x.when, avisoData: data.quando ? undefined : x.avisoData, ajuste: acao === "ajuste_nexus" ? comentario : acao === "voltar" ? x.ajuste : undefined } : x)),
      );
      const msg: Record<string, string> = {
        aprovar_nexus: data.enviadoAuto ? `Aprovado e enviado ao ${responsavel} pelo WhatsApp da Nexus ✓` : `Aprovado! Agora é só enviar para o ${responsavel} no WhatsApp.`,
        ajuste_nexus: "Pedido de ajuste anotado. O post fica parado até ser corrigido.",
        aprovar_final: `Aprovado! Entra no ar sozinho em ${data.quando || p.when}.`,
        voltar: "O post voltou para a sua aprovação.",
      };
      setAviso((a) => ({ ...a, [p.slug]: msg[acao] || "Feito." }));
      if (acao === "ajuste_nexus") setAberto(null);
    } catch (error) {
      setAviso((a) => ({ ...a, [p.slug]: error instanceof Error ? error.message : "Não deu certo." }));
    } finally {
      setEnviando(null);
    }
  }

  const conta = (e: Etapa) => lista.filter((p) => p.etapa === e).length;

  return (
    <div className={s.page}>
      <NexusTopo selo="Central de aprovação" id="top">
          <span className={s.eyebrow}>Blog da Farvalle</span>
          <h1 className={s.title}>Aprovação das postagens</h1>
          <ol className={s.passos}>
            <li>Você lê e aprova</li>
            <li>Vai pro {responsavel} no WhatsApp</li>
            <li>Ele aprova e o post entra no ar sozinho</li>
          </ol>
          {!ligada && <p className={s.alerta}>A aprovação ainda está sendo ligada no site. Por enquanto, só a leitura funciona.</p>}
          {erro && <p className={s.alerta}>{erro}</p>}
          {lista.length > 0 && (
            <div className={s.resumo}>
              <span className={`${s.status} ${s.nexus}`}>{conta("nexus")} aguardando você</span>
              <span className={`${s.status} ${s.farvalle}`}>
                {conta("farvalle")} com o {responsavel}
              </span>
              <span className={`${s.status} ${s.aprovado}`}>{conta("aprovado")} agendados</span>
            </div>
          )}
          {!erro && lista.length === 0 && <p className={s.lead}>Nenhum post em aprovação. Tudo em dia!</p>}
          <div className={s.grid}>
            {lista.map((p, i) => (
              <a key={p.slug} href={`#${p.slug}`} className={s.card}>
                <div className={s.cardImg}>
                  {p.cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover} alt={p.coverAlt} style={{ objectPosition: p.coverPosition || "50% 25%" }} loading="lazy" />
                  )}
                  <span className={s.num}>{i + 1}</span>
                </div>
                <div className={s.cardBody}>
                  <span className={s.cat}>{p.category}</span>
                  <h2>{p.title}</h2>
                  <small>{p.when}</small>
                  <span className={`${s.status} ${s[p.etapa]}`}>{rotulo[p.etapa]}</span>
                </div>
              </a>
            ))}
          </div>
      </NexusTopo>

      {lista.map((p, i) => (
        <PostAprovacao key={p.slug} post={p} numero={`Post ${i + 1} de ${lista.length}`}>
          <p className={s.situacao}>
            Situação: <b>{rotulo[p.etapa]}</b>
          </p>
          {p.ajuste && (
            <p className={s.ajusteNota}>
              <b>Ajuste pedido:</b> {p.ajuste}
            </p>
          )}
          <div className={s.botoes}>
            {p.etapa === "nexus" && (
              <>
                <button type="button" className={s.ok} disabled={!ligada || enviando === p.slug} onClick={() => agir(p, "aprovar_nexus")}>
                  {enviando === p.slug ? "Enviando..." : `✓ Aprovar e mandar pro ${responsavel}`}
                </button>
                <button type="button" className={s.aj} onClick={() => setAberto(aberto?.slug === p.slug && aberto.tipo === "texto" ? null : { slug: p.slug, tipo: "texto" })}>
                  ✎ Pedir ajuste no texto
                </button>
                <button type="button" className={s.aj} onClick={() => setAberto(aberto?.slug === p.slug && aberto.tipo === "foto" ? null : { slug: p.slug, tipo: "foto" })}>
                  📷 Pedir outra foto
                </button>
              </>
            )}
            {p.etapa === "farvalle" && (
              <>
                <a className={s.wa} href={p.whatsapp} target="_blank" rel="noopener noreferrer">
                  Enviar pro {responsavel} no WhatsApp
                </a>
                <button type="button" className={s.aj} disabled={!ligada || enviando === p.slug} onClick={() => agir(p, "aprovar_final")}>
                  Aprovar no lugar dele
                </button>
                <button type="button" className={s.desfazer} disabled={!ligada || enviando === p.slug} onClick={() => agir(p, "voltar")}>
                  Trazer de volta
                </button>
              </>
            )}
            {p.etapa === "aprovado" && (
              <button type="button" className={s.desfazer} disabled={!ligada || enviando === p.slug} onClick={() => agir(p, "voltar")}>
                Desfazer aprovação
              </button>
            )}
            <button type="button" className={s.aj} onClick={() => setFotosDe(fotosDe === p.slug ? null : p.slug)}>
              🖼️ Fotos e galeria
            </button>
          </div>
          {fotosDe === p.slug && <FotosEditor slug={p.slug} auth={{ chave }} capa={p.cover} galeria={p.gallery} posicao={p.galleryPosition} />}
          {aberto?.slug === p.slug && (
            <AjusteBox key={aberto.tipo} tipo={aberto.tipo} enviando={enviando === p.slug} rotulo="Salvar pedido" onEnviar={(c) => agir(p, "ajuste_nexus", c)} />
          )}
          {aviso[p.slug] && (
            <p className={s.aviso} role="status">
              {aviso[p.slug]}
            </p>
          )}
        </PostAprovacao>
      ))}
      <NexusRodape />
    </div>
  );
}
