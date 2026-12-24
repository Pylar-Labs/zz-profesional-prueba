// Tests de scripts/check-dist.mjs con builds falsos (carpeta temporal indicada con DIST_DIR).
// Uso: node --test scripts/check-dist.test.mjs
import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("./check-dist.mjs", import.meta.url));
const WA = "5491100000000";
const temp = [];

// Una página mínima y válida en español: lang, enlace wa.me y el cuerpo que se pida.
// Lleva un h1 salvo que el cuerpo ya traiga uno.
const SEO_HEAD = '<meta property="og:title" content="t"><script type="application/ld+json">{"@type":"ProfessionalService"}</script>';
const page = (body = "", wa = WA) =>
  `<html lang="es"><head>${SEO_HEAD}</head><body>${/<h1/.test(body) ? "" : "<h1>t</h1>"}${body}<a href="https://wa.me/${wa}?text=Hola%20Dra.%20Ejemplo%2C%20quiero%20hacer%20una%20consulta">w</a></body></html>`;

// pages: { "": html, "servicios": html }; data: contenido de site.data.json.
// files: robots.txt y sitemap.xml de dist.
function run(pages, data = {}, files = { "robots.txt": "User-agent: *\n", "sitemap.xml": "<urlset></urlset>" }) {
  const dir = mkdtempSync(join(tmpdir(), "check-dist-"));
  temp.push(dir);
  for (const [slug, html] of Object.entries(pages)) {
    mkdirSync(join(dir, "dist", slug), { recursive: true });
    writeFileSync(join(dir, "dist", slug, "index.html"), html);
  }
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, "dist", name), text);
  const dataPath = join(dir, "data.json");
  writeFileSync(dataPath, JSON.stringify({ contact: { whatsapp: WA }, name: "Dra. Ejemplo", ...data }));
  const result = spawnSync(process.execPath, ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", SCRIPT], {
    env: { ...process.env, DIST_DIR: join(dir, "dist"), SITE_DATA: dataPath },
    encoding: "utf8",
  });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
}

