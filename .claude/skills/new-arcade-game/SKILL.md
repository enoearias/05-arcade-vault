---
name: new-arcade-game
description: Crea o porta un juego a Arcade Vault con leaderboard integrado (componente canvas en /games/<slug>, fila en la tabla `games` de Supabase, scores vía POST /api/scores/[gameId], ranking en /hall). Usar cuando el usuario pida "nuevo juego", "portar juego", "agregar juego a la plataforma" o mencione un juego de references/started-games/ (o cualquier otro origen).
---

# New Arcade Game

Integra un juego en Arcade Vault siguiendo el patrón de los specs 05 (Asteroids) y 06 (leaderboard + tabla `games`). Flujo: **spec (método `/spec`) → aprobación humana → rama + implementación (método `/spec-impl`) → verificar**. `/spec` y `/spec-impl` solo los puede lanzar el usuario (`disable-model-invocation`); esta skill reproduce su flujo, y si el usuario ya los usó, respetar su salida y la config `specs/.spec-config.yml`.

Archivos de apoyo (leerlos cuando se indica):
- `references/spec-template.md` — plantilla del spec
- `references/game-component-template.md` — esqueleto del componente
- `references/checklist.md` — checklist de integración y verificación

## Reglas fijas

- Next.js 16.4.6 / React 19.3: **antes de escribir código**, leer la guía relevante en `node_modules/next/dist/docs/` (usar `PageProps<"/ruta">` / `RouteContext<"/ruta">`, `cacheComponents`).
- UI y textos en **español**. Código e identificadores en inglés/original.
- La lógica de juego se porta **tal cual** del original; no rediseñar mecánicas.
- Sin sonido, soporte táctil ni scaling salvo que el spec lo incluya.
- **No crear endpoint ni tabla por juego.** Scores van a la tabla genérica `scores` vía `POST /api/scores/[gameId]` (ya existe en `app/api/scores/[gameId]/route.ts`).
- `gameId` = `games.id` (p. ej. `rocas`), **no** el slug de la ruta (`/games/asteroids`). Son distintos.
- Cliente Supabase solo server-side (`lib/supabase.ts`, service_role). Nunca importar `lib/games.ts` en un Client Component.
- Nombre del jugador: 1–3 caracteres, mayúsculas. Score: entero ≥ 0.

## Flujo

### 1. Identificar el juego

- Origen en `references/started-games/NN-nombre/` (`game.js`, `index.html`, `README.md`, a veces `levels.js`, assets): leer README + `game.js` para extraer tamaño del canvas, controles, puntuación, estados, vidas/nivel, assets.
- Sin origen: pedir descripción (mecánica, controles, puntuación).
- Catálogo existente (tabla `games`, ver `execute_sql select id,title,href from games order by sort_order`): `bloque-buster`, `caida`, `serpentina`, `gloton`, `invasores`, `rocas`, `ranaria`, `duelo-pixel`. Mapeo habitual: arkanoid→`bloque-buster`, tetris→`caida`, asteroids→`rocas`. **Si el juego ya tiene fila, reusar su `id`** (solo `UPDATE games SET href`). Si no, será un `INSERT` nuevo.
- Confirmar con el usuario (AskUserQuestion) solo lo que no se pueda inferir: `id`, slug de ruta, `cat`, `color`, HUD.

### 2. Escribir el spec (método `/spec`)

1. Contexto: leer `CLAUDE.md` y los 2 specs más recientes (idioma, estados y encabezados deben coincidir). Leer `references/spec-template.md`.
2. Preguntar lo que no se pueda inferir en **bloques de 3–5** (AskUserQuestion, recomendación primera): alcance, datos (`id`, `title`, `cat`, `color`), integración, riesgos, decisiones ya cerradas (sonido, HUD, etc.). Parar cuando se sepa qué archivos cambian, primer/último paso y cómo verificar. Con origen en `started-games/` casi todo se infiere: preguntar solo lo ambiguo.
3. Escribir `specs/NN-<juego>-game.md` (NN = último número en `specs/` + 1; fecha con `date +%F`, nunca inventada). Estado inicial: **`Borrador`**. Si falta `specs/.spec-config.yml`, crearlo con `AutoCreateBranch: true` y `AutoCommitSteps: false` (ver `/spec`).
4. **No escribir código. Detenerse**: el usuario relee y cambia el estado a **`Aprobado`** él mismo (el agente nunca lo marca). Indicar el siguiente paso: aprobar e implementar.

### 3. Implementar (método `/spec-impl`)

**Precondición:** el spec debe estar en `Aprobado` (o equivalente). Si es `Borrador`/otro, parar y decirlo; no crear rama ni tocar código. Si `git status --short` no está vacío, avisar y preguntar antes de seguir (no hacer stash/commit por el usuario).

