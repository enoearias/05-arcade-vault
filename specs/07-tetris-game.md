# Juego Tetris (CAÍDA) en la app Next.js

**Estado:** Implementado
**Depende de:** SPEC 04, SPEC 05, SPEC 06
**Fecha:** 2026-12-28
**Objetivo:** Portar Tetris de `references/started-games/03-tetris/` a `/games/tetris` como componente React client, con pantallas intro/pausa/game-over y guardado de score + nombre en `scores` (`game_id = 'caida'`).

---

## Alcance

### Dentro

- Crear `app/games/tetris/page.tsx` y `layout.tsx` (passthrough, igual que Asteroids)
- Crear `components/games/tetris/TetrisGame.tsx` — `"use client"`, canvas tablero 300×600 + canvas "next" 120×120, lógica portada de `game.js`
- Pantalla intro (título, controles, ENTER para iniciar), pausa (botón y tecla `P`) y game over con input de 3 chars + guardar
- HUD: puntuación, líneas, nivel (la pieza siguiente se dibuja en su canvas)
- `UPDATE games SET href = '/games/tetris' WHERE id = 'caida'` vía MCP Supabase (la fila ya existe, `href` es `null`)
- Guardado vía `POST /api/scores/caida` (endpoint genérico existente)

### Fuera

- Autenticación, sonido, soporte táctil, scaling del canvas
- Toggle tema claro/oscuro del original (usa el tema del Vault) y `localStorage`
- Cambios a la lógica de juego (se porta tal cual, incluida la pieza "N/tuerca" y los 5 wall kicks)
- Tocar Home, `/games`, `/games/[id]`, `/hall` (leen de Supabase)

---

## Datos

- `games.id` = `caida` · `title` = CAÍDA · `cat` = PUZZLE · `color` = magenta · `cover` = `cover-tetro` (sin cambios)
- `href`: `null` → `/games/tetris`
- Sin tablas nuevas; score enviado = `score` final (entero ≥ 0).

## Controles

| Tecla | Acción |
|---|---|
| `←` / `→` | Mover |
| `↑` / `X` | Rotar (CW, kicks 0, ±1, ±2) |
| `↓` | Soft drop (+1 pt) |
| `Espacio` | Hard drop (+2 pt por celda) |
| `P` | Pausa / reanudar |
| `Esc` | Volver a intro |
| `Enter` | Iniciar (en intro) |

Puntuación: `[0,100,300,500,800] × nivel`; nivel = `floor(lines/10)+1`; `dropInterval = max(100, 1000-(nivel-1)*90)` ms.

---

## Plan de implementación

1. **BD** — `apply_migration`: `update games set href='/games/tetris' where id='caida'`; verificar con `select`.
2. **Componente** — portar `game.js`:
   - Constantes/funciones puras (`PIECES`, `rotateCW`, `collide`, `clearLines`…) a nivel de módulo; estado mutable (`board`, `current`, `next`, `score`, `lines`, `level`, `dropAccum`, `dropInterval`) local al `useEffect([screen])`
   - Sustituir `getElementById`/`overlay` por refs (`boardRef`, `nextRef`) y estado React (`screen`, `paused`, HUD)
   - Color de rejilla: constante fija (el original lee `--grid-line` del CSS)
   - Un solo `keydown` en `document` (capture, `preventDefault` en flechas/Espacio); `keyup` no necesario
   - Pausa: `pausedRef`; en pausa no acumular `dropAccum` y resetear `lastTime` al reanudar
   - `dt` en ms con clamp (≤ 100 ms) al volver de otra pestaña
   - Cleanup: `cancelAnimationFrame` + `removeEventListener` con mismas opciones
   - Game over: `spawn()` colisiona → `setScreen('gameover')` y no re-pedir rAF
   - UI con clases existentes (`av-player`, `player-hud`, `crt`, `modal-bd`…), layout: canvas tablero + panel lateral con canvas "next"
3. **Rutas** — `page.tsx` (`export const instant = false`) + `layout.tsx`.
4. **SALIR** → `/games/caida` (detalle); VOLVER AL VAULT → `/games`.
5. **Verificación** — `npm run build`, Playwright, fila en `scores`, `/hall`.

---

## Criterios de aceptación

