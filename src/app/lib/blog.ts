import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import * as prismic from "@prismicio/client";
import type { PostsDocument } from "../../../prismicio-types";
import { getClient } from "../services/prismic";
import previewDocs from "./preview-posts.json";

/**
 * Blog da Farvalle.
 *
 * Duas fontes, juntas numa lista só:
 *  1. Posts em arquivo: content/blog/<slug>.md (é por aqui que os posts novos entram — ver content/blog/COMO-POSTAR.md).
 *  2. Matérias antigas do Prismic (as "Notícias" do site anterior), para nada se perder.
 * Se um arquivo tiver o mesmo slug de uma matéria do Prismic, o arquivo vence.
 */

const CONTENT_DIR = path.join(process.cwd(), "content", "blog");
export const POSTS_PER_PAGE = 12;

/** Páginas institucionais antigas do Prismic: continuam abrindo pelo link, mas não entram na lista do blog. */
const INSTITUCIONAIS = new Set(["sobre", "missao-visao-e-valores"]);

/** Recorte das capas antigas do Prismic nos cards (conferido para não cortar cabeças). */
const POSICAO_CAPA_PRISMIC: Record<string, string> = {
  "por-que-ainda-vale-a-pena-comecar-uma-faculdade-em-2026.2-na-farvalle": "50% 26%",
};

/** Rascunhos aparecem só na prévia da Vercel e no ambiente local, nunca no site no ar. */
const SHOW_DRAFTS = process.env.VERCEL_ENV !== "production" && process.env.BLOG_HIDE_DRAFTS !== "1";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  date: string; // ISO
  dateLabel: string; // "19 AGO 2026"
  updated?: string;
  category: string;
  categorySlug: string;
  author?: string;
  cover?: string;
  coverAlt: string;
  /** object-position da capa nos cards (ex.: "50% 25%") para não cortar rostos. */
  coverPosition?: string;
  tags: string[];
  /** SEO: título e descrição para o Google (opcionais; sem eles valem titulo/resumo). */
  seoTitle?: string;
  seoDescription?: string;
  /** Perguntas frequentes: aparecem no fim do post e viram FAQPage nos dados estruturados. */
  faq: { question: string; answer: string }[];
  /** Etapa de aprovação enquanto é rascunho: "nexus" (aguardando a Nexus) ou "farvalle" (aguardando o diretor). */
  approvalStage?: "nexus" | "farvalle";
  /** Último pedido de ajuste (texto). */
  adjustNote?: string;
  /** Galeria de fotos do post e onde ela entra no texto. */
  gallery: { src: string; alt: string }[];
  galleryPosition: "meio" | "fim";
  /** Post de data comemorativa/evento: nunca muda de data quando a aprovação atrasa. */
  fixedDate: boolean;
  wordCount: number;
  readingMinutes: number;
  html: string;
  draft: boolean;
  /** false = abre pelo link, mas não aparece nas listas (páginas institucionais antigas). */
  listed: boolean;
  source: "arquivo" | "prismic";
};

export type BlogSummary = Omit<BlogPost, "html">;

export const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Bahia" })
    .format(new Date(iso))
    .replace(/\./g, "")
    .replace(/ de /g, " ")
    .toUpperCase();

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const excerptFrom = (text: string, max = 170) => (text.length > max ? `${text.slice(0, max - 3).trimEnd()}...` : text);

const readingMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));

/* ---------------------------------------------------------------- arquivos */

marked.setOptions({ gfm: true, breaks: false });

/** Ajustes no HTML do markdown: imagens com lazy-load, links externos em nova aba, vídeos responsivos. */
const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Galeria em grade (cada foto abre em tamanho grande); entra no meio do texto (antes do subtítulo central) ou no fim. */
function comGaleria(html: string, fotos: { src: string; alt: string }[], posicao: "meio" | "fim") {
  if (!fotos.length) return html;
  const bloco = `\n<div class="blog-galeria" data-qtd="${Math.min(fotos.length, 4)}">${fotos
    .map((f) => `<a href="${escAttr(f.src)}" target="_blank" rel="noopener"><img src="${escAttr(f.src)}" alt="${escAttr(f.alt)}"></a>`)
    .join("")}</div>\n`;
  if (posicao === "meio") {
    const h2 = [...html.matchAll(/<h2[\s>]/g)].map((m) => m.index ?? 0);
    if (h2.length >= 2) {
      const at = h2[Math.floor(h2.length / 2)];
      return html.slice(0, at) + bloco + html.slice(at);
    }
    // poucos subtítulos: entra depois do parágrafo do meio
    const fimP = [...html.matchAll(/<\/p>/g)].map((m) => (m.index ?? 0) + 4);
    if (fimP.length >= 2) {
      const at = fimP[Math.floor(fimP.length / 2) - 1];
      return html.slice(0, at) + bloco + html.slice(at);
    }
  }
  return html + bloco;
}

