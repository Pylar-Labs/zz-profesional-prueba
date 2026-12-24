// Comprueba la web ya construida (spec 001: RF-16, RF-17, RF-18, RF-19) y todas sus páginas.
//
// Uso (tras `npm run build`):  node scripts/check-dist.mjs   (DIST_DIR cambia la carpeta; solo para los tests)
//   0. Las páginas generadas son Inicio y solo las que `pages` activa (/servicios, /sobre-mi, /contacto).
//   1. Todo enlace interno (href="#x", "/pagina" o "/pagina#x") debe tener su página y su elemento con id="x":
//      no hay enlaces rotos ni enlaces a páginas que no existen.
//   2. Todo enlace de WhatsApp (wa.me) debe usar el número de contacto de los datos; cada página lleva el suyo.
//   3. Ninguno de los textos que el template traía escritos (cifras, títulos y subtítulos antiguos)
//      puede verse si no está en los datos (spec 003).
//   4. Cada sección que se muestra tiene su título (h2); ninguna sección está en dos páginas.
//   5. Cada página declara el idioma de los datos (`language`, `es` por defecto) y no muestra textos fijos
//      ni mensajes de WhatsApp de otro idioma (spec 004).
//   6. Cada página tiene exactamente un h1 y los encabezados no saltan niveles (h2 a h4).
//   8. Con `analytics` cada página lleva el aviso de cookies y nada de Google ni Meta se carga solo; sin él, no hay rastro.
// Los datos se leen de SITE_DATA o, si no existe, de src/content/site.data.json.
// Salida del proceso: 0 = sin problemas · 1 = hay problemas · 2 = no se pudo leer algún archivo.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const distDir = process.env.DIST_DIR ? resolve(process.env.DIST_DIR) : resolve(root, "dist");
const dataPath = process.env.SITE_DATA
  ? resolve(process.cwd(), process.env.SITE_DATA)
  : resolve(root, "src/content/site.data.json");

function read(path, hint) {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    console.error(`No se pudo leer "${path}": ${error instanceof Error ? error.message : String(error)}${hint}`);
    process.exit(2);
  }
}

const data = JSON.parse(read(dataPath, ""));
const whatsapp = String(data.contact?.whatsapp ?? "");

const problems = [];

// 0) Páginas: Inicio ("/") y las que activa `pages`, cada una en dist/<carpeta>/index.html.
const PAGE_SLUGS = { services: "servicios", about: "sobre-mi", contact: "contacto" };
const expectedRoutes = new Set([
  "/",
  ...Object.entries(PAGE_SLUGS)
    .filter(([key]) => data.pages?.[key] === true)
    .map(([, slug]) => `/${slug}`),
]);
const BUILD_HINT = " (¿ejecutaste `npm run build` antes?)";
const pages = new Map([["/", read(join(distDir, "index.html"), BUILD_HINT)]]); // ruta -> html
for (const entry of readdirSync(distDir, { withFileTypes: true })) {
  // Solo cuentan las carpetas con página (_astro y similares no la tienen).
  if (entry.isDirectory() && existsSync(join(distDir, entry.name, "index.html"))) {
    pages.set(`/${entry.name}`, read(join(distDir, entry.name, "index.html"), BUILD_HINT));
  }
}
for (const route of pages.keys()) {
  if (!expectedRoutes.has(route)) problems.push(`Se generó la página "${route}" y los datos (pages) no la activan.`);
}
for (const route of expectedRoutes) {
  if (!pages.has(route)) problems.push(`Los datos activan la página "${route}" y no se generó.`);
}

