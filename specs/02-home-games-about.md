# Home Page + /games + About

**Estado:** Implementado
**Depende de:** SPEC 01
**Fecha:** 2026-12-07
**Objetivo:** Añadir página de inicio y sobre nosotros, mover la biblioteca a `/games`, y renombrar la ruta `/game/[id]` a `/games/[id]`.

---

## Alcance

### Dentro

- Nueva página **Home** (`/`) portada de `references/templates/home-about/home.jsx` con hero, sección "¿Por qué Arcade Vault?", preview de juegos, stats, actividad en vivo, pricing y CTA final
- Mover **Biblioteca** de `/` a `/games`
- Renombrar ruta `/game/[id]` → `/games/[id]` y `/game/[id]/play` → `/games/[id]/play`
- **Nav** actualizado: HOME (`/`) · GAMES (`/games`) · SALÓN DE LA FAMA (`/hall`) · ACERCA DE (`/about`)
- Añadir estilos específicos de Home/About de `references/templates/home-about/styles.css` a `app/globals.css` (solo las reglas no presentes ya)
- Verificación visual con Playwright (screenshots de las 4 rutas)
- Los screenshoots de Playwright ubicarlos en `.playright`

### Fuera

- Nueva página **About** (`/about`) portada de `references/templates/home-about/about.jsx` con sección hero + formulario de contacto frontend
- Backend real para el formulario de contacto de About — solo frontend/simulado
- Actividad en vivo real (puntuaciones y ranking del ticker son datos mock hardcodeados)
- Lógica de juego real (sin cambios respecto a SPEC 01)

---

## Modelo de datos

Sin cambios. Se reutiliza `GAMES` de `lib/data.ts` en la Home para el mini-rail de juegos disponibles.

---

## Plan de implementación

1. **CSS** — Leer `references/templates/home-about/styles.css` e identificar reglas de `.home-*`, `.about-*`, `.feature-*`, `.mini-*`, `.stats-*`, `.activity-*`, `.pricing-*`, `.contact-*`, `.highlight-*`, `.reveal`, `.silo`, `.hero-*`, `.final-*`, `.faq-*`, `.top-*`, `.ticker`, `.tick-*`, `.tp-*`, `.ac-*`, `.stat-*`, `.pc-*`. Añadirlas al final de `app/globals.css` sin duplicar variables `:root` ni reglas `body`/`html` ya presentes.

2. **Mover Biblioteca** — Crear `app/games/page.tsx` copiando el contenido actual de `app/page.tsx` (componente `BibliotecaPage`). No eliminar `app/page.tsx` todavía.

3. **Renombrar /game → /games** — Crear los archivos bajo `app/games/[id]/` y `app/games/[id]/play/` copiando el contenido de `app/game/[id]/` con estos ajustes:
   - `app/games/[id]/page.tsx`: `href="/game/${id}/play"` → `href="/games/${id}/play"`, botón VOLVER → `/games`
   - `app/games/[id]/play/PlayPageClient.tsx`: cualquier link `/game/` → `/games/`
   - Eliminar carpeta `app/game/` completa

4. **Actualizar GameCard** — En `components/GameCard.tsx`: `/game/${game.id}` → `/games/${game.id}`

5. **Home page** — Reemplazar `app/page.tsx` con Client Component TypeScript portando `home.jsx`:
   - `"use client"` + `useRouter` de `next/navigation`
   - Hook `useReveal` con `IntersectionObserver`
   - Componentes `FloatingSilhouettes`, `MiniCard`, `FeatureIcon` en el mismo archivo
   - Mapeo de navegación: `biblioteca` → `/games`, `detalle` → `/games/[id]`, `auth` → `/auth`, `salon` → `/hall`
   - Importar `GAMES` de `@/lib/data`

6. **About page** — Crear `app/about/page.tsx` como Client Component TypeScript portando `about.jsx`:
   - Componente `HighlightIcon` incluido en el mismo archivo
   - Formulario de contacto solo frontend (sin acción real al enviar)

7. **Nav** — En `components/Nav.tsx`:
   - Añadir link `HOME` → `/` (activo: `pathname === "/"`)
   - Renombrar `BIBLIOTECA` → `GAMES` → `/games` (activo: `pathname === "/games"` o `pathname.startsWith("/games")`)
   - Mantener `SALÓN DE LA FAMA` → `/hall`
   - Añadir `ACERCA DE` → `/about` (activo: `pathname === "/about"`)

8. **Verificación con Playwright** — Screenshots de `/`, `/games`, `/games/bloque-buster`, `/about`. Verificar los 4 links del Nav en cada ruta. Guardar en `.playwright/`.

---

## Criterios de aceptación

- [ ] `GET /` carga la Home con hero "EL ARCADE CLÁSICO ESTÁ DE VUELTA" y botón "EXPLORAR JUEGOS"
- [ ] Botón "EXPLORAR JUEGOS" navega a `/games`
- [ ] Botón "INSERTAR MONEDA →" (CTA final) navega a `/games`
- [ ] Mini-rail en Home muestra los primeros 6 juegos con link a `/games/[id]`
- [ ] `GET /games` carga la Biblioteca con hero, filtros y 8 cards (sin cambios visuales respecto a SPEC 01)
- [ ] `GET /games/bloque-buster` carga el detalle del juego
- [ ] `GET /games/bloque-buster/play` carga el reproductor
- [ ] `GET /game/bloque-buster` responde 404 (ruta eliminada)
- [ ] `GET /about` aun no carga la página con "ACERCA DE ARCADE VAULT" no hace nada
- [ ] El formulario de contacto muestra el terminal de éxito al enviarse con campos completos; muestra shake si hay campos vacíos
- [ ] Nav muestra 4 links: HOME · GAMES · SALÓN DE LA FAMA · ACERCA DE
- [ ] El link activo del Nav resalta correctamente en cada ruta
- [ ] No hay errores en consola al navegar entre las 4 rutas principales

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| URL de la Biblioteca | `/games` | `/biblioteca` | El usuario prefirió `/games`; unifica el prefijo con `/games/[id]` |
| Componentes auxiliares de Home/About | Mismo archivo que la página | Componentes separados en `/components` | Son componentes de presentación usados solo en esa página; no justifican archivo separado |
| Formulario de contacto About | Solo frontend | Integración con servicio externo | Fuera del alcance; consistente con la filosofía mock de SPEC 01 |
| Nombre del link Nav para Biblioteca | GAMES | BIBLIOTECA | El usuario especificó el nombre "Games" |

---

## Riesgos identificados

- **Colisión de estilos CSS**: `home-about/styles.css` redefine variables `:root` y estilos `body`/`html` que ya existen en `app/globals.css`. Solo deben añadirse las reglas de componentes nuevos, no las variables base.
- **`app/game/` todavía referenciado**: verificar con `grep -r "/game/"` que no quedan referencias a la ruta antigua antes de eliminar la carpeta.
