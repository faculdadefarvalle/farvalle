"use client";

import { useState } from "react";
import { AjusteBox, type TipoAjuste } from "../../AjusteBox";
import { FotosEditor } from "../../FotosEditor";
import { NexusRodape, NexusTopo } from "../../NexusTopo";
import { PostAprovacao, type PostBase } from "../../PostAprovacao";
import s from "../../aprovacao.module.scss";

type Etapa = "nexus" | "farvalle" | "aprovado";
type Props = { assinatura: string; ligada: boolean; nome: string; etapa: Etapa; post: PostBase };

export function DiretorAprovacao({ assinatura, ligada, nome, etapa: inicial, post }: Props) {
  const [etapa, setEtapa] = useState<Etapa>(inicial);
  const [aberto, setAberto] = useState<TipoAjuste | null>(null);
  const [fotos, setFotos] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [quandoFinal, setQuandoFinal] = useState(post.when);

  async function agir(acao: "aprovar_final" | "ajuste_diretor", comentario = "") {
    setEnviando(true);
    setAviso("");
    try {
      const r = await fetch("/api/blog/aprovar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ s: assinatura, slug: post.slug, acao, comentario }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "Não deu certo. Tente de novo.");
      setEtapa(data.etapa);
      if (data.quando) setQuandoFinal(data.quando);
      if (acao === "ajuste_diretor") {
        setWhatsapp(data.whatsapp || "");
        setAberto(null);
      }
    } catch (error) {
      setAviso(error instanceof Error ? error.message : "Não deu certo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className={s.page}>
      <NexusTopo selo="Aprovação de post">
          <span className={s.eyebrow}>Blog da Farvalle</span>
          <h1 className={s.title}>Olá, {nome}! Aprove este post</h1>
          <p className={s.lead}>
            Leia o post do jeito que vai aparecer no site. Ao tocar em <b>Aprovar</b>, ele fica agendado e entra no ar sozinho na data marcada.
          </p>
          <div style={{ height: 28 }} />
      </NexusTopo>
      <PostAprovacao post={post}>
        {etapa === "farvalle" && (
          <>
            <div className={s.botoes}>
              <button type="button" className={s.ok} disabled={!ligada || enviando} onClick={() => agir("aprovar_final")}>
                {enviando ? "Enviando..." : "✓ Aprovar"}
              </button>
              <button type="button" className={s.aj} onClick={() => setAberto(aberto === "texto" ? null : "texto")}>
                ✎ Pedir ajuste no texto
              </button>
              <button type="button" className={s.aj} onClick={() => setAberto(aberto === "foto" ? null : "foto")}>
                📷 Pedir outra foto
              </button>
              <button type="button" className={s.aj} onClick={() => setFotos(!fotos)}>
                🖼️ Fotos e galeria
              </button>
            </div>
            {fotos && <FotosEditor slug={post.slug} auth={{ s: assinatura }} capa={post.cover} galeria={post.gallery} posicao={post.galleryPosition} />}
            {aberto && <AjusteBox key={aberto} tipo={aberto} enviando={enviando} rotulo="Enviar pedido" onEnviar={(c) => agir("ajuste_diretor", c)} />}
          </>
        )}
        {etapa === "aprovado" && (
          <p className={s.aviso} role="status">
            Post aprovado! Ele entra no ar sozinho em {quandoFinal}. Obrigado!
          </p>
        )}
        {etapa === "nexus" && (
          <>
            <p className={s.aviso} role="status">
              Pedido de ajuste registrado. Assim que o post for corrigido, você recebe de novo para aprovar.
            </p>
            {whatsapp && (
              <a className={s.wa} href={whatsapp} target="_blank" rel="noopener noreferrer">
                Avisar a Nexus no WhatsApp
              </a>
            )}
          </>
        )}
        {aviso && (
          <p className={s.aviso} role="alert">
            {aviso}
          </p>
        )}
      </PostAprovacao>
      <NexusRodape />
    </div>
  );
}
