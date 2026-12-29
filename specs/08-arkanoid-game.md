# Juego Arkanoid (BLOQUE BUSTER) en la app Next.js

**Estado:** Implementado
**Depende de:** SPEC 04, SPEC 05, SPEC 06
**Fecha:** 2026-12-28
**Objetivo:** Portar Arkanoid de `references/started-games/04-arkanoid/` a `/games/arkanoid` como componente React client, con pantallas intro/game-over/victoria y guardado de score + nombre en `scores` (`game_id = 'bloque-buster'`).

---

## Alcance

### Dentro

- Crear `app/games/arkanoid/page.tsx` y `layout.tsx` (passthrough, igual que Asteroids/Tetris)
- Crear `components/games/arkanoid/ArkanoidGame.tsx` — `"use client"`, canvas 800×600, lógica portada de `game.js`
- Módulos TS en `components/games/arkanoid/`: `levels.ts` (de `levels.js`) y `sprites.ts` (de `assets/spritesheet.js`)
- Assets en `public/games/arkanoid/`: `spritesheet-breakout.png`, `sounds/ball-bounce.mp3`, `sounds/break-sound.mp3`
- Pantalla intro (título, controles, ENTER para iniciar), pausa (`P`/`Esc`) con selector de nivel 1–5, game over y victoria con input de 3 chars + guardar
- HUD (dibujado en el canvas, como el original): score, nivel, vidas
- `UPDATE games SET href = '/games/arkanoid', title = 'ARKANOID' WHERE id = 'bloque-buster'` vía MCP Supabase (la fila ya existe, `href` es `null`)
- Guardado vía `POST /api/scores/bloque-buster` (endpoint genérico existente)

### Fuera

- Autenticación, soporte táctil, scaling del canvas
- Cambios a la lógica de juego (se porta tal cual: 1 bloque por frame, rebote simple `vy = -vy`, sin ángulo según punto de impacto en el paddle)
- Tocar Home, `/games`, `/games/[id]`, `/hall` (leen de Supabase)

---

## Datos

- `games.id` = `bloque-buster` · `title` = BLOQUE BUSTER → **ARKANOID** · `cat` = ARCADE · `color` = cyan · `cover` sin cambios
- `href`: `null` → `/games/arkanoid`
- Sin tablas nuevas; score enviado = `score` final (entero ≥ 0, 10 pts por bloque, acumulado en los 5 niveles).
- Se guarda score tanto en game over como en victoria.

## Controles

| Tecla | Acción |
|---|---|
| Mouse (mover) | Mover paddle |
| `←` / `→` | Mover paddle (400 px/s) |
| `P` / `Esc` | Pausa / reanudar |
| Click en botones 1–5 (pausa) | Saltar a ese nivel (reinicia bloques y pelota; conserva score y vidas) |
| `Enter` | Iniciar (en intro) |

Reglas: 3 vidas; pelota cae → −1 vida y reposiciona; 0 vidas → game over; limpiar nivel 5 → victoria. Velocidad pelota = `(200, -300) × LEVELS[n].speed` (1.00, 1.10, 1.21, 1.33, 1.46).

---

## Plan de implementación

1. **BD** — `apply_migration`: `update games set href='/games/arkanoid', title='ARKANOID' where id='bloque-buster'`; verificar con `select`.
2. **Assets** — copiar PNG y 2 mp3 a `public/games/arkanoid/`.
3. **Módulos** — `levels.ts` (generación de `LEVELS` tipada) y `sprites.ts` (`SPRITES`, `EXPLOSION_FRAMES`, `EXPLOSION_DURATION`, `loadSpritesheet`, `drawSprite`, `drawFrame`; sin estado global compartido entre montajes: la imagen se cachea a nivel de módulo, es idempotente).
4. **Componente** — portar `game.js`:
   - Constantes a nivel de módulo; estado mutable (`paddle`, `ball`, `blocks`, `explosions`, `lives`, `score`, `currentLevel`, `keys`) local al `useEffect([screen])`
   - `canvas` por ref; `document.getElementById` eliminado
   - Estados React: `screen` (`intro | playing | gameover | win`) + `displayScore`/HUD solo para el modal final
   - `keydown`/`keyup` en `document` (capture, `preventDefault` en flechas y Enter); `mousemove`/`click` en el canvas
   - `dt` en segundos con clamp (`Math.min(dt, 0.05)`); `lastTime` se resetea al reanudar de pausa
   - Sonido: `Audio` creado dentro del efecto; `cloneNode().play()` con `.catch(() => {})` (política de autoplay)
   - Cleanup: `cancelAnimationFrame` + `removeEventListener` con mismas opciones de captura
   - Fin de partida: `gameState` ≠ `playing` → `setScreen('gameover' | 'win')` y no re-pedir rAF
   - UI con clases existentes (`av-player`, `player-hud`, `crt`, `modal-bd`…) igual que Tetris/Asteroids