after(() => temp.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

describe("check-dist: una sola página (comportamiento previo)", () => {
  it("una web sin problemas pasa", () => {
    const r = run({ "": page('<section id="inicio"><h2>x</h2></section><a href="#inicio">i</a>') });
    assert.equal(r.code, 0, r.out);
  });
  it("un ancla sin destino falla", () => {
    const r = run({ "": page('<a href="#nada">x</a>') });
    assert.equal(r.code, 1);
    assert.match(r.out, /#nada/);
  });
  it("un wa.me con otro número falla", () => {
    assert.equal(run({ "": page("", "5491199999999") }).code, 1);
  });
});

describe("check-dist: SEO mínimo del inicio", () => {
  const files = { "robots.txt": "Sitemap: https://ejemplo.com/sitemap.xml\n", "sitemap.xml": "<urlset></urlset>" };
  const home = (host) => page().replace("<head>", `<head><link rel="canonical" href="https://${host}/">`);
  const fails = (html, pattern, f) => {
    const r = run({ "": html }, {}, f);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, pattern);
  };
  it("exige og:title, JSON-LD, robots.txt, sitemap.xml y canonical del dominio del sitemap", () => {
    assert.equal(run({ "": home("ejemplo.com") }, {}, files).code, 0);
    fails(page().replace('property="og:title"', ""), /og:title/);
    fails(page().replace(/<script type="application\/ld\+json">.*?<\/script>/, ""), /JSON-LD/);
    fails(page().replace('{"@type"', '{@type'), /JSON-LD/);
    fails(page(), /robots\.txt/, { "sitemap.xml": "" });
    fails(page(), /sitemap\.xml/, { "robots.txt": "" });
    fails(page(), /canonical/, files);
    fails(home("otro.com"), /canonical/, files);
  });
});

describe("check-dist: varias páginas", () => {
  const withPages = { pages: { services: true } };
  const servicios = page('<section id="servicios"><h2>S</h2></section>');

  it("un enlace a una página que no se generó falla", () => {
    const r = run({ "": page('<a href="/servicios">s</a>') });
    assert.equal(r.code, 1);
    assert.match(r.out, /\/servicios/);
  });
  it("enlaces que cruzan de una página a otra con destino pasan", () => {
    const r = run(
      {
        "": page('<section id="inicio"></section><a href="/servicios#servicios">s</a><a href="/servicios">t</a>'),
        servicios: page('<section id="servicios"><h2>S</h2></section><a href="/#inicio">h</a>'),
      },
      withPages,
    );
    assert.equal(r.code, 0, r.out);
  });
  it("un enlace entre páginas cuyo id no existe falla", () => {
    const r = run({ "": page('<a href="/servicios#otro">s</a>'), servicios }, withPages);
    assert.equal(r.code, 1);
    assert.match(r.out, /otro/);
  });
  it("una página activada en los datos que no se generó falla", () => {
    assert.equal(run({ "": page("") }, withPages).code, 1);
  });
  it("una página generada que los datos no activan falla", () => {
    assert.equal(run({ "": page(""), servicios }).code, 1);
  });
  it("un wa.me con otro número en la segunda página falla", () => {
    const r = run({ "": page(""), servicios: page('<section id="servicios"><h2>S</h2></section>', "5491199999999") }, withPages);
    assert.equal(r.code, 1);
  });
  it("un texto fijo de otro idioma en la segunda página falla", () => {
    const r = run({ "": page(""), servicios: page('<section id="servicios"><h2>S</h2><button aria-label="Open menu"></button></section>') }, withPages);
    assert.equal(r.code, 1);
    assert.match(r.out, /Open menu/);
  });
  it("la sección sobre-mi sin título (h2) falla", () => {
    const r = run({ "": page(""), "sobre-mi": page('<section id="sobre-mi"><p>x</p></section>') }, { pages: { about: true } });
    assert.equal(r.code, 1);
    assert.match(r.out, /sobre-mi/);
  });
});

describe("check-dist: encabezados", () => {
  it("una página sin h1 falla", () => {
    const r = run({ "": '<html lang="es"><body><a href="https://wa.me/5491100000000?text=Hola%20Dra.%20Ejemplo%2C%20quiero%20hacer%20una%20consulta">w</a></body></html>' });
    assert.equal(r.code, 1);
    assert.match(r.out, /h1/);
  });
  it("una página con dos h1 falla", () => {
    const r = run({ "": page("<h1>a</h1><h1>b</h1>") });
    assert.equal(r.code, 1);
    assert.match(r.out, /h1/);
  });
  it("un salto de h2 a h4 falla", () => {
    const r = run({ "": page("<h2>a</h2><h4>b</h4>") });
    assert.equal(r.code, 1);
    assert.match(r.out, /h4/);
  });
  it("h1, h2, h3 y vuelta a h2 pasa", () => {
    assert.equal(run({ "": page("<h2>a</h2><h3>b</h3><h2>c</h2>") }).code, 0);
  });
});

describe("mensaje de WhatsApp del formulario", () => {
  const labels = { name: "Nombre", email: "Email", subject: "Asunto", message: "Mensaje" };
  const greeting = "Hola Dra., quiero hacer una consulta";
  it("incluye los campos escritos, con su etiqueta, y omite los vacíos", async () => {
    const { buildFormMessage } = await import("../src/lib/whatsapp-form.ts");
    const text = buildFormMessage(greeting, labels, { name: " Ana ", email: "", subject: "Turno", message: "Hola $& {details}" });
    assert.equal(text, "Hola Dra., quiero hacer una consulta\n\nNombre: Ana\nAsunto: Turno\nMensaje: Hola $& {details}");
  });
});

describe("check-dist: analítica", () => {
  const data = { pages: { services: true }, analytics: { ga4Id: "G-ABC123" } };
  const section = '<section data-cookie-consent data-ga4="G-ABC123"></section>';
  const banner = `${section}<button data-cookie-preferences></button>`;
  const inline = '<script type="module">s.src="https://www.googletagmanager.com/gtag/js"</script>';
  const servicios = (extra) => page(`<section id="servicios"><h2>S</h2></section>${extra}`);

  it("con analítica exige el aviso en cada página y rechaza etiquetas que carguen solas", () => {
    const ok = run({ "": page(banner + inline), servicios: servicios(banner) }, data);
    assert.equal(ok.code, 0, ok.out);
    const missing = run({ "": page(banner), servicios: servicios("") }, data);
    assert.equal(missing.code, 1);
    assert.match(missing.out, /\[\/servicios\].*aviso de cookies/);
    const noButton = run({ "": page(banner), servicios: servicios(section) }, data);
    assert.equal(noButton.code, 1);
    assert.match(noButton.out, /\[\/servicios\].*botón de preferencias/);
    for (const tag of [
      '<script src="https://www.googletagmanager.com/gtag/js?id=G-ABC123"></script>',
      '<link rel="preconnect" href="https://connect.facebook.net">',
      '<noscript><img src="https://www.facebook.com/tr?id=1"></noscript>',
    ]) {
      const r = run({ "": page(banner), servicios: servicios(banner + tag) }, data);
      assert.equal(r.code, 1, tag);
      assert.match(r.out, /antes de aceptar/);
    }
  });

  it("sin analítica no queda rastro en ninguna página", () => {
    for (const trace of [banner, "<button data-cookie-preferences></button>", inline]) {
      const r = run({ "": page(""), servicios: servicios(trace) }, { pages: { services: true }, analytics: {} });
      assert.equal(r.code, 1, trace);
      assert.match(r.out, /sin analítica/);
    }
  });
});