**Rama:** `git checkout -b spec-NN-<juego>-game` (nombre del archivo del spec sin `.md`). Si ya existe: cambiar a ella, revisar `git log --oneline`, proponer desde qué paso reanudar y esperar confirmación. Con `AutoCreateBranch: false`, preguntar `[y/N]` antes. Confirmar al usuario spec, rama activa y estado; mostrar objetivo, alcance, plan y criterios.

**Ritmo:** implementar **un paso del plan a la vez**, mostrar resumen de archivos tocados y esperar confirmación antes del siguiente. Commits: solo con `AutoCommitSteps: true` (un commit por paso, mensaje exacto `spec-NN-step-MM`, `git add` de archivos concretos, nunca push); si es `false`, no commitear salvo que el usuario lo pida. Ambigüedad no resuelta por el spec → parar y presentar 2–3 opciones. Pedidos fuera del alcance → anotarlos para otro spec. Los cambios al plan van al spec, no al código por sorpresa.

Pasos del plan, en este orden (seguir `references/game-component-template.md`):

1. **BD** (MCP Supabase, `apply_migration` para el INSERT/UPDATE; verificar con `execute_sql`):
   - Juego nuevo: `insert into games (id,title,short,long,cat,cover,color,href,sort_order) values (...)`. `cat` ∈ `ARCADE|PUZZLE|SHOOTER|VERSUS`; `color` ∈ `cyan|magenta|green|yellow`; `href='/games/<slug>'`.
   - Juego existente: `update games set href='/games/<slug>', title='<NOMBRE REAL>' where id='<id>'`. El `title` sembrado puede ser un nombre ficticio (`CAÍDA`); si no coincide con el juego real, renombrarlo (Asteroids = `ASTEROIDS`, Tetris = `TETRIS`, Arkanoid = `ARKANOID`) o el usuario no lo encuentra en `/games`.
2. **Componente** `components/games/<slug>/<Name>Game.tsx` (`'use client'`).
3. **Rutas** `app/games/<slug>/page.tsx` (`export const instant = false` + `<Name>Game />`) y `layout.tsx` passthrough. Copiar de `app/games/asteroids/`.
4. **Assets/módulos extra**: múltiples archivos del original (`levels.js`, `spritesheet.js`) → módulos TS en `components/games/<slug>/`; imágenes/sonidos → `public/games/<slug>/`.
5. **No tocar** Home, `/games`, `/games/[id]`, `/hall`: leen `games`/`scores` de Supabase; `href` de la fila hace que "Jugar" apunte a la ruta y el ranking aparece al existir scores.

### 4. Verificar

Seguir `references/checklist.md`: `npm run build`, flujo en navegador con Playwright MCP (screenshots a `.playwright/`), fila en `scores`, presencia en `/hall` (pestaña del juego + GLOBAL), POST inválido→400, id inexistente→404, sin listeners duplicados bajo StrictMode.

### 5. Cierre

Marcar el spec `Estado: Implementado`, tildar criterios cumplidos (los no verificados quedan sin tildar y se mencionan), borrar filas de prueba en `scores`, resumir al usuario (conciso). Commit/push/PR solo si el usuario lo pide, desde la rama `spec-NN-...`.

## Trampas conocidas

- **CSS modules no funcionan** (`next.config.ts` pasa todo `*.css` por el loader de Tailwind y exporta global). Usar un `.css` normal importado desde el componente, con clases prefijadas (`tt-`) para no colisionar; nunca editar `globals.css` con Edit/Write (el hook de prettier reformatea el archivo entero).
- **Juegos grandes**: separar `engine.ts` (lógica + canvas, sin React, con callbacks `onHud/onStatus/onGameOver`) de `<Name>Game.tsx` (HUD/menús).
- **Foco en botones**: hacer `blur()` tras clicar botones del HUD (y en el motor al recibir teclas de juego) o Espacio/Enter los reactivan.
- **ESLint `react-hooks/set-state-in-effect`**: leer `localStorage` dentro de `queueMicrotask` en el efecto de montaje.
- **Enter en la intro**: llamar `e.preventDefault()`, o activa el link/botón con foco y navega fuera de la página.

- **Cleanup del `useEffect`**: `cancelAnimationFrame` + `removeEventListener` (con las mismas opciones `capture`) o quedan handlers duplicados en StrictMode.
- **Bucle terminado**: al llegar a game over, no re-pedir rAF; `setScreen('gameover')` desde el bucle.
- **`dt`**: clamp (`Math.min(dt, 0.05)`) para evitar saltos al volver de otra pestaña.
- **Estado React desde el bucle**: usar refs/variables locales para la simulación; `useState` solo para HUD (`displayScore`, etc.).
- **Botón SALIR**: Asteroids lo apunta a su propia ruta (bug menor); en juegos nuevos apuntar a `/games/<id>` (detalle) o `/games`.
- **Cache**: con `cacheComponents` el ranking puede verse desactualizado; si un score nuevo no aparece en `/hall`, revisar docs de caché antes de tocar `lib/games.ts`.
- **Canvas fijo**: tamaño del original; el CSS `.crt-screen` lo escala con `width/height: 100%`.
