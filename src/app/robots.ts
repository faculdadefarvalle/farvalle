import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/inscricao-enviada", "/blog/aprovar/"] }],
    sitemap: "https://www.farvalle.edu.br/sitemap.xml",
    host: "https://www.farvalle.edu.br",
  };
}
