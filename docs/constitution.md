# Constitución — Template profesional — Pylar Labs
Principios innegociables. Toda feature y tarea debe cumplirlos. (Máx. ~15 líneas; cortos y verificables.)

1. **Simplicidad primero**: Astro estático con el mínimo de dependencias; sin backend ni JS de cliente salvo necesidad.
2. **El alcance lo autoriza la persona**: no se amplía por iniciativa propia ni por un hallazgo. Si falta una decisión que es suya, se para y se pregunta.
3. **Datos separados de interfaz**: todo contenido vive en los datos del sitio y toda paleta en `theme.css`; los componentes no llevan texto fijo. El texto fijo de la interfaz vive en un único archivo de traducciones del template, con las mismas claves en cada idioma.
4. **El build como puerta**: `npm run test:schema`, `npm run test:typecheck` y `npm run build` pasan antes de dar algo por hecho. Prohibido avanzar con tests en rojo o el build roto.
5. **El contrato con el generador es sagrado**: no romper la forma de los datos sin aprobación; el template sigue siendo reemplazable solo con datos. Un idioma nuevo exige una versión del template.
6. **Idioma**: código en inglés; documentación en español; interfaz de cada web en el idioma indicado en los datos (español por defecto).