- [x] `/games/tetris` carga sin errores y muestra la intro
- [x] Enter inicia; mover, rotar, soft/hard drop y pausa `P` responden
- [ ] Las líneas completas se eliminan, suben score/líneas/nivel y la caída se acelera
- [ ] Cuando una pieza nueva colisiona al aparecer, sale game over con el score final
- [x] El input de nombre acepta máximo 3 caracteres
- [x] `POST /api/scores/caida` válido inserta en `scores` y devuelve `{ ok: true }`; inválido → 400; id inexistente → 404
- [x] El score aparece en `/hall` (pestaña CAÍDA y GLOBAL)
- [x] El botón "Jugar" de la ficha de CAÍDA y la card enlazan a `/games/tetris`
- [ ] Sin listeners duplicados bajo StrictMode
- [x] `npm run build` sin errores de TypeScript

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| Ruta | `/games/tetris` | `/games/caida` | Estático gana al dinámico `[id]` (que es la ficha de detalle); consistente con `/games/asteroids` |
| `game_id` | Reusar `caida` | Crear fila `tetris` | Ya sembrado en SPEC 06; evita duplicado |
| Título en catálogo | Renombrar `CAÍDA` → `TETRIS` (id `caida` intacto) | Mantener `CAÍDA` | El usuario no encontraba el juego en `/games`; igual que `ASTEROIDS` |
| Tema claro/oscuro | Eliminado | Portar toggle | El Vault ya tiene su tema |
| Pieza "N" (tuerca) | Mantener | Quitar | Lógica de juego se porta tal cual |
| Estado del juego | Variables locales del efecto + `useState` solo HUD | Todo en `useState` | Evita re-renders por frame |

---

## Riesgos identificados

- **Doble listener en StrictMode**: un solo `keydown` registrado/limpiado dentro del efecto.
- **Dos canvas**: `drawNext` necesita el ctx del canvas "next"; pasar ctx explícito en vez de `_ctx` global.
- **Reanudar tras pausa**: sin resetear `lastTime`, `dt` enorme provoca caída instantánea.
- **Tamaño**: canvas 300×600 en layout CRT puede exceder viewport bajo; aceptado (scaling fuera de scope).

---

## Adenda — versión extendida (referencia: `enoearias/claude-tetris`)

Se reemplaza el Tetris básico por la versión con extras del repo de referencia.

**Incluye:** 6 modos (Clásico, Sprint 40, Basura, Tablero fijo, Invisible, Rotación inversa), hold, cola de próximas piezas, piezas especiales (tuerca, `+`, U, Y, 1×1 de premio), combos / B2B / T-spin / Perfect Clear, power-ups (bomba, rayo, tinte, gravedad, congelar), barra de energía + 5 habilidades, menú de pausa (reanudar, reiniciar, controles, nivel inicial), sonido WebAudio (`M`) y 4 skins (Retro, Neon, Pastel, Pixel art; botón en el HUD, se guarda en `localStorage`).

**Arquitectura:** `components/games/tetris/engine.ts` (lógica + canvas, sin React) · `TetrisGame.tsx` (HUD, menús, game over, guardado) · `tetris.css` (CSS global con prefijo `tt-`; los CSS modules no funcionan porque `next.config.ts` pasa todo `*.css` por el loader de Tailwind).

**Decisiones**

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| Skin PantherLAB (logo, colores, fuentes) | No portada | Incluirla como skin por defecto | Es marca de un tercero; el Vault tiene su identidad. Skin por defecto: Retro |
| Tema claro/oscuro | No portado | Portar toggle | El Vault ya es oscuro |
| Records locales (`localStorage`) | Sustituidos por `scores` en Supabase (`POST /api/scores/caida`) | Mantener ambos | Un solo leaderboard, visible en `/hall` |
| Score de todos los modos | Se guarda en el mismo `game_id` `caida` | Solo modo Clásico | Simple; el modo se muestra en el modal pero no se persiste (pendiente si se quiere ranking por modo) |
| Nombre del jugador | 3 caracteres | 12 del original | Regla de la API (SPEC 05) |

**Pendiente de verificar a mano:** habilidades (E con barra llena), power-ups, modos Basura/Fijo/Invisible/Inverso, victoria en Sprint.
