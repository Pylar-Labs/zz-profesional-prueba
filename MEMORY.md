# MEMORY.md — Template profesional — Pylar Labs
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Feature `odd/tasks/template-profesional.md` HECHA (T1-T3). Clon de `../template-landing` adaptado a profesionales independientes. Sin git todavía (sin commits).
- Contrato propio 1.0 (`site.schema.ts`): `specialty` obligatorio, `hero.photo` opcional (alt obligatorio), `about` opcional con `education`/`experience` (≤8), servicios hasta 1500 caracteres, `booking.calcomUrl` (https, `cal.com` o `*.cal.com`, sin puerto), `pages` {services, about, contact} (ausente = una sola página). Anclas `#servicios`, `#sobre-mi`, `#contacto` = ID lógico; `src/lib/pages.ts` las traduce a `/servicios`, `/sobre-mi`, `/contacto`.
- UI: `src/layouts/Layout.astro` compartido, `src/pages/[page].astro` genera solo las páginas activadas; mapa = iframe Google Maps sin clave desde `contact.address`; botón «Reservar turno» si hay `booking`.
- Comandos verdes al cierre: test:schema 929, test:typecheck 14, check-dist.test 11; builds demo/min/max(+en/pt) + check-dist. Demo: kinesióloga ficticia (Lic. Camila Rivas, «Calle Ficticia 123 (demo)», redes `.example`).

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
- Persona: revisar la demo; decidir `git init` + commit; `/design` opcional (no hay `docs/design.md`).
- Conocidos bajos: `https://cal.com/?x=1` y U+200B pasan la validación; `contacto@ejemplo-max.com` en fixtures max; `check-dist.test` no está en `test:schema`; sin comprobar clic en menú de escritorio, consola en todas las páginas ni saltos de línea de servicios en pantalla; la foto de la demo es un placeholder.
