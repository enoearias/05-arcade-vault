# Juego Asteroids en la app Next.js

**Estado:** Implementado
**Depende de:** SPEC 01, SPEC 04
**Fecha:** 2026-12-16
**Objetivo:** Portar el juego Asteroids de `references/started-games/02-asteroids/` a `/games/asteroids` como componente React client, con pantalla intro/game-over y guardado de score + nombre en Supabase.

---

## Alcance

### Dentro

- Crear `app/games/asteroids/page.tsx` — layout full-screen sin header/footer
- Crear `app/games/asteroids/layout.tsx` — layout propio que oculta la navegación global
- Crear `components/games/asteroids/AsteroidsGame.tsx` — componente `"use client"` con canvas ref que porta la lógica de `game.js`
- Pantalla **Intro** sobre el canvas: título, controles y botón "START GAME"
- Pantalla **Game Over** sobre el canvas: score final, input de nombre (3 chars) y botón "SUBMIT SCORE"
- Crear `app/api/scores/asteroids/route.ts` — `POST` que guarda `{ player_name, score }` en Supabase
- Crear migración SQL para la tabla `scores_asteroids`
- Actualizar el `href` de la card de Asteroids en la Home para que apunte a `/games/asteroids`

### Fuera

- Leaderboard / tabla de puntuaciones (spec posterior)
- Autenticación de usuario (el nombre es texto libre, anónimo)
- Efectos de sonido
- Soporte táctil/mobile
- Cambios a la lógica de juego (se porta tal cual desde `game.js`)

---

## Modelo de datos

### Tabla `scores_asteroids`

```sql
create table scores_asteroids (
  id          bigserial primary key,
  player_name text      not null,
  score       integer   not null check (score >= 0),
  created_at  timestamptz not null default now()
);
```

### API — `POST /api/scores/asteroids`

Request body:
```json
{ "player_name": "AAA", "score": 2400 }
```

Response:
```json
{ "ok": true }
// o
{ "ok": false, "error": "mensaje" }
```

---

## Plan de implementación

1. **Migración SQL** — crear la tabla `scores_asteroids` en Supabase vía MCP o SQL editor.

2. **Crear `app/api/scores/asteroids/route.ts`**
   - `POST` handler: lee `{ player_name, score }` del body
   - Valida que `player_name` sea string no vacío (máx 3 chars) y `score` sea número ≥ 0
   - Inserta en `scores_asteroids` usando `lib/supabase/server.ts`
   - Devuelve `{ ok: true }` o `{ ok: false, error }` con status apropiado

3. **Crear `components/games/asteroids/AsteroidsGame.tsx`**
   - Componente `"use client"` con `useRef<HTMLCanvasElement>` y `useEffect`
   - Portar toda la lógica de `references/started-games/02-asteroids/game.js` al componente
   - Sustituir `window.addEventListener` por listeners sobre el `document` que se limpian en el cleanup del `useEffect`
   - Gestionar estado interno: `'intro' | 'playing' | 'gameover'`
   - **Pantalla intro**: renderizar sobre el canvas (ctx) el título "ASTEROIDS", los controles y un texto "PRESS ENTER TO START"
   - **Pantalla game over**: dejar de animar el canvas y mostrar una capa HTML encima con el score, un `<input maxLength={3}` para el nombre y un botón "SUBMIT SCORE"
   - Al submit: llama a `POST /api/scores/asteroids`, luego vuelve a la pantalla intro

4. **Crear `app/games/asteroids/layout.tsx`**
   - Layout sin `<Header>` ni `<Footer>`, fondo negro, `height: 100vh`
   - Permite que el canvas ocupe todo el viewport

5. **Crear `app/games/asteroids/page.tsx`**
   - Server Component simple que renderiza `<AsteroidsGame />`

6. **Actualizar la card de Asteroids en la Home**
   - Localizar el componente/page que contiene la card de Asteroids
   - Cambiar el `href` a `/games/asteroids`

7. **Verificación visual** — abrir `/games/asteroids`, jugar hasta game over, ingresar nombre y verificar que el score se inserta en Supabase

---

## Criterios de aceptación

- [ ] `GET /games/asteroids` carga sin errores y muestra la pantalla intro
- [ ] El juego arranca al presionar Enter y la nave responde a las teclas (flechas + espacio)
- [ ] No hay header ni footer visible durante el juego
- [ ] Cuando vidas = 0 aparece la pantalla game over con el score final
- [ ] El input de nombre acepta máximo 3 caracteres
- [ ] `POST /api/scores/asteroids` con datos válidos inserta una fila en `scores_asteroids` y devuelve `{ ok: true }`
- [ ] `POST /api/scores/asteroids` con datos inválidos devuelve `{ ok: false }` con status 400
- [ ] La card de Asteroids en la Home enlaza a `/games/asteroids`
- [ ] `npm run build` completa sin errores de TypeScript

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| Integración del JS | Portar a componente React `"use client"` | Copiar `game.js` a `/public` + `<Script>` | Más idiomático Next.js; cleanup correcto de event listeners |
| Layout del juego | Layout propio sin header/footer | Layout global de la app | Experiencia inmersiva; el usuario lo confirmó |
| Ruta | `/games/asteroids` | `/asteroids`, `/play/asteroids` | Consistente con futuros juegos bajo `/games/` |
| Nombre del jugador | Texto libre 3 chars (input) | Anónimo sin nombre | El usuario quiere el estilo arcade clásico |
| Leaderboard | Fuera del scope | En este spec | Se guarda el dato ahora; la visualización va en spec posterior |
| Pantallas intro/game-over | Capa HTML sobre canvas | Solo canvas (ctx) | El input de texto es más fácil en HTML que en canvas |

---

## Riesgos identificados

- **Cleanup de event listeners**: si el `useEffect` no limpia correctamente los listeners de teclado, pueden quedar handlers duplicados al remontarse el componente en desarrollo (StrictMode). Verificar que el return del `useEffect` los elimina todos.
- **`cancelAnimationFrame`**: el loop de animación debe cancelarse en el cleanup para evitar updates sobre un canvas desmontado.
- **Tamaño del canvas**: el original es fijo 800×600. En pantallas pequeñas puede salirse del viewport. Se acepta para este spec; scaling es out of scope.
