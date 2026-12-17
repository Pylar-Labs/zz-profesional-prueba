# ODD template-profesional
Estado: hecho · Rama: master (Pylar-Labs/template-profesional, privado) · Entrega: ask-on-risk
Siguiente paso: ninguno obligatorio; `/design` opcional. Push hecho: 7758952 en origin/master, CI run 50057267825 success (Node 22.23.4 y 24).

## Specs
> Palabras exactas de la persona entre comillas.
- S1: "Clona el proyecto template-landing como base para un nuevo template: Profesional independiente". Check: tras el clon, `npm run test:schema`, `npm run test:typecheck` y `npm run build` en verde como en la landing.
- S2: "Mantenemos: ProductGrid, theme.css, configuración de Shadcn/UI, estructura de site.config.ts." Check: esos archivos siguen con la misma forma (site.config.ts solo carga, valida y aplica valores por defecto).
- S3: "**Para quién:** médico, abogado, contador, kinesiólogo, etc. Cualquier plan." Check: datos demo y fixtures de un profesional; nada exclusivo de un plan.
- S4: "**Páginas:** 1 a 3 (Home, Servicios, Contacto; opcional Sobre mí / Blog)". Check: build con 1 página y con todas; menú solo enlaza páginas que existen (`check-dist.mjs`).
- S5: "Hero (nombre, especialidad, foto profesional)". Check: los tres datos visibles en Home.
- S6: "Sobre mí (formación, experiencia)". Check: sección visible con ambos; ausente si faltan los datos.
- S7: "Servicios detallados (lista con descripción más extensa que la landing genérica)". Check: límite de descripción mayor que en la landing; texto largo sin desbordes a 375/1280 px.
- S8: "Testimonios / reseñas". Check: se muestran; ausentes si no hay.
- S9: "Contacto + mapa + WhatsApp". Check: mapa visible con dirección; enlace `wa.me` con `contact.whatsapp`.
- S10: "Opcional: integración Cal.com para turnos (add-on, no incluido en plan base)". Check: sin el dato del add-on no aparece nada de Cal.com; con él, aparece.
- S11: "**ProductGrid:** poco frecuente en este nicho, pero disponible si el profesional vende productos asociados (ej: nutricionista con plan de suplementos, kinesiólogo con productos ortopédicos)." Check: sin productos no se muestra; con productos, igual que en la landing.
- S12: "Ajustá las secciones y el ProductGrid según corresponda a este tipo de negocio." Check: títulos neutros, textos de interfaz (es/en/pt) y demo adaptados al nicho.

## Decisiones abiertas (de la persona)
- D1 ✅: "contrato propio desde 1.0" (parte de una copia del 2.3 de la landing + campos nuevos; evoluciona aparte).
- D2 ✅: "a" = campo opcional (p. ej. `booking.calcomUrl`); si existe, botón «Reservar turno» (hero y contacto) que abre Cal.com; sin embed ni JS ni dependencias.
- D3 ✅: "a" = iframe de Google Maps sin clave a partir de `contact.address`, `loading="lazy"`; sin dirección no hay mapa.
- D4 ✅: "a" = blog fuera de alcance; páginas Home, Servicios, Contacto y Sobre mí opcional.
- D5 ✅ ("si tal cual", tras la revisión de T2): ancla `#nosotros` → `#sobre-mi`; anclas = ID lógico de sección, el template las traduce a la página propia si `pages` la separa (documentado en el contrato); Cal.com acepta `cal.com` y subdominios `*.cal.com`, rechaza puerto explícito y rutas vacías/`//`; `hero.photo` opcional; se mantienen `tagline` y tono en primera persona.