function enhanceHtml(html: string) {
  return html
    .replace(/<img /g, '<img loading="lazy" decoding="async" ')
    .replace(/<a href="(https?:\/\/(?!www\.farvalle\.edu\.br)[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"')
    .replace(/<p>\s*(<iframe[\s\S]*?<\/iframe>)\s*<\/p>/g, '<div class="blog-embed">$1</div>')
    .replace(/(?<!<div class="blog-embed">)(<iframe[\s\S]*?<\/iframe>)/g, '<div class="blog-embed">$1</div>');
}

function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Date) {
    // YAML transforma "2026-12-10" em meia-noite UTC: trata como só a data (08:00 na Bahia).
    if (value.getUTCHours() === 0 && value.getUTCMinutes() === 0 && value.getUTCSeconds() === 0) {
      return new Date(`${value.toISOString().slice(0, 10)}T08:00:00-03:00`).toISOString();
    }
    return value.toISOString();
  }
  const text = String(value).trim();
  // "2026-12-08" ou "2026-12-08 09:30" → horário da Bahia (UTC-3)
  const m = text.match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?$/);
  if (m) return new Date(`${m[1]}T${m[2] || "08:00"}:00-03:00`).toISOString();
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** Lê um post a partir do texto do arquivo .md (usado pelo site e pela página de aprovação). */
export function parsePostFile(file: string, raw: string): BlogPost {

      const { data, content } = matter(raw);
      const slug = slugify(String(data.slug || file.replace(/\.md$/, "")));
      const faq = Array.isArray(data.faq)
        ? data.faq
            .map((item: Record<string, unknown>) => ({
              question: String(item?.pergunta ?? item?.question ?? "").trim(),
              answer: String(item?.resposta ?? item?.answer ?? "").trim(),
            }))
            .filter((item: { question: string; answer: string }) => item.question && item.answer)
        : [];
      const faqHtml = faq.length
        ? `\n<h2 id="perguntas-frequentes">Perguntas frequentes</h2>\n${faq
            .map((item: { question: string; answer: string }) => `<h3>${item.question}</h3>\n${marked.parse(item.answer)}`)
            .join("\n")}`
        : "";
      const tituloPost = String(data.titulo || data.title || slug);
      const gallery = (Array.isArray(data.galeria) ? data.galeria : [])
        .map((item: unknown, i: number) =>
          typeof item === "string"
            ? { src: item, alt: `${tituloPost} — foto ${i + 1}` }
            : { src: String((item as Record<string, unknown>)?.src || ""), alt: String((item as Record<string, unknown>)?.alt || `${tituloPost} — foto ${i + 1}`) },
        )
        .filter((g: { src: string }) => /^\/blog\/[a-z0-9-]+\/[A-Za-z0-9._-]+$/.test(g.src));
      const galleryPosition: "meio" | "fim" = data.galeria_posicao === "meio" ? "meio" : "fim";
      const html = enhanceHtml(comGaleria(marked.parse(content) as string, gallery, galleryPosition) + faqHtml);
      const text = stripHtml(html);
      const date = toIso(data.data ?? data.date) || new Date().toISOString();
      const category = String(data.categoria || data.category || "Notícias");
      return {
        slug,
        title: String(data.titulo || data.title || slug),
        excerpt: String(data.resumo || data.excerpt || excerptFrom(text)),
        date,
        dateLabel: formatDate(date),
        updated: toIso(data.atualizado),
        category,
        categorySlug: slugify(category),
        author: data.autor ? String(data.autor) : undefined,
        cover: data.capa ? String(data.capa) : undefined,
        coverAlt: String(data.capa_alt || data.titulo || ""),
        coverPosition: data.capa_posicao ? String(data.capa_posicao) : undefined,
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        seoTitle: data.seo_titulo ? String(data.seo_titulo) : undefined,
        seoDescription: data.seo_descricao ? String(data.seo_descricao) : undefined,
        faq,
        approvalStage: data.aprovacao === "farvalle" ? "farvalle" : data.aprovacao === "nexus" ? "nexus" : undefined,
        adjustNote: data.ajuste ? String(data.ajuste) : undefined,
        gallery,
        galleryPosition,
        fixedDate: data.data_fixa === true,
        wordCount: text.split(/\s+/).filter(Boolean).length,
        readingMinutes: readingMinutes(text),
        html,
        draft: data.rascunho === true,
        listed: data.oculto !== true,
        source: "arquivo" as const,
      };
    }

