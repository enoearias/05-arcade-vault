# Checklist — integración y verificación

## Integración

- [ ] Spec `specs/NN-<juego>-game.md` aprobado por el usuario
- [ ] Fila en `games` correcta (`select * from games where id='<id>'`), `href='/games/<slug>'`
- [ ] `components/games/<slug>/<Name>Game.tsx` con `'use client'`
- [ ] `app/games/<slug>/page.tsx` (`export const instant = false`) + `layout.tsx`
- [ ] Fetch a `/api/scores/<id>` (gameId, no slug)
- [ ] SALIR apunta a `/games/<id>` o `/games`
- [ ] Assets en `public/games/<slug>/` si aplica
- [ ] Sin endpoint/tabla nuevos por juego

## Verificación

1. `npm run build` → sin errores TS.
2. `npm run dev`; Playwright MCP:
   - `browser_navigate` a `/games/<slug>` → intro visible, sin header/footer extra inesperado.
   - `browser_press_key` Enter → juego corre; probar controles.
   - Forzar fin (botón FIN o jugar hasta perder) → modal con score.
   - Escribir 3+ letras en el input → máx 3.
   - Guardar → aparece `▸ PUNTUACIÓN GUARDADA_`.
   - Screenshots con `filename` bajo `.playwright/` (la carpeta está en `.gitignore`).
3. BD: `select * from scores where game_id='<id>' order by created_at desc limit 3` → fila nueva con nombre en mayúsculas.
4. `/hall`: pestaña del juego muestra el score; GLOBAL cuenta el récord #1.
5. API:
   - body inválido (`player_name:""`, `score:-1`) → 400 `{ok:false}`
   - `/api/scores/no-existe` → 404
6. StrictMode: abrir/cerrar la ruta varias veces; la nave/pieza no debe responder doble ni acelerarse.
7. Limpieza: borrar filas de prueba en `scores` si el usuario no quiere conservarlas (preguntar antes).
8. Spec → `Estado: Implementado`, criterios tildados.