// 1) Enlaces internos con destino (en la misma página o en otra página generada).
const pageIds = new Map(
  [...pages].map(([route, html]) => [route, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]),
);
let linkCount = 0;
for (const [route, html] of pages) {
  const hrefs = new Set([...html.matchAll(/\shref="((?:#|\/(?!\/))[^"]*)"/g)].map((m) => m[1]));
  for (const href of hrefs) {
    linkCount++;
    const [rawPath, hash] = href.split("#");
    const path = rawPath === "" ? route : rawPath.length > 1 ? rawPath.replace(/\/$/, "") : rawPath;
    if (/\.\w+$/.test(path)) {
      if (!existsSync(join(distDir, path))) problems.push(`[${route}] Enlace roto: "${href}" apunta a un archivo que no existe.`);
    } else if (!pages.has(path)) {
      problems.push(`[${route}] Enlace a una página que no se generó: href="${href}".`);
    } else if (hash !== undefined && !pageIds.get(path).has(hash)) {
      problems.push(`[${route}] Enlace roto: href="${href}" no tiene ningún elemento con id="${hash}" en "${path}".`);
    }
  }
}

const withoutScripts = (html) => html.replace(/<script\b[\s\S]*?<\/script>/g, " ");

// 2) Todos los enlaces wa.me usan el WhatsApp de contacto, y cada página lleva el botón flotante.
let waCount = 0;
for (const [route, html] of pages) {
  // El script del formulario arma su enlace wa.me en tiempo de ejecución: solo cuentan los enlaces del HTML.
  const waLinks = [...withoutScripts(html).matchAll(/https:\/\/wa\.me\/([^?"'\s&<>]*)/g)].map((m) => m[1]);
  waCount += waLinks.length;
  if (waLinks.length === 0) {
    problems.push(`[${route}] No se encontró ningún enlace wa.me (el botón flotante debe estar en cada página).`);
  }
  for (const number of new Set(waLinks)) {
    if (number !== whatsapp) {
      problems.push(`[${route}] Un enlace wa.me usa "${number}" en lugar del WhatsApp de contacto "${whatsapp}".`);
    }
  }
}

// 3) Textos que el template traía escritos (spec 003: RF-6, RF-11): solo pueden verse si están en los datos.
// Son textos de la landing de la que parte este template: si un componente los volviera a escribir, saltarían.
const OLD_FIXED_TEXTS = [
  "14+",
  "500+",
  "100%",
  "años de experiencia",
  "clientes satisfechos",
  "artesanal",
  "Nuestros servicios",
  "Todo lo que necesitás en un solo lugar",
  "Nuestros productos",
  "Elaborados con ingredientes naturales de la región",
  "Lo que dicen nuestros clientes",
  "Experiencias reales de personas reales",
  "Contactanos",
  "te respondemos a la brevedad",
];
const strings = [];
(function collect(node) {
  if (typeof node === "string") strings.push(node.toLowerCase());
  else if (node && typeof node === "object") Object.values(node).forEach(collect);
})(data);
const visibleTextOf = (html) =>
  html
    .replace(/<script\b[\s\S]*?<\/script>/g, " ")
    .replace(/<style\b[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .toLowerCase();

// 4) Cada sección que se muestra conserva un título (h2) (spec 003: RF-24) y vive en una sola página.
// Son los ID lógicos de las secciones (el ancla de "Sobre mí" es #sobre-mi).
const SECTION_IDS = ["sobre-mi", "servicios", "productos", "testimonios", "contacto"];
for (const id of SECTION_IDS) {
  const found = [];
  for (const [route, html] of pages) {
    const match = html.match(new RegExp(`<section\\b[^>]*\\sid="${id}"[^>]*>([\\s\\S]*?)</section>`));
    if (!match) continue;
    found.push(route);
    if (!/<h[12]\b/.test(match[1])) problems.push(`[${route}] La sección "${id}" se muestra sin título (h1 o h2).`);
  }
  if (found.length > 1) problems.push(`La sección "${id}" aparece en más de una página: ${found.join(", ")}.`);
}

// 5) Idioma de la interfaz (spec 004: RF-9, RF-11, RF-12, RF-13, RF-18). Cada página lleva `lang`, y ningún
// texto fijo (visible, `aria-label` o `placeholder`) ni mensaje de WhatsApp de otro idioma puede estar
// presente si no viene de los datos. Se busca por palabra completa para que "Contact" no salte dentro
// de "Contacto", y se eximen los textos que son iguales en el idioma de la web ("Email").
const { LANGUAGES, UI_TEXT } = await import("../src/content/ui-text.ts");
const language = LANGUAGES.includes(data.language) ? data.language : "es";
const own = UI_TEXT[language];

function flatten(node, skip, out = []) {
  for (const [key, value] of Object.entries(node)) {
    if (skip.includes(key)) continue;
    if (typeof value === "object") flatten(value, skip, out);
    else out.push(value);
  }
  return out;
}
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ownTexts = new Set(flatten(own, ["htmlLang"]).map((t) => t.toLowerCase()));
const messagePatterns = Object.values(own.message).map((template) => {
  const pieces = template.split(/\{\w+\}/).map(escapeRegExp);
  return new RegExp(`^${pieces.join(".+")}$`, "s");
});

for (const [route, html] of pages) {
  const visibleText = visibleTextOf(html);

  // 3) Textos antiguos del template.
  for (const text of OLD_FIXED_TEXTS) {
    const needle = text.toLowerCase();
    if (visibleText.includes(needle) && !strings.some((s) => s.includes(needle))) {
      problems.push(`[${route}] La web muestra "${text}", un texto del template que no está en los datos.`);
    }
  }

  // 5a) Atributo de idioma de la página.
  const lang = /<html\b[^>]*\slang="([^"]*)"/.exec(html)?.[1];
  if (lang !== own.htmlLang) problems.push(`[${route}] La página declara lang="${lang}" y debería declarar "${own.htmlLang}" (idioma "${language}").`);

  // 5b) Textos de otros idiomas en el texto visible y en los atributos que se leen en voz alta o se ven.
  const attributeTexts = [...html.matchAll(/\s(?:aria-label|placeholder|title)="([^"]*)"/g)].map((m) => m[1]);
  // Las direcciones de correo (el ejemplo del formulario o el del cliente) no son texto de interfaz:
  // "voce@email.com" contiene la palabra "email" sin ser una etiqueta en otro idioma.
  const scanned = `${visibleText} | ${attributeTexts.join(" | ").toLowerCase()}`.replace(/\S+@\S+/g, " ");
  for (const other of LANGUAGES.filter((l) => l !== language)) {
    for (const text of flatten(UI_TEXT[other], ["htmlLang", "message"])) {
      const needle = text.toLowerCase();
      if (ownTexts.has(needle) || strings.some((s) => s.includes(needle))) continue;
      const word = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(needle)}(?![\\p{L}\\p{N}])`, "u");
      if (word.test(scanned)) problems.push(`[${route}] La web en "${language}" muestra "${text}", un texto fijo del idioma "${other}" que no está en los datos.`);
    }
  }

  // 5c) Mensajes prellenados de WhatsApp: deben ser los del idioma de la web.
  for (const raw of new Set([...withoutScripts(html).matchAll(/https:\/\/wa\.me\/[^?"'\s<>]*\?text=([^"\s<>]*)/g)].map((m) => m[1]))) {
    let text;
    try {
      text = decodeURIComponent(raw);
    } catch {
      problems.push(`[${route}] Un enlace de WhatsApp lleva un mensaje mal codificado: ${raw.slice(0, 60)}`);
      continue;
    }
    if (!messagePatterns.some((pattern) => pattern.test(text))) {
      problems.push(`[${route}] Un mensaje de WhatsApp no está en el idioma de la web ("${language}"): "${text.slice(0, 80)}".`);
    }
  }
}

// 6) Encabezados: un solo h1 por página y sin saltos de nivel hacia abajo (h1 -> h3).
for (const [route, html] of pages) {
  const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  const h1s = levels.filter((l) => l === 1).length;
  if (h1s !== 1) problems.push(`[${route}] La página tiene ${h1s} h1 y debe tener exactamente uno.`);
  levels.forEach((level, i) => {
    if (i > 0 && level > levels[i - 1] + 1) problems.push(`[${route}] Salto de encabezado: h${levels[i - 1]} seguido de h${level}.`);
  });
}

// 7) SEO mínimo del inicio: que borrar las etiquetas del .astro no pase en silencio.
const home = pages.get("/");
if (!/<meta\b[^>]*\sproperty="og:title"/.test(home)) problems.push("El inicio no tiene og:title.");
const jsonLdTypes = [...home.matchAll(/<script\b[^>]*\stype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => {
  try {
    return JSON.parse(m[1])["@type"];
  } catch {
    return undefined;
  }
});
if (!jsonLdTypes.includes("ProfessionalService")) problems.push('El inicio no tiene un JSON-LD legible con @type "ProfessionalService".');
for (const file of ["robots.txt", "sitemap.xml"]) {
  if (!existsSync(join(distDir, file))) problems.push(`Falta dist/${file}.`);
}
const robotsPath = join(distDir, "robots.txt");
const sitemapUrl = existsSync(robotsPath) ? /^Sitemap:\s*(\S+)/m.exec(read(robotsPath, ""))?.[1] : undefined;
if (sitemapUrl) {
  const link = /<link\b[^>]*\srel="canonical"[^>]*>/.exec(home)?.[0] ?? "";
  const canonical = /\shref="([^"]*)"/.exec(link)?.[1] ?? "";
  if (!URL.canParse(canonical) || new URL(canonical).origin !== new URL(sitemapUrl).origin) {
    problems.push(`robots.txt enlaza ${sitemapUrl} y el canonical del inicio es "${canonical}": deben tener el mismo dominio.`);
  }
}

// 8) Analítica (`analytics`): con ella, cada página lleva el aviso y nada de Google ni de Meta se carga antes de
// aceptar; sin ella, no queda rastro.
const hasAnalytics = Boolean(data.analytics?.ga4Id || data.analytics?.metaPixelId);
const AUTO_LOADED = /<(?:script|link|img|iframe|source|video|audio|embed|object)\b[^>]*\s(?:src|srcset|href|data)="[^"]*(?:googletagmanager\.com|facebook\.(?:net|com))/i;
const TRACE = /data-cookie-|cookie-consent|googletagmanager\.com|connect\.facebook\.net/;
for (const [route, html] of pages) {
  if (!hasAnalytics) {
    if (TRACE.test(html)) problems.push(`[${route}] La web sin analítica tiene restos del aviso de cookies o de la carga de scripts.`);
    continue;
  }
  if (!/<section\b[^>]*\sdata-cookie-consent\b/.test(html)) problems.push(`[${route}] Falta el aviso de cookies.`);
  if (!/<button\b[^>]*\sdata-cookie-preferences\b/.test(html)) problems.push(`[${route}] Falta el botón de preferencias de cookies del pie.`);
  if (AUTO_LOADED.test(html)) problems.push(`[${route}] Una etiqueta carga algo de Google o de Meta antes de aceptar.`);
}

if (problems.length > 0) {
  console.log(`dist: ${problems.length} problema(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log(
  `dist: ${pages.size} página(s) (${[...pages.keys()].join(", ")}), ${linkCount} enlace(s) interno(s) con destino y ${waCount} enlace(s) wa.me con el número de contacto. Sin problemas.`,
);