## Tasks
- [x] T1 (S1, S2) riesgo:medium ruta:inline(implementer) {archivos: copia desde ../template-landing; .gitignore} commit: — (sin git)
- [x] T2 (S3-S12, D1-D5) riesgo:high (contrato que consume el generador) ruta:inline(implementer) {archivos: src/content/site.schema.ts, site.config.ts, ui-text.ts, site.data.json, scripts/fixtures/*, scripts/*.test.mjs, scripts/validate-site.mjs, scripts/export-schema.mjs, docs/site-schema.md, docs/site.schema.json} commit: — · Contrato 1.0 + datos demo y fixtures de un profesional + textos es/en/pt. La forma final se muestra a la persona antes de T3.
- [x] T3 (S4-S12, D2, D3) riesgo:medium ruta:inline(implementer) {archivos: src/pages/*, src/components/sections/*, src/components/*, scripts/check-dist.mjs} commit: — · Páginas, secciones, mapa, botón Cal.com, ProductGrid ajustado.
- T4/T5 originales fusionados en T2 (datos) y T3 (UI): el cambio de contrato obliga a migrar datos y fixtures en la misma unidad para mantener el build en verde.

## Verification
- `npm run test:schema`
- `npm run test:typecheck`
- `npm run build` y luego `node scripts/check-dist.mjs`
- Builds con `SITE_DATA=scripts/fixtures/site.min.json` y `site.max.json` + `check-dist`
- UI: Chrome DevTools a 375 y 1280 px

## Known environmental failures
- (ninguno conocido)

## Log
- L1: "Clona el proyecto template-landing como base para un nuevo template: Profesional independiente

Mantenemos: ProductGrid, theme.css, configuración de Shadcn/UI,
estructura de site.config.ts.

Lo que cambia:
**Para quién:** médico, abogado, contador, kinesiólogo, etc. Cualquier plan.

**Páginas:** 1 a 3 (Home, Servicios, Contacto; opcional Sobre mí / Blog)

**Secciones:**

- Hero (nombre, especialidad, foto profesional)
- Sobre mí (formación, experiencia)
- Servicios detallados (lista con descripción más extensa que la landing genérica)
- Testimonios / reseñas
- Contacto + mapa + WhatsApp
- Opcional: integración Cal.com para turnos (add-on, no incluido en plan base)

**ProductGrid:** poco frecuente en este nicho, pero disponible si el profesional vende productos asociados (ej: nutricionista con plan de suplementos, kinesiólogo con productos ortopédicos).

Ajustá las secciones y el ProductGrid según corresponda a este
tipo de negocio."
- L2: setup ODD completado (check-setup exit 0; avisos: sin git, sin gitleaks, sin sandbox). Sin lint, como la landing (aprobado).
- L3: T1 hecho. Implementer: test:schema 856/0, test:typecheck 14/0, build OK (1 página), check-dist exit 0, check-setup exit 0; npm ci sin cambiar el lock; solo `name` cambiado en package.json. Recheck del padre (verifier): test:schema 856 pass / 0 fail. Colisiones `scripts/check-setup.mjs` y `guard.mjs`: se conservan las del destino. Los cambios sin commitear de la landing son de herramientas (.claude, check-setup, guard, .gitignore, specs/_template), no de `src/`: no afectan al clon (git log/diff no se pudieron leer por auto mode; deducido de `git status`).
- L4: T2 implementado (implementer): contrato 1.0 con `specialty` (obligatorio), `hero.photo` (opcional, alt obligatorio), `about` opcional con `education`/`experience` (≤8), servicios 1500 caracteres, `booking.calcomUrl` (solo `https://cal.com/...`), `pages` {services, about, contact} booleanos (ausente = una página). test:schema 912/0 (RED: 30 fallos antes del esquema), typecheck 14/0, build + check-dist (demo, min, max, max.en, min.pt) verdes, validate OK. Ajuste mínimo en index.astro/About.astro por `about` opcional. Tope del test de pares 30→60 s.
- L5: Revisión independiente T2: aprobado con cambios. Repitió test:schema 912/0, validate, build + check-dist OK; docs generados idénticos al esquema. Medios: (1) `unknown_anchor` ignora `pages` (#servicios en Inicio con página propia valida); (2) `REMOVED_FIELDS` cita «versión 2.0» de la landing; (3) ancla `#nosotros` vs «Sobre mí» (decisión de la persona). Bajos: demo con dirección/redes/Cal.com plausibles de reales; iconos sin relación; docs citan «500 en la landing»; Cal.com acepta `:443`, `//`; `hero.photo` opcional por confirmar.
- L6: Persona aprobó D5 «si tal cual». Tanda de corrección (implementer): 8 puntos; RED 21 fallos → GREEN; test:schema 929/0, typecheck 14/0, schema:export, build + check-dist (demo, min, max) y validate verdes. Recheck del revisor: APROBADO, hallazgos 1-6 y 8 cerrados; repitió test:schema 929/0 y validate. Bajos nuevos sin otra ronda (aceptados como conocidos): `https://cal.com/?x=1` y `/#a` validan (ruta vacía de hecho); U+200B no se rechaza; `contacto@ejemplo-max.com` en fixtures max. Pendiente de T3: `check-dist.mjs` `SECTION_IDS` aún con "nosotros".
- L7: T3 (implementer): `src/lib/pages.ts` (ownPages, onHome, resolveHref), `src/layouts/Layout.astro`, `src/pages/[page].astro` (getStaticPaths solo activadas), Hero/About/Services/Contact, `check-dist.mjs` multipágina + `scripts/check-dist.test.mjs` (RED observado → 11/0). test:schema 929/0, typecheck 14/0; builds demo (1 pág.), min (1), max (4), max.en (4), min.pt (1), parcial temporal (2) + check-dist verdes. Decisiones propias: pastilla «nombre · especialidad», servicios a 2 columnas, ancla de sección con página propia → `/servicios` sin `#`, productos y testimonios siempre en Home, sin fixture permanente de páginas parciales (cambiaría el recuento de 16 variantes del CI), check-dist.test no enganchado a `test:schema` (package.json prohibido). Verifier en Chrome (375/1280): S4-S11, D2, D3, D5 pass; sin scroll horizontal, cabecera no tapa contenido, mapa carga, `/servicios` 404 en min. No comprobado: clic en menú de escritorio, consola salvo demo 375, saltos de línea de S7 visualmente (fixture sin saltos), copy de nicho S12 a fondo. Padre: vi capturas demo 1280 y contacto max 1280, y leí `pages.ts`. Ojo: `check-dist` necesita el mismo `SITE_DATA` que el build (si no, falsos problemas).
- L8: Persona: «revisalo vos con el mcp de chrome, hace el git init en la organizacion de pylarlabs y el primer commit». `git init -b master`, commit único `77d2635` (T1-T3 juntos: repo nuevo, sin historia previa), repo PRIVADO https://github.com/Pylar-Labs/template-profesional, push OK (`ls-remote` = local). Secretos: gitleaks no instalado; búsqueda manual sin hallazgos. CI run 50046380690 en curso al reportar (Node 24 success; Node 22 construyendo, sin fallos).
- L9: Revisión completa en Chrome (verifier; el MCP estaba ocupado por otro perfil y usó Chrome headless por CDP). Verde: builds demo/max/max.en + check-dist, consola vacía, sin scroll horizontal, menú escritorio y móvil con clic en todos los enlaces, S7 con `\n\n` muestra párrafos, mapa, lang, alt. Defectos: (1) ALTA, heredado de la landing: el formulario de contacto no envía lo escrito (el botón es un wa.me con mensaje fijo; Contact.astro:25,72); (2) MEDIA: sin h1 en /servicios, /sobre-mi, /contacto; (3) MEDIA: el WhatsApp flotante tapa botones a 375 («Reservar turno», «Enviar por WhatsApp», productos) y el ícono de Facebook del pie a 1280; (4) MEDIA visual: /sobre-mi a 1280 con columna derecha vacía arriba (About.astro:49); (5) BAJA: H2→H4 en productos sin categoría; (6) BAJA: la URL demo de Cal.com da 404. El padre confirmó (3) y (4) en las capturas.
- L10: Persona eligió «a» para (1): script mínimo sin dependencias que arma el mensaje de WhatsApp con los campos del formulario (excepción declarada al «sin JS de cliente»: necesidad funcional). Se corrigen (1)-(5) en T4, con un segundo commit local. (6) no se corrige: toda URL ficticia de Cal.com da 404 y la demo debe usar datos ficticios; queda como conocido.
- [x] T4 (S5-S9, L9) commit: e2bca6a (local, sin push) · verifier en Chrome: defectos 1-5 cerrados (wa.me con campos codificados, email inválido no abre; 1 h1 por página sin saltos; 0 elementos tapados por el flotante a 375/1280; tarjeta sticky en /sobre-mi). CI verde (Node 22 y 24) solo para 77d2635. · riesgo:medium ruta:inline(implementer) {archivos: src/components/sections/Contact.astro, About.astro, ProductGrid.astro, WhatsAppFloat.astro, src/layouts/Layout.astro, src/pages/[page].astro, src/components/sections/*.astro (solo h1/h2), src/content/ui-text.ts, scripts/check-dist.mjs, scripts/check-dist.test.mjs} commit: —
