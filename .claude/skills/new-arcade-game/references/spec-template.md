# Plantilla de spec — juego nuevo

Guardar como `specs/NN-<juego>-game.md`. Estados: `Borrador` → `Aprobado` (lo cambia el humano) → `Implementado`. Mismo formato que `specs/05-asteroids-game.md` y `specs/06-leaderboard-y-tabla-games.md`. Reemplazar todo `<...>`.

````markdown
# Juego <Nombre> en la app Next.js

**Estado:** Borrador
**Depende de:** SPEC 04, SPEC 05, SPEC 06
**Fecha:** <YYYY-MM-DD>
**Objetivo:** Portar <juego> de `references/started-games/<NN-nombre>/` (o crearlo) a `/games/<slug>` como componente React client, con pantallas intro/game-over y guardado de score + nombre en `scores` (`game_id = '<id>'`).

---

## Alcance

### Dentro

- Crear `app/games/<slug>/page.tsx` y `layout.tsx`
- Crear `components/games/<slug>/<Name>Game.tsx` — `"use client"`, canvas <W>×<H>, lógica portada de `game.js`
- Pantalla intro (título, controles, ENTER para iniciar), pausa y game over (score final, input 3 chars, guardar)
- Fila en `games` (`INSERT` / `UPDATE href`) vía MCP Supabase
- Guardado vía `POST /api/scores/<id>` (endpoint genérico existente)

### Fuera

- Autenticación, sonido, soporte táctil, scaling del canvas
- Cambios a la lógica de juego (se porta tal cual)
- <otros>

---

## Datos

- `games.id` = `<id>` · `title` = <...> · `cat` = <...> · `color` = <...> · `href` = `/games/<slug>`
- Sin tablas nuevas: scores en `scores (game_id, player_name, score)`.
- Score = <qué se envía: puntos finales>.

## Controles

| Tecla | Acción |
|---|---|
| <...> | <...> |

---

## Plan de implementación

1. **BD** — <insert/update en games>; verificar con `select`.
2. **Componente** — portar `<origen>`; estados `intro | playing | gameover`; cleanup de listeners y rAF.
3. **Rutas** — `page.tsx` + `layout.tsx`.
4. **Assets/módulos** — <si aplica>.
5. **Verificación** — build + flujo en navegador + fila en `scores` + `/hall`.

---

## Criterios de aceptación

- [ ] `/games/<slug>` carga sin errores y muestra la intro
- [ ] Enter inicia; los controles responden
- [ ] Al terminar aparece game over con el score final
- [ ] El input de nombre acepta máximo 3 caracteres
- [ ] `POST /api/scores/<id>` válido inserta en `scores` y devuelve `{ ok: true }`
- [ ] Inválido → 400; id inexistente → 404
- [ ] El score aparece en `/hall` (pestaña <JUEGO> y GLOBAL)
- [ ] La card/ficha del juego enlaza a `/games/<slug>`
- [ ] Sin listeners duplicados bajo StrictMode
- [ ] `npm run build` sin errores de TypeScript

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| <...> | <...> | <...> | <...> |

---

## Riesgos identificados

- <cleanup de listeners/rAF, tamaño canvas, assets, etc.>
````
