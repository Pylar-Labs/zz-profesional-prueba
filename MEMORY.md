# MEMORY.md — Template profesional — Pylar Labs
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Feature `odd/tasks/template-profesional.md` HECHA (T1-T4). Repo privado https://github.com/Pylar-Labs/template-profesional, rama `master`: 77d2635, e2bca6a (T4 fixes de revisión Chrome) y 7758952 (docs), todos en GitHub; CI verde Node 22 y 24 en 7758952.
- T4: formulario de contacto arma el wa.me con los campos (`src/lib/whatsapp-form.ts`, script mínimo; sin JS queda el enlace genérico); 1 h1 por página (`asPage`) comprobado por `check-dist`; pie `pb-24` por el flotante; tarjeta de cifras sticky.
- Contrato propio 1.0 (`site.schema.ts`): `specialty` obligatorio, `hero.photo` opcional (alt obligatorio), `about` opcional con `education`/`experience` (≤8), servicios hasta 1500 caracteres, `booking.calcomUrl` (https, `cal.com` o `*.cal.com`, sin puerto), `pages` {services, about, contact} (ausente = una sola página). Anclas `#servicios`, `#sobre-mi`, `#contacto` = ID lógico; `src/lib/pages.ts` las traduce a `/servicios`, `/sobre-mi`, `/contacto`.
- UI: `src/layouts/Layout.astro` compartido, la ruta dinámica de `src/pages/` (parámetro `page`) genera solo las páginas activadas; mapa = iframe Google Maps sin clave desde `contact.address`; botón «Reservar turno» si hay `booking`.
- Comandos verdes al cierre: test:schema 929, test:typecheck 14, check-dist.test 11; builds demo/min/max(+en/pt) + check-dist. Demo: kinesióloga ficticia (Lic. Camila Rivas, «Calle Ficticia 123 (demo)», redes `.example`).

- 2026-12-17: astro 7.4.12→7.5.2, @astrojs/react 7.1.10, vite 8.4.4 (avisos de seguridad 2 dic arreglados en 7.4.14). Verde: test:schema 929, typecheck 14, verify:ci 16 variantes, dist demo igual en contenido. Commit 7125c5d en rama `chore/astro-7.5`, PR #1 abierto (CI verde Node 22/24, sin merge). `npm audit`: 4 moderadas en `css-what` (fix = --force, mayor; no aplicado). template-landing igual: rama `chore/astro-7.5`, d87a447 (deps) + 1f36ea2 (tope test de pares 30→60 s), PR #16 (CI verde, sin merge); allí quedan cambios ajenos sin commitear en `.claude/`, `guard.mjs`, etc.
- SEO (rama `feature/seo`, sin push): lógica en `src/lib/seo.ts`; dominio solo de `VERCEL_PROJECT_PRODUCTION_URL` (`astro.config.mjs`), sin él no hay canonical/og:url y `sitemap.xml` sale sin URLs. Test `scripts/seo.test.mjs` (dentro de `test:schema`). Contrato sin cambios.
- Analítica (rama `feature/analitica` desde `feature/seo`, sin commit): contrato 1.1 con `analytics` {ga4Id, metaPixelId}; decisiones puras en `src/lib/analytics.ts`, aviso y carga en `CookieConsent.astro`, textos en `CONSENT_TEXT`. En `Layout.astro` las expresiones van pegadas a la etiqueta anterior para que sin analítica el `<body>` no cambie ni un byte. Los fixtures max* llevan `analytics`. Sin probar en navegador; la medición mejorada de GA4 (clics, scroll) se apaga en la propiedad, no en el código.

## Decisiones (y por qué)
- Sin lint/formato, igual que la landing: no divergir ni sumar dependencias.
- Se mantienen de la landing: ProductGrid, theme.css, shadcn/ui, estructura de `site.config.ts` (pedido).
- D1 contrato propio 1.0; D2 Cal.com solo botón (sin JS); D3 Google Maps iframe sin clave; D4 blog fuera de alcance; D5 `#sobre-mi`, anclas lógicas, `*.cal.com`, foto opcional, `tagline` y tono en primera persona (voseo).
- Tope del test de pares 30→60 s (coste cuadrático con los campos nuevos).
- Sin fixture permanente de páginas parciales: cambiaría el recuento de 16 variantes del CI.

## Aprendizajes y errores a evitar
- `check-dist.mjs` necesita el mismo `SITE_DATA` que el build.
- Trampas de la landing (CRLF/LF, worktrees, puertos de Astro dev, medición con iframes) aplican: ver `../template-landing/MEMORY.md`.
- GateGuard pide hechos antes del primer Write/Edit de cada archivo; auto mode bloqueó `git log`/`git diff` en la landing (reescritos a `rtk git`).

## Próximos pasos
- `/design` opcional (no hay `docs/design.md`).
- Para textos propios del formulario hay que actualizar `site-i18n.test.mjs` (fija 32 textos en es). La URL demo de Cal.com da 404 (inevitable con datos ficticios).
- Conocidos bajos: `https://cal.com/?x=1` y U+200B pasan la validación; `contacto@ejemplo-max.com` en fixtures max; `check-dist.test` no está en `test:schema`; sin comprobar clic en menú de escritorio, consola en todas las páginas ni saltos de línea de servicios en pantalla; la foto de la demo es un placeholder.
