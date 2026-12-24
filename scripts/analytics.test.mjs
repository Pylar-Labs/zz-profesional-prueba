// Tests de la analítica opcional: contrato `analytics`, textos del aviso y decisiones (qué cargar, elección, cookies).
// Ejecutar: node --experimental-strip-types --test scripts/analytics.test.mjs   (o: npm run test:schema)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyDefaults, validateSite } from "../src/content/site.schema.ts";
import { CONSENT_TEXT } from "../src/content/ui-text.ts";
import { CONSENT_KEY, cookieExpirations, readChoice, saveChoice, scriptUrls } from "../src/lib/analytics.ts";

const MIN = () => JSON.parse(readFileSync(new URL("./fixtures/site.min.json", import.meta.url), "utf8"));
const withAnalytics = (analytics) => ({ ...MIN(), analytics });
const codes = (analytics) => validateSite(withAnalytics(analytics)).errors.map((e) => `${e.path}:${e.code}`);

describe("contrato analytics", () => {
  it("admite los dos identificadores, uno solo o ninguno", () => {
    for (const ok of [{ ga4Id: "G-ABC123", metaPixelId: "123456789012345" }, { ga4Id: "G-AB12" }, { metaPixelId: "12345" }, {}]) {
      assert.deepEqual(codes(ok), [], JSON.stringify(ok));
    }
  });

  it("rechaza formatos inválidos", () => {
    const bad = {
      ga4Id: ['G-ABC123</script>', 'G-ABC"123', "G-abc123", "g-ABC123", "G-ABC 123", " G-ABC123", "G-ABC123\n", "G-ABC", `G-${"A".repeat(21)}`, "UA-12345", ""],
      metaPixelId: ["12345</script>", '12345"', "12 345", " 12345", "12345\n", "1234", "1".repeat(21), "12345a", ""],
    };
    for (const [key, values] of Object.entries(bad)) {
      for (const value of values) {
        assert.deepEqual(codes({ [key]: value }), [`analytics.${key}:invalid_analytics_id`], JSON.stringify(value));
      }
    }
  });

  it("es un objeto estricto", () => {
    assert.deepEqual(codes({ gtmId: "GTM-1" }), ["analytics.gtmId:unrecognized_field"]);
  });

  it("un objeto vacío o ausente equivale a no tener analítica", () => {
    assert.equal("analytics" in applyDefaults(MIN()), false);
    assert.equal("analytics" in applyDefaults(withAnalytics({})), false);
    assert.deepEqual(applyDefaults(withAnalytics({ metaPixelId: "12345" })).analytics, { metaPixelId: "12345" });
  });
});

describe("textos del aviso", () => {
  it("son los acordados en los tres idiomas", () => {
    const expected = {
      es: ["Esta web usa cookies para medir las visitas.", "Esta web usa cookies para medir las visitas y la publicidad.", "Aceptar", "Rechazar", "Preferencias de cookies"],
      en: ["This site uses cookies to measure visits.", "This site uses cookies to measure visits and advertising.", "Accept", "Reject", "Cookie preferences"],
      pt: ["Este site usa cookies para medir as visitas.", "Este site usa cookies para medir as visitas e a publicidade.", "Aceitar", "Recusar", "Preferências de cookies"],
    };
    for (const [language, texts] of Object.entries(expected)) {
      const t = CONSENT_TEXT[language];
      assert.deepEqual([t.message, t.messageAds, t.accept, t.reject, t.preferences], texts);
    }
  });
});

// Almacenamiento en memoria; `broken` nombra las operaciones que lanzan.
const storage = (initial, broken = []) => {
  const map = new Map(initial === undefined ? [] : [[CONSENT_KEY, initial]]);
  const guard = (op) => {
    if (broken.includes(op)) throw new Error("SecurityError");
  };
  return () => ({
    getItem: (k) => (guard("get"), map.get(k) ?? null),
    setItem: (k, v) => (guard("set"), map.set(k, v)),
    removeItem: (k) => (guard("remove"), map.delete(k)),
  });
};
const denied = () => {
  throw new Error("SecurityError");
};

describe("elección guardada", () => {
  it("lee aceptada, rechazada y ausente; otro valor es sin elección", () => {
    assert.equal(CONSENT_KEY, "cookie-consent");
    assert.equal(readChoice(storage("accepted")), "accepted");
    assert.equal(readChoice(storage("rejected")), "rejected");
    assert.equal(readChoice(storage()), null);
    assert.equal(readChoice(storage("yes")), null);
  });

  it("si localStorage lanza, es sin elección y nada falla", () => {
    assert.equal(readChoice(denied), null);
    assert.equal(readChoice(storage("accepted", ["get"])), null);
    assert.doesNotThrow(() => saveChoice(denied, "accepted"));
  });

  it("guarda la elección; si no se puede escribir, no deja la anterior", () => {
    const ok = storage();
    saveChoice(ok, "rejected");
    assert.equal(readChoice(ok), "rejected");
    const full = storage("accepted", ["set"]);
    saveChoice(full, "rejected");
    assert.equal(readChoice(full), null);
  });
});

describe("qué se carga y qué se borra", () => {
  const ids = { ga4Id: "G-ABC123", metaPixelId: "12345" };
  const GA = "https://www.googletagmanager.com/gtag/js?id=G-ABC123";
  const META = "https://connect.facebook.net/en_US/fbevents.js";

  it("solo tras aceptar, y solo lo que tiene identificador", () => {
    assert.deepEqual(scriptUrls("accepted", ids), { ga4: GA, meta: META });
    assert.deepEqual(scriptUrls("accepted", { ga4Id: ids.ga4Id }), { ga4: GA });
    assert.deepEqual(scriptUrls("accepted", { metaPixelId: ids.metaPixelId }), { meta: META });
    assert.deepEqual(scriptUrls("rejected", ids), {});
    assert.deepEqual(scriptUrls(null, ids), {});
  });

  it("caduca solo las cookies _ga*, _fbp y _fbc, también en los dominios superiores", () => {
    const out = cookieExpirations("_ga=1; _ga_ABC=2; _fbp=3; _fbc=4; sesion=5; my_ga=6", "www.ejemplo.com");
    const past = "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    for (const name of ["_ga", "_ga_ABC", "_fbp", "_fbc"]) {
      for (const domain of ["", "; domain=www.ejemplo.com", "; domain=ejemplo.com"]) {
        assert.ok(out.includes(`${name}${past}${domain}`), `${name}${domain}`);
      }
    }
    assert.equal(out.length, 12);
    assert.deepEqual(cookieExpirations("", "localhost"), []);
  });
});