function readFilePosts(): BlogPost[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith(".md") && !file.startsWith("_") && file === file.toLowerCase())
    .map((file) => parsePostFile(file, fs.readFileSync(path.join(CONTENT_DIR, file), "utf8")));
}

/** Posts em arquivo lidos do disco (inclui rascunhos e agendados). */
export function getLocalFilePosts(): BlogPost[] {
  return readFilePosts();
}

/* ---------------------------------------------------------------- prismic */

function fromPrismic(doc: PostsDocument): BlogPost {
  const html = enhanceHtml(prismic.asHTML(doc.data?.content as prismic.RichTextField) || "");
  const text = stripHtml(html);
  const image = prismic.isFilled.image(doc.data?.image) ? doc.data.image : undefined;
  const date = doc.first_publication_date || doc.last_publication_date || new Date().toISOString();
  return {
    slug: doc.uid,
    title: doc.data?.title || "Notícia",
    excerpt: excerptFrom(text),
    date,
    dateLabel: formatDate(date),
    updated: doc.last_publication_date || undefined,
    category: "Notícias",
    categorySlug: "noticias",
    author: doc.data?.author || undefined,
    cover: image?.url || undefined,
    coverAlt: image?.alt || doc.data?.title || "",
    coverPosition: POSICAO_CAPA_PRISMIC[doc.uid] || "50% 20%",
    tags: [],
    faq: [],
    gallery: [],
    galleryPosition: "fim",
    fixedDate: true,
    wordCount: text.split(/\s+/).filter(Boolean).length,
    readingMinutes: readingMinutes(text),
    html,
    draft: false,
    listed: !INSTITUCIONAIS.has(doc.uid),
    source: "prismic",
  };
}

async function readPrismicPosts(): Promise<BlogPost[]> {
  try {
    const docs = await getClient().getAllByType("posts", {
      orderings: { field: "document.first_publication_date", direction: "desc" },
    });
    return docs.filter((doc) => doc.uid).map(fromPrismic);
  } catch (error) {
    // Prévia local sem acesso ao Prismic: cópia das matérias (imagens em /public/images/posts/<id>.jpg).
    if (process.env.NEXT_PUBLIC_PREVIEW_SAMPLES === "1") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const local = (img: any) => (img && img.id ? { ...img, url: `/images/posts/${img.id}.jpg` } : img);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (previewDocs as any[]).map((doc) =>
        fromPrismic({
          ...doc,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          data: { ...doc.data, image: local(doc.data.image), content: doc.data.content.map((b: any) => (b.type === "image" ? local(b) : b)) },
        } as PostsDocument)
      );
    }
    console.error("[blog] Prismic indisponível; seguindo só com os posts em arquivo.", error);
    return [];
  }
}

/* ---------------------------------------------------------------- API */

/** Todos os posts visíveis agora (publicados e com data já chegada), do mais novo ao mais antigo. */
export async function getAllBlogPosts(): Promise<BlogPost[]> {
  const files = readFilePosts();
  const fileSlugs = new Set(files.map((post) => post.slug));
  const prismicPosts = (await readPrismicPosts()).filter((post) => !fileSlugs.has(post.slug));
  const now = Date.now();
  return [...files, ...prismicPosts]
    .filter((post) => (SHOW_DRAFTS ? true : !post.draft && new Date(post.date).getTime() <= now))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export const toSummary = ({ html: _html, ...summary }: BlogPost): BlogSummary => summary;

/** Posts que aparecem nas listas (blog, home, categorias, RSS, relacionados). */
export async function getBlogSummaries() {
  return (await getAllBlogPosts()).filter((post) => post.listed).map(toSummary);
}

export async function getBlogPost(slug: string) {
  return (await getAllBlogPosts()).find((post) => post.slug === slug) || null;
}

export async function getLatestBlogPosts(limit = 3) {
  return (await getBlogSummaries()).slice(0, limit);
}

/** Relacionados: primeiro da mesma categoria, depois os mais recentes. */
export async function getRelatedPosts(post: BlogPost, limit = 3) {
  const all = (await getBlogSummaries()).filter((item) => item.slug !== post.slug);
  const same = all.filter((item) => item.categorySlug === post.categorySlug);
  const rest = all.filter((item) => item.categorySlug !== post.categorySlug);
  return [...same, ...rest].slice(0, limit);
}

export async function getCategories() {
  const map = new Map<string, { slug: string; name: string; count: number }>();
  for (const post of await getBlogSummaries()) {
    const current = map.get(post.categorySlug);
    if (current) current.count += 1;
    else map.set(post.categorySlug, { slug: post.categorySlug, name: post.category, count: 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt-BR"));
}

export const blogUrl = (slug: string) => `/blog/${slug}`;
