"use client";

import { useState } from "react";
import s from "./aprovacao.module.scss";

export type TipoAjuste = "texto" | "foto";

/** Caixa de pedido de ajuste: no texto do post ou na foto (capa). */
export function AjusteBox({ tipo, enviando, rotulo, onEnviar }: { tipo: TipoAjuste; enviando: boolean; rotulo: string; onEnviar: (comentario: string) => void }) {
  const [texto, setTexto] = useState("");
  const foto = tipo === "foto";
  return (
    <div className={s.caixaAjuste}>
      <label>{foto ? "Que foto você quer no lugar?" : "O que precisa mudar neste post?"}</label>
      <textarea
        rows={4}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={2000}
        placeholder={foto ? "Ex.: outra aluna, uma foto da turma, a fachada da faculdade, sem pessoas..." : "Ex.: trocar o título, corrigir uma informação, encurtar o texto..."}
      />
      {foto && <p className={s.dica}>Se você tiver a foto, mande no WhatsApp junto com o aviso.</p>}
      <button type="button" className={s.ok} disabled={enviando || !texto.trim()} onClick={() => onEnviar(foto ? `📷 Trocar a foto: ${texto.trim()}` : texto.trim())}>
        {enviando ? "Enviando..." : rotulo}
      </button>
    </div>
  );
}
