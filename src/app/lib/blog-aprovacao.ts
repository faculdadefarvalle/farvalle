import { createHmac, timingSafeEqual } from "node:crypto";
import { getLocalFilePosts, parsePostFile, type BlogPost } from "./blog";

/**
 * Aprovação dos posts do blog em duas etapas:
 *   1. Nexus  — painel /blog/aprovar/<BLOG_APROVACAO_CHAVE>: aprova ou pede ajuste.
 *   2. Diretor — link individual de cada post (/blog/aprovar/post/<slug>?s=<assinatura>),
 *      enviado pelo WhatsApp: aprova (o post fica agendado) ou pede ajuste (volta para a Nexus).
 *
 * Estado guardado no próprio arquivo do post (cabeçalho):
 *   rascunho: true + aprovacao: nexus     → aguardando a Nexus
 *   rascunho: true + aprovacao: farvalle  → aguardando o diretor
 *   sem rascunho                          → aprovado (entra no ar sozinho na data)
 *   ajuste: "..."                         → último pedido de ajuste
 * As mudanças são commits no GitHub (GITHUB_BLOG_TOKEN); a Vercel publica de novo sozinha.
 * Números de WhatsApp ficam só nas variáveis BLOG_WHATSAPP_NEXUS e BLOG_WHATSAPP_RESPONSAVEL.
 */

const REPO = process.env.GITHUB_BLOG_REPO || "faculdadefarvalle/farvalle";
const BRANCH = process.env.GITHUB_BLOG_BRANCH || "main";
const DIR = "content/blog";
const SITE = "https://www.farvalle.edu.br";

export type Etapa = "nexus" | "farvalle" | "aprovado";

export const aprovacaoLigada = () => Boolean(process.env.GITHUB_BLOG_TOKEN);
const chaveMestra = () => process.env.BLOG_APROVACAO_CHAVE || "";

