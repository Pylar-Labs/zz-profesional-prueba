// Páginas del sitio y traducción de anclas. Las anclas (#servicios, #sobre-mi, #contacto…) son el ID lógico
// de cada sección; si `pages` pone una sección en su propia página, el enlace se traduce a esa página.
// Las rutas son fijas en todos los idiomas.
import { siteConfig } from "@/content/site.config";

export type OwnPage = "services" | "about" | "contact";
export type PageKey = "home" | OwnPage;

export const PAGE_SLUGS: Record<OwnPage, string> = { services: "servicios", about: "sobre-mi", contact: "contacto" };
const PAGE_OF_SECTION: Record<string, OwnPage> = { servicios: "services", "sobre-mi": "about", contacto: "contact" };

// Páginas propias activadas (sin `pages` no hay ninguna). La de Sobre mí exige `about`, que el contrato ya valida.
export const ownPages = (Object.keys(PAGE_SLUGS) as OwnPage[]).filter(
  (key) => siteConfig.pages?.[key] === true && (key !== "about" || siteConfig.about),
);

// ¿Esta sección se muestra en Inicio? Las que tienen página propia no.
export const onHome = (page: OwnPage) => !ownPages.includes(page);

// Destino de un enlace interno visto desde la página `current`. Los enlaces externos no se tocan.
export function resolveHref(href: string, current: PageKey): string {
  if (!href.startsWith("#")) return href;
  const own = PAGE_OF_SECTION[href.slice(1)];
  if (own && ownPages.includes(own)) return `/${PAGE_SLUGS[own]}`;
  return current === "home" ? href : `/${href}`;
}
