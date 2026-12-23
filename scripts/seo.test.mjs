// Tests de las etiquetas para compartir y buscadores (título, Open Graph, JSON-LD, sitemap y robots).
// Ejecutar: node --experimental-strip-types --test scripts/seo.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyDefaults } from "../src/content/site.schema.ts";
import { jsonLd, pageMeta, robotsTxt, sitemapXml } from "../src/lib/seo.ts";

const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const site = (name, change = () => {}) => {
  const data = load(name);
  change(data);
  return applyDefaults(data);
};
const SITE = new URL("https://ejemplo.com");
const withPhoto = (src) => site("site.min.json", (d) => (d.hero.photo = { src, alt: "Retrato" }));

describe("etiquetas de cada página", () => {
  it("con dominio hay canonical sin barra final; sin dominio no", () => {
    const data = site("site.min.json");
    assert.equal(pageMeta(data, "home", "/", SITE).url, "https://ejemplo.com/");
    assert.equal(pageMeta(data, "services", "/servicios", SITE).url, "https://ejemplo.com/servicios");
    assert.equal(pageMeta(data, "home", "/").url, undefined);
  });

  it("cada página tiene su título y el inicio conserva el nombre, en los tres idiomas", () => {
    const expected = {
      es: ["es_AR", "Sobre mí", "Servicios", "Contacto"],
      en: ["en_US", "About me", "Services", "Contact"],
      pt: ["pt_BR", "Sobre mim", "Serviços", "Contato"],
    };
    for (const [language, [locale, about, services, contact]] of Object.entries(expected)) {
      const data = site("site.min.json", (d) => (d.language = language));
      const title = (page) => pageMeta(data, page, "/").title;
      assert.equal(pageMeta(data, "home", "/").locale, locale);
      assert.equal(title("home"), data.name);
      assert.equal(title("about"), `${about} · ${data.name}`);
      assert.equal(title("services"), `${services} · ${data.name}`);
      assert.equal(title("contact"), `${contact} · ${data.name}`);
    }
  });

  it("con foto remota hay imagen con o sin dominio; sin foto, tarjeta summary y sin imagen", () => {
    for (const domain of [SITE, undefined]) {
      const meta = pageMeta(withPhoto("https://cdn.example/foto.jpg"), "home", "/", domain);
      assert.deepEqual(meta.image, { url: "https://cdn.example/foto.jpg", alt: "Retrato" });
      assert.equal(meta.card, "summary_large_image");
    }
    const none = pageMeta(site("site.min.json"), "home", "/", SITE);
    assert.equal(none.image, undefined);
    assert.equal(none.card, "summary");
  });

  it("una foto local solo se publica con dominio", () => {
    assert.equal(pageMeta(withPhoto("/foto.jpg"), "home", "/", SITE).image.url, "https://ejemplo.com/foto.jpg");
    const meta = pageMeta(withPhoto("/foto.jpg"), "home", "/");
    assert.equal(meta.image, undefined);
    assert.equal(meta.card, "summary");
  });
});

describe("JSON-LD", () => {
  it("lleva todo lo que traen los datos", () => {
    const data = site("site.min.json", (d) => {
      d.hero.photo = { src: "https://cdn.example/foto.jpg", alt: "Retrato" };
      d.contact = { whatsapp: "5493885550142", phone: "+54 388 555-0142", email: "a@b.example", address: "Calle 1" };
      d.social = { instagram: "https://instagram.example/x", facebook: "https://facebook.example/x" };
    });
    assert.deepEqual(JSON.parse(jsonLd(data, SITE)), {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: data.name,
      description: data.description,
      url: "https://ejemplo.com/",
      image: "https://cdn.example/foto.jpg",
      telephone: "+54 388 555-0142",
      email: "a@b.example",
      address: "Calle 1",
      sameAs: ["https://instagram.example/x", "https://facebook.example/x"],
    });
  });

  it("omite lo que falta, sin inventar", () => {
    const data = site("site.min.json", (d) => {
      d.contact = { whatsapp: "5493885550142", email: "a@b.example" };
      delete d.social;
    });
    assert.deepEqual(Object.keys(JSON.parse(jsonLd(data))), ["@context", "@type", "name", "description", "email"]);
  });

  it("un texto con </script> y comillas no cierra el script", () => {
    const text = 'a "b" </script><script>alert(1)</script>';
    const json = jsonLd(site("site.min.json", (d) => (d.description = text)));
    assert.ok(!json.includes("<"));
    assert.equal(JSON.parse(json).description, text);
  });
});

describe("sitemap.xml y robots.txt", () => {
  const locs = (xml) => [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

  it("lista las páginas que recibe: solo Inicio o varias", () => {
    assert.deepEqual(locs(sitemapXml(["/"], SITE)), ["https://ejemplo.com/"]);
    assert.deepEqual(locs(sitemapXml(["/", "/servicios", "/contacto"], SITE)), [
      "https://ejemplo.com/",
      "https://ejemplo.com/servicios",
      "https://ejemplo.com/contacto",
    ]);
  });

  it("escapa el XML", () => {
    assert.deepEqual(locs(sitemapXml(["/a?b=1&c='2'"], SITE)), ["https://ejemplo.com/a?b=1&amp;c=%272%27"]);
  });

  it("sin dominio no publica URLs", () => {
    assert.deepEqual(locs(sitemapXml(["/", "/servicios"])), []);
    assert.equal(robotsTxt(), "User-agent: *\nAllow: /\n");
  });

  it("con dominio, robots.txt enlaza el sitemap", () => {
    assert.equal(robotsTxt(SITE), "User-agent: *\nAllow: /\nSitemap: https://ejemplo.com/sitemap.xml\n");
  });
});