function iguais(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function chaveValida(chave: unknown): boolean {
  const certa = chaveMestra();
  return typeof chave === "string" && certa.length >= 16 && iguais(chave, certa);
}

/** Assinatura do link individual do diretor (vale só para aquele post). */
export function assinatura(slug: string): string {
  return createHmac("sha256", chaveMestra()).update(`blog-diretor:${slug}`).digest("base64url").slice(0, 32);
}

export function assinaturaValida(slug: string, s: unknown): boolean {
  return chaveMestra().length >= 16 && typeof s === "string" && iguais(s, assinatura(slug));
}

export const linkDiretor = (slug: string) => `${SITE}/blog/aprovar/post/${slug}?s=${assinatura(slug)}`;

/** Link da lista do diretor (todos os posts que estão com ele). */
export const assinaturaLista = () => createHmac("sha256", chaveMestra()).update("blog-diretor-lista").digest("base64url").slice(0, 32);
export const listaDiretorValida = (s: unknown) => chaveMestra().length >= 16 && typeof s === "string" && iguais(s, assinaturaLista());
export const linkListaDiretor = () => `${SITE}/blog/aprovar/diretor?s=${assinaturaLista()}`;
export const linkPainel = () => `${SITE}/blog/aprovar/${chaveMestra()}`;
export const SITE_URL = SITE;

/**
 * Avisa o n8n (ciclo mensal do blog) sobre um evento da aprovação — ex.: post aprovado pela Nexus → n8n manda
 * o WhatsApp ao diretor. Autenticação: cabeçalho x-blog-chave (mesma chave do painel, guardada como credencial no n8n).
 * Se o n8n não estiver ligado (BLOG_N8N_URL vazio) ou falhar, devolve false e o painel mostra o botão manual.
 */
export async function avisarN8n(evento: string, dados: Record<string, unknown>): Promise<boolean> {
  const base = (process.env.BLOG_N8N_URL || "").replace(/\/$/, "");
  if (!base || chaveMestra().length < 16) return false;
  try {
    const r = await fetch(`${base}/webhook/blog-evento`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-blog-chave": chaveMestra() },
      body: JSON.stringify({ cliente: process.env.BLOG_CLIENTE || "farvalle", evento, ...dados }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    return r.ok;
  } catch {
    return false;
  }
}

const SLUG_OK = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugValido = (slug: unknown): slug is string => typeof slug === "string" && SLUG_OK.test(slug) && slug.length <= 120;

export const etapaDe = (p: BlogPost): Etapa => (!p.draft ? "aprovado" : p.approvalStage === "farvalle" ? "farvalle" : "nexus");

/* ------------------------------------------------------------------ WhatsApp (wa.me) */

const soDigitos = (n?: string) => (n || "").replace(/\D/g, "");
export const numeroNexus = () => soDigitos(process.env.BLOG_WHATSAPP_NEXUS);
export const numeroResponsavel = () => soDigitos(process.env.BLOG_WHATSAPP_RESPONSAVEL);
export const nomeResponsavel = () => process.env.BLOG_RESPONSAVEL_NOME || "Joseval";

export function linkWhatsApp(numero: string, texto: string) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

export function mensagemParaDiretor(p: BlogPost, quando: string) {
  return [
    `Olá, ${nomeResponsavel()}! Tem post novo do blog da Farvalle para você aprovar:`,
    "",
    `*${p.title}*`,
    p.excerpt,
    "",
    `Publicação: ${quando}`,
    "",
    `Leia e aprove aqui: ${linkDiretor(p.slug)}`,
  ].join("\n");
}

/* ------------------------------------------------------------------ GitHub */

async function gh(pathname: string, init?: RequestInit) {
  const response = await fetch(`${process.env.GITHUB_API_URL || "https://api.github.com"}/repos/${REPO}/${pathname}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${process.env.GITHUB_BLOG_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.headers || {}),
    },
  });
  if (!response.ok) throw new Error(`GitHub ${response.status}: ${await response.text().catch(() => "")}`.slice(0, 300));
  return response.json();
}

type GhFile = { name: string; sha: string; content?: string; type: string };

async function lerArquivo(slug: string): Promise<{ raw: string; sha: string }> {
  const file = (await gh(`contents/${DIR}/${slug}.md?ref=${BRANCH}`)) as GhFile;
  return { raw: Buffer.from(file.content || "", "base64").toString("utf8"), sha: file.sha };
}

/** Lê um post (do GitHub quando ligado; senão do disco). */
export async function lerPost(slug: string): Promise<BlogPost | null> {
  if (aprovacaoLigada()) {
    try {
      return parsePostFile(`${slug}.md`, (await lerArquivo(slug)).raw);
    } catch {
      return null;
    }
  }
  return getLocalFilePosts().find((p) => p.slug === slug) || null;
}

/** Todos os posts em arquivo (GitHub quando ligado; senão disco). */
export async function todosOsPosts(): Promise<BlogPost[]> {
  let posts: BlogPost[];
  if (aprovacaoLigada()) {
    const lista = ((await gh(`contents/${DIR}?ref=${BRANCH}`)) as GhFile[]).filter(
      (f) => f.type === "file" && f.name.endsWith(".md") && !f.name.startsWith("_") && f.name === f.name.toLowerCase(),
    );
    posts = await Promise.all(lista.map(async (f) => parsePostFile(f.name, (await lerArquivo(f.name.replace(/\.md$/, ""))).raw)));
  } else {
    posts = getLocalFilePosts();
  }
  return posts;
}

/** Posts em aprovação ou agendados (rascunho ou data futura), do mais próximo ao mais distante. */
export async function postsDoPainel(todos?: BlogPost[]): Promise<BlogPost[]> {
  const posts = todos || (await todosOsPosts());
  const agora = Date.now();
  return posts.filter((p) => p.draft || new Date(p.date).getTime() > agora).sort((a, b) => (a.date < b.date ? -1 : 1));
}

/* ------------------------------------------------------------------ datas (aprovação atrasada) */

/**
 * Regra: post aprovado depois da data marcada
 * vai para o próximo horário livre — terça ou quinta às 9h (horário da Bahia), num dia sem outro post agendado.
 * Post de data comemorativa/evento (data_fixa: true) nunca muda de data; se a data passou, não é publicado.
 */
const DIAS_PUBLICACAO = [2, 4]; // terça e quinta
const HORA_PUBLICACAO = "09:00";
const MARGEM_MS = 15 * 60 * 1000;
const diaBahia = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bahia" }).format(d); // AAAA-MM-DD
const diaDaSemana = (dia: string) => new Date(`${dia}T12:00:00-03:00`).getUTCDay();

export type DataPrevista = { iso: string; texto: string; mudou: boolean; motivo?: "passou" | "ocupada"; expirado?: boolean };

export function dataAoAprovar(post: BlogPost, todos: BlogPost[], agora = new Date()): DataPrevista {
  const original = new Date(post.date);
  if (post.fixedDate) {
    return { iso: post.date, texto: quando(post.date), mudou: false, expirado: original.getTime() < agora.getTime() };
  }
  const ocupados = new Set(
    todos
      .filter((p) => p.slug !== post.slug && (!p.draft || p.fixedDate) && new Date(p.date).getTime() >= agora.getTime() - 86_400_000)
      .map((p) => diaBahia(new Date(p.date))),
  );
  // Data ainda no futuro: mantém o planejado (inclusive dois posts no mesmo dia, se foi assim planejado).
  const passou = original.getTime() < agora.getTime() + MARGEM_MS;
  if (!passou) return { iso: post.date, texto: quando(post.date), mudou: false };
  const inicio = agora;
  for (let i = 0; i < 120; i++) {
    const dia = diaBahia(new Date(inicio.getTime() + i * 86_400_000));
    if (!DIAS_PUBLICACAO.includes(diaDaSemana(dia)) || ocupados.has(dia)) continue;
    const slot = new Date(`${dia}T${HORA_PUBLICACAO}:00-03:00`);
    if (slot.getTime() < agora.getTime() + MARGEM_MS) continue;
    return { iso: slot.toISOString(), texto: quando(slot.toISOString()), mudou: true, motivo: "passou" };
  }
  return { iso: post.date, texto: quando(post.date), mudou: false };
}

/** Data no formato do cabeçalho do post: "AAAA-MM-DD HH:mm" (horário da Bahia). */
export function dataCabecalho(iso: string) {
  const d = new Date(iso);
  const hora = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Bahia", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  return `${diaBahia(d)} ${hora}`;
}

const aspas = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ").trim()}"`;

type Cabecalho = { linhas: string[] };
const tirar = (c: Cabecalho, chave: string) => (c.linhas = c.linhas.filter((l) => !l.startsWith(`${chave}:`)));
const por = (c: Cabecalho, chave: string, valor: string) => {
  tirar(c, chave);
  c.linhas.push(`${chave}: ${valor}`);
};

/** Lê o post no GitHub, deixa a função mexer nas linhas do cabeçalho e grava (um commit). */
async function editarCabecalho(slug: string, mexer: (c: Cabecalho) => void, motivo: string) {
  const { raw, sha } = await lerArquivo(slug);
  const fim = raw.indexOf("\n---", 3);
  if (!raw.startsWith("---") || fim < 0) throw new Error("Arquivo sem cabeçalho.");
  const linhas = raw.slice(4, fim).split("\n");
  const c: Cabecalho = { linhas };
  mexer(c);
  const novo = `---\n${c.linhas.join("\n")}${raw.slice(fim)}`;
  if (novo === raw) return { mudou: false };
  await gh(`contents/${DIR}/${slug}.md`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: `Blog: ${motivo} — ${slug}`, content: Buffer.from(novo, "utf8").toString("base64"), sha, branch: BRANCH }),
  });
  return { mudou: true };
}

/** Muda a etapa de aprovação do post. */
export async function mudarEtapa(slug: string, etapa: Etapa, opcoes: { ajuste?: string | null; motivo: string; data?: string }) {
  return editarCabecalho(
    slug,
    (c) => {
      if (opcoes.data) por(c, "data", opcoes.data);
      tirar(c, "rascunho");
      tirar(c, "aprovacao");
      if (opcoes.ajuste !== undefined) tirar(c, "ajuste");
      if (opcoes.ajuste) por(c, "ajuste", aspas(opcoes.ajuste.slice(0, 2000)));
      if (etapa !== "aprovado") {
        por(c, "rascunho", "true");
        por(c, "aprovacao", etapa);
      }
    },
    opcoes.motivo,
  );
}

/* ------------------------------------------------------------------ fotos */

const MAX_FOTO = 3_000_000; // base64 ~4 MB, abaixo do limite de 4,5 MB da Vercel

/** Confere a foto (JPEG, até 3 MB) enviada como texto base64 (com ou sem o prefixo data:). */
export function lerFoto(imagem: unknown): Buffer | null {
  if (typeof imagem !== "string") return null;
  const b64 = imagem.replace(/^data:image\/jpeg;base64,/, "");
  if (!/^[A-Za-z0-9+/=]+$/.test(b64)) return null;
  const buf = Buffer.from(b64, "base64");
  if (buf.length < 1000 || buf.length > MAX_FOTO || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  return buf;
}

async function gravarFoto(slug: string, nome: string, foto: Buffer, motivo: string) {
  const caminho = `public/blog/${slug}/${nome}`;
  await gh(`contents/${caminho}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: `Blog: ${motivo} — ${slug}`, content: foto.toString("base64"), branch: BRANCH }),
  });
  return `/blog/${slug}/${nome}`;
}

const carimbo = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export async function trocarCapa(slug: string, foto: Buffer) {
  const src = await gravarFoto(slug, `capa-${carimbo()}.jpg`, foto, "nova foto de capa");
  await editarCabecalho(
    slug,
    (c) => {
      por(c, "capa", src);
      por(c, "capa_posicao", aspas("50% 30%"));
    },
    "capa trocada",
  );
  return src;
}

const lerGaleria = (c: Cabecalho): string[] => {
  const linha = c.linhas.find((l) => l.startsWith("galeria:"));
  if (!linha) return [];
  try {
    const v = JSON.parse(linha.slice(8).trim());
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
};

export async function adicionarNaGaleria(slug: string, foto: Buffer) {
  const src = await gravarFoto(slug, `galeria-${carimbo()}.jpg`, foto, "foto na galeria");
  let galeria: string[] = [];
  await editarCabecalho(
    slug,
    (c) => {
      galeria = [...lerGaleria(c), src].slice(0, 12);
      por(c, "galeria", JSON.stringify(galeria));
    },
    "galeria atualizada",
  );
  return galeria;
}

export async function removerDaGaleria(slug: string, src: string) {
  let galeria: string[] = [];
  await editarCabecalho(
    slug,
    (c) => {
      galeria = lerGaleria(c).filter((g) => g !== src);
      if (galeria.length) por(c, "galeria", JSON.stringify(galeria));
      else tirar(c, "galeria");
    },
    "foto tirada da galeria",
  );
  return galeria;
}

export async function posicaoDaGaleria(slug: string, posicao: "meio" | "fim") {
  await editarCabecalho(slug, (c) => por(c, "galeria_posicao", posicao), `galeria no ${posicao}`);
}

/** Na aprovação, as fotos aparecem direto do GitHub (as novas ainda não estão no site até a Vercel publicar). */
export function urlFoto(src?: string) {
  if (!src || !src.startsWith("/blog/") || !aprovacaoLigada()) return src;
  const base = process.env.GITHUB_RAW_BASE || `https://raw.githubusercontent.com/${REPO}/${BRANCH}`;
  return `${base}/public${src}`;
}
export const htmlComFotos = (html: string) => (aprovacaoLigada() ? html.replace(/(src|href)="(\/blog\/[^"]+\.(?:jpe?g|png|webp))"/g, (_m, a, s) => `${a}="${urlFoto(s)}"`) : html);

export const quando = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Bahia",
  }).format(new Date(iso));
