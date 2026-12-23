// Etiquetas para compartir y para buscadores. Funciones puras: los .astro y los endpoints solo las pintan.
// Sin dominio (`site` ausente) se omite todo lo que exige una URL absoluta: nunca se inventa uno.
// Lo importan también tests de Node (type stripping): solo `import type` y sin alias `@/`.
import type { ResolvedSite } from "../content/site.schema.ts";
import type { PageKey } from "./pages.ts";

const OG_LOCALE = { es: "es_AR", en: "en_US", pt: "pt_BR" };

const isHttp = (url: string) => /^https?:\/\//i.test(url);
const absolute = (url: string, site?: URL) => (isHttp(url) ? url : site && new URL(url, site).href);

export function pageMeta(data: ResolvedSite, page: PageKey, path: string, site?: URL) {
  const { photo } = data.hero;
  const src = photo && absolute(photo.src, site);
  return {
    title: page === "home" ? data.name : `${data.ui.nav[page]} · ${data.name}`,
    locale: OG_LOCALE[data.language],
    url: site && new URL(path, site).href,
    image: src ? { url: src, alt: photo.alt } : undefined,
    card: src ? "summary_large_image" : "summary",
  };
}

// `JSON.stringify` descarta las claves `undefined`: lo que no está en los datos no sale.
export function jsonLd(data: ResolvedSite, site?: URL): string {
  const { phone, email, address } = data.contact;
  const sameAs = [data.social.instagram, data.social.facebook].filter((url) => url && isHttp(url));
  const json = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: data.name,
    description: data.description,
    url: site && new URL("/", site).href,
    image: data.hero.photo && absolute(data.hero.photo.src, site),
    telephone: phone,
    email,
    address,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
  });
  // Un texto del cliente con "</script>" no puede cerrar la etiqueta.
  return json.replace(/</g, "\\u003c");
}

const escapeXml = (text: string) => text.replace(/[&<>]/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"));

export function sitemapXml(paths: string[], site?: URL): string {
  const urls = site ? paths.map((path) => `  <url><loc>${escapeXml(new URL(path, site).href)}</loc></url>\n`).join("") : "";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`;
}

export function robotsTxt(site?: URL): string {
  const sitemap = site ? `Sitemap: ${new URL("/sitemap.xml", site).href}\n` : "";
  return `User-agent: *\nAllow: /\n${sitemap}`;
}
