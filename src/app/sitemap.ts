import type { MetadataRoute } from "next";
import { getBlogSummaries, getCategories } from "./lib/blog";
import { getCourseUids } from "./lib/courses";

const SITE = "https://www.farvalle.edu.br";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const fixas = ["", "/cursos", "/matricular", "/a-farvalle", "/blog", "/publicacoes-institucionais", "/contato"].map(
    (path) => ({ url: `${SITE}${path}`, lastModified: now, changeFrequency: "weekly" as const, priority: path === "" ? 1 : 0.8 })
  );

  let cursos: MetadataRoute.Sitemap = [];
  try {
    const uids = await getCourseUids();
    const lista = uids.length ? uids : ["enfermagem", "fisioterapia", "pedagogia"];
    cursos = lista.map((uid) => ({ url: `${SITE}/cursos/${uid}`, lastModified: now, changeFrequency: "monthly", priority: 0.9 }));
  } catch {
    cursos = ["enfermagem", "fisioterapia", "pedagogia"].map((uid) => ({ url: `${SITE}/cursos/${uid}`, priority: 0.9 }));
  }

  const posts = (await getBlogSummaries())
    .filter((post) => !post.draft)
    .map((post) => ({
      url: `${SITE}/blog/${post.slug}`,
      lastModified: new Date(post.updated || post.date),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));

  const categorias = (await getCategories()).map((cat) => ({
    url: `${SITE}/blog/categoria/${cat.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  return [...fixas, ...cursos, ...posts, ...categorias];
}