5. **Rutas** — `page.tsx` (`export const instant = false` + `<ArkanoidGame />`) + `layout.tsx` passthrough.
6. **SALIR** → `/games/bloque-buster` (detalle); VOLVER AL VAULT → `/games`.
7. **Verificación** — `npm run build`, Playwright (screenshots a `.playwright/`), fila en `scores`, `/hall`.

---

## Criterios de aceptación

- [x] `/games/arkanoid` carga sin errores y muestra la intro
- [x] Enter inicia; mouse y flechas mueven el paddle; pausa `P`/`Esc` responde
- [x] Los bloques se rompen con explosión y sonido, suben el score y al limpiar el nivel se avanza (velocidad creciente)
- [x] El selector de nivel en pausa salta al nivel elegido
- [x] Perder las 3 vidas muestra game over con el score final
- [ ] Completar el nivel 5 muestra victoria (no verificado a mano)
- [x] El input de nombre acepta máximo 3 caracteres
- [x] `POST /api/scores/bloque-buster` válido inserta en `scores` y devuelve `{ ok: true }`
- [x] Inválido → 400; id inexistente → 404
- [x] El score aparece en `/hall` (pestaña ARKANOID y GLOBAL)
- [x] El botón "Jugar" de la ficha y la card enlazan a `/games/arkanoid`
- [x] Sin listeners duplicados bajo StrictMode
- [x] `npm run build` sin errores de TypeScript

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| Ruta | `/games/arkanoid` | `/games/bloque-buster` | Estático gana al dinámico `[id]` (ficha de detalle); consistente con `/games/asteroids` y `/games/tetris` |
| `game_id` | Reusar `bloque-buster` | Crear fila `arkanoid` | Ya sembrado en SPEC 06; evita duplicado |
| Título en catálogo | Renombrar `BLOQUE BUSTER` → `ARKANOID` (id intacto) | Mantener nombre ficticio | Mismo criterio que `ASTEROIDS`/`TETRIS`: el usuario debe encontrar el juego real en `/games` |
| Sonido | Portar los 2 efectos del original | Dejarlo fuera (default del skill) | Es parte de las specs 02/03 del original; se porta tal cual. Sin música ni toggle |
| Pausa con selector de nivel | Dibujado en canvas, como el original | Modal HTML | Port fiel; hit-test por coordenadas con escala `canvas.width/rect.width` |
| Estado del juego | Variables locales del efecto + `useState` solo pantallas/modal | Todo en `useState` | Evita re-renders por frame |
| Salto de nivel desde pausa | Se mantiene (conserva score) | Quitar (permite farmear score) | Lógica se porta tal cual; si se considera trampa en el ranking, revisar luego |

---

## Riesgos identificados

- **Doble listener en StrictMode**: `keydown`/`keyup`/`mousemove`/`click` registrados y limpiados dentro del efecto.
- **Spritesheet async**: el loop arranca solo tras `onload`; si el efecto se limpia antes, no iniciar rAF (flag `cancelled`).
- **Autoplay de audio**: `play()` puede rechazar la promesa antes de la primera interacción; capturar con `.catch`.
- **Reanudar tras pausa**: sin resetear `lastTime`, `dt` enorme mueve la pelota de golpe (mitigado por clamp).
- **Ranking**: el selector de nivel permite inflar score saltando niveles; aceptado por ahora (lógica tal cual).
- **Tamaño**: canvas 800×600 en layout CRT; escalado CSS por `.crt-screen` (el hit-test del click usa `getBoundingClientRect`).
