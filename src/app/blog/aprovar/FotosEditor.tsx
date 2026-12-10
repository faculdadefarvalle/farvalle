"use client";

import { useRef, useState } from "react";
import s from "./aprovacao.module.scss";

export type FotoGaleria = { src: string; url: string };
type Auth = { chave?: string; s?: string };
type Props = { slug: string; auth: Auth; capa?: string; galeria: FotoGaleria[]; posicao: "meio" | "fim" };

/** Reduz a foto no próprio aparelho (até 2400 px, JPEG) antes de enviar: sem esticar, mantendo a proporção. */
async function prepararFoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const escala = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * escala);
  const h = Math.round(bmp.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  for (const q of [0.86, 0.78, 0.7]) {
    const url = canvas.toDataURL("image/jpeg", q);
    if (url.length < 3_800_000) return url;
  }
  throw new Error("Foto grande demais.");
}

export function FotosEditor({ slug, auth, capa: capaInicial, galeria: galeriaInicial, posicao: posInicial }: Props) {
  const [capa, setCapa] = useState(capaInicial);
  const [galeria, setGaleria] = useState(galeriaInicial);
  const [posicao, setPosicao] = useState(posInicial);
  const [ocupado, setOcupado] = useState("");
  const [aviso, setAviso] = useState("");
  const inCapa = useRef<HTMLInputElement>(null);
  const inGaleria = useRef<HTMLInputElement>(null);

  async function chamar(corpo: Record<string, unknown>) {
    const r = await fetch("/api/blog/aprovar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...auth, slug, ...corpo }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || "Não deu certo. Tente de novo.");
    return data;
  }

  async function trocarCapa(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setOcupado("Enviando a nova capa...");
    setAviso("");
    try {
      const data = await chamar({ acao: "foto_capa", imagem: await prepararFoto(f) });
      setCapa(data.capa);
      setAviso("Capa trocada! No post, ela aparece em 1 a 2 minutos, quando o site atualizar.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu certo.");
    } finally {
      setOcupado("");
      if (inCapa.current) inCapa.current.value = "";
    }
  }

  async function adicionar(files: FileList | null) {
    const lista = Array.from(files || []).slice(0, 12 - galeria.length);
    if (!lista.length) return;
    setAviso("");
    try {
      for (let i = 0; i < lista.length; i++) {
        setOcupado(`Enviando foto ${i + 1} de ${lista.length}...`);
        const data = await chamar({ acao: "galeria_add", imagem: await prepararFoto(lista[i]) });
        setGaleria(data.galeria);
      }
      setAviso("Fotos na galeria! No texto do post, elas aparecem em 1 a 2 minutos.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu certo.");
    } finally {
      setOcupado("");
      if (inGaleria.current) inGaleria.current.value = "";
    }
  }

  async function remover(src: string) {
    setOcupado("Tirando a foto...");
    try {
      const data = await chamar({ acao: "galeria_remover", src });
      setGaleria(data.galeria);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu certo.");
    } finally {
      setOcupado("");
    }
  }

  async function mudarPosicao(p: "meio" | "fim") {
    if (p === posicao) return;
    setOcupado("Salvando...");
    try {
      await chamar({ acao: "galeria_posicao", posicao: p });
      setPosicao(p);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu certo.");
    } finally {
      setOcupado("");
    }
  }

  return (
    <div className={s.fotos}>
      <div className={s.fotosBloco}>
        <span className={s.fotosTitulo}>Foto de capa</span>
        <div className={s.capaMini}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {capa ? <img src={capa} alt="Capa atual" /> : <span>Sem capa</span>}
        </div>
        <input ref={inCapa} type="file" accept="image/*" hidden onChange={(e) => trocarCapa(e.target.files)} />
        <button type="button" className={s.aj} disabled={!!ocupado} onClick={() => inCapa.current?.click()}>
          Trocar a capa
        </button>
      </div>

      <div className={s.fotosBloco}>
        <span className={s.fotosTitulo}>Galeria ({galeria.length} de 12)</span>
        {galeria.length > 0 && (
          <div className={s.galeriaMini}>
            {galeria.map((g, i) => (
              <div key={g.src} className={s.galeriaItem}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.url} alt={`Foto ${i + 1} da galeria`} />
                <button type="button" aria-label={`Tirar a foto ${i + 1}`} disabled={!!ocupado} onClick={() => remover(g.src)}>
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <input ref={inGaleria} type="file" accept="image/*" multiple hidden onChange={(e) => adicionar(e.target.files)} />
        <div className={s.botoes}>
          <button type="button" className={s.aj} disabled={!!ocupado || galeria.length >= 12} onClick={() => inGaleria.current?.click()}>
            + Adicionar fotos
          </button>
        </div>
        {galeria.length > 0 && (
          <div className={s.segmento} role="radiogroup" aria-label="Onde a galeria aparece">
            <span>Onde a galeria aparece:</span>
            {(["meio", "fim"] as const).map((p) => (
              <button key={p} type="button" role="radio" aria-checked={posicao === p} className={posicao === p ? s.segOn : ""} disabled={!!ocupado} onClick={() => mudarPosicao(p)}>
                {p === "meio" ? "No meio do texto" : "No fim do texto"}
              </button>
            ))}
          </div>
        )}
      </div>
      {(ocupado || aviso) && (
        <p className={s.aviso} role="status">
          {ocupado || aviso}
        </p>
      )}
    </div>
  );
}
