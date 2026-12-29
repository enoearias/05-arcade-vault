# Leaderboard real y tabla `games` en Supabase

**Estado:** Implementado
**Depende de:** SPEC 04, SPEC 05
**Fecha:** 2026-12-28
**Objetivo:** Migrar el catálogo `GAMES` y los scores a Supabase (tablas `games` y `scores`) y mostrar en `/hall` un ranking real: pestaña GLOBAL (jugadores con más récords #1) y top 10 por juego.

---

## Alcance

### Dentro

- Migración SQL: crear tabla `games` y sembrar los 8 juegos actuales de `lib/data.ts`
- Migración SQL: crear tabla genérica `scores` (`game_id` FK a `games.id`), migrar las filas de `scores_asteroids` y eliminar `scores_asteroids`
- Crear `lib/games.ts` (server-only) con queries: `getGames()`, `getGame(id)`, `getTopScores(gameId, limit)`, `getGlobalRanking()`
- Reemplazar `POST /api/scores/asteroids` por `POST /api/scores/[gameId]` y actualizar `AsteroidsGame.tsx` para usar el nuevo endpoint
- Convertir `/games`, `/games/[id]`, `/games/[id]/play`, Home (`app/page.tsx`) y `/hall` para leer de Supabase en vez de `GAMES`/`seededScores`
- `/hall`: pestaña **GLOBAL** (primera, por defecto) + una pestaña por juego con su top 10 (todos los scores, sin dedupe por nombre)
- `best` y `plays` pasan a ser valores derivados: `best = max(score)`, `plays = count(scores)` por juego; 0 si no hay scores
- Estado vacío en `/hall` y en las cards para juegos sin scores
- Eliminar `GAMES`, `seededScores` y `best`/`plays` de `lib/data.ts` (queda solo `CATS` y los tipos necesarios)

### Fuera

- Autenticación de usuarios (el nombre sigue siendo texto libre de 3 chars)
- Scores para los 7 juegos aún no implementados (existen en `games`, sin scores)
- Dedupe "mejor score por jugador" (el top lista todos los scores)
- Paginación o filtros por fecha (semana/mes/histórico)
- Sección "TU MEJOR MARCA" basada en `getUser()` de localStorage (se elimina del Hall; vuelve con auth)
- RLS y cliente Supabase en browser (todo sigue server-side con `service_role`)
- Anti-cheat / validación de que el score es legítimo

---

## Modelo de datos

### Tabla `games`

```sql
create table games (
  id          text primary key,
  title       text not null,
  short       text not null,
  long        text not null,
  cat         text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover       text not null,
  color       text not null check (color in ('cyan','magenta','green','yellow')),
  href        text,
  sort_order  integer not null default 0
);
```

- `id` conserva los valores actuales (`bloque-buster`, `caida`, `serpentina`, `gloton`, `invasores`, `rocas`, `ranaria`, `duelo-pixel`).
- `href` es `null` para juegos no implementados; Asteroids (`rocas`) lleva `/games/asteroids`.
- `sort_order` mantiene el orden actual del array.

### Tabla `scores`

```sql
create table scores (
  id          bigserial primary key,
  game_id     text not null references games(id) on delete cascade,
  player_name text not null,
  score       integer not null check (score >= 0),
  created_at  timestamptz not null default now()
);

create index scores_game_score_idx on scores (game_id, score desc);
```

- Migración de datos: `insert into scores (game_id, player_name, score, created_at) select 'rocas', player_name, score, created_at from scores_asteroids;` y después `drop table scores_asteroids;`.

### API — `POST /api/scores/[gameId]`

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

- `404` si `gameId` no existe en `games`; `400` si el body es inválido (mismas reglas que SPEC 05).

### Tipos TypeScript (en `lib/games.ts`)

```ts
type GameRow = { id: string; title: string; short: string; long: string;
  cat: Cat; cover: string; color: Color; href: string | null;
  best: number; plays: number };
type ScoreRow = { rank: number; name: string; score: number; date: string };
type GlobalRow = { rank: number; name: string; records: number; totalBest: number };
```

### Ranking GLOBAL

- Para cada juego se toma el score más alto; su `player_name` suma 1 récord.
- Se ordena por `records` desc; desempate por `totalBest` (suma de los scores #1 de ese jugador) desc.
- Se muestra top 10. Ante empate exacto de score en un juego, gana el `created_at` más antiguo.

---

## Plan de implementación

1. **Migración `games`** — crear tabla y sembrar los 8 juegos vía MCP de Supabase. Verificar con `select count(*) from games` = 8.

2. **Migración `scores`** — crear tabla + índice, copiar filas de `scores_asteroids` con `game_id = 'rocas'`. Mantener `scores_asteroids` hasta el paso 5.

3. **Crear `lib/games.ts`** — queries server-only usando `lib/supabase.ts`. `getGames()` calcula `best`/`plays` agregando `scores`.

4. **Crear `app/api/scores/[gameId]/route.ts`** — `POST` genérico con validación del juego y del body.

5. **Actualizar `AsteroidsGame.tsx`** — enviar a `/api/scores/rocas`. Borrar `app/api/scores/asteroids/route.ts` y hacer `drop table scores_asteroids`.

6. **Convertir `/games`** — Server Component que obtiene `getGames()` y pasa los datos a un Client Component de filtros (búsqueda + chips); `GameCard` recibe `GameRow`.

7. **Convertir Home, `/games/[id]` y `/games/[id]/play`** — leer `getGames()` / `getGame(id)`; `/games/[id]` usa `getTopScores(id, 10)` en lugar de `seededScores`.

8. **Convertir `/hall`** — Server Component que carga `getGames()`, `getGlobalRanking()` y `getTopScores` por juego; Client Component con las pestañas (GLOBAL primero). Reutiliza podio y tabla actuales. Estado vacío si no hay filas. Quitar bloque "TU MEJOR MARCA".

9. **Limpiar `lib/data.ts`** — eliminar `GAMES`, `seededScores`, `PLAYERS` y campos `best`/`plays`; conservar `CATS` y tipos en uso.

---

## Criterios de aceptación

- [ ] `select count(*) from games` devuelve 8 y `scores_asteroids` ya no existe
- [ ] Las filas previas de `scores_asteroids` existen en `scores` con `game_id = 'rocas'`
- [ ] `POST /api/scores/rocas` con datos válidos inserta una fila en `scores` y devuelve `{ ok: true }`
- [ ] `POST /api/scores/rocas` con datos inválidos devuelve `{ ok: false }` con status 400
- [ ] `POST /api/scores/no-existe` devuelve `{ ok: false }` con status 404
- [ ] Terminar una partida de Asteroids y enviar nombre + score hace que aparezca en `/hall` pestaña ASTEROIDS
- [ ] `/hall` abre por defecto en la pestaña GLOBAL con podio top 3 y tabla top 10
- [ ] El top de cada juego muestra como máximo 10 filas ordenadas por score desc
- [ ] El ranking GLOBAL ordena por nº de récords #1 y desempata por suma de mejores scores
- [ ] Un juego sin scores muestra estado vacío en `/hall` y `best = 0`, `plays = 0` en su card
- [ ] `/games`, `/games/[id]` y la Home muestran los 8 juegos leídos desde Supabase
- [ ] `lib/data.ts` ya no exporta `GAMES` ni `seededScores`
- [ ] `npm run build` completa sin errores de TypeScript

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| Catálogo de juegos | Tabla `games` en Supabase | Array hardcodeado | El usuario lo pidió; `scores.game_id` necesita FK |
| Tabla de scores | Genérica `scores` con `game_id` | Una tabla por juego (`scores_asteroids`) | Escala a futuros juegos y permite el ranking global con una sola query |
| Ranking global | Nº de récords #1 por juego | Suma de scores, puntos por posición | Las escalas de score por juego son incomparables (Asteroids en miles, Duelo ~24) |
| Ubicación del global | Pestaña GLOBAL en `/hall` | Ruta `/leaderboard` | Reutiliza podio/tabla del Salón de la Fama |
| Filas del top | Top 10, todos los scores | Mejor score por nombre | Jugadores anónimos sin auth; sin lógica de dedupe |
| Datos fake | Reemplazar por reales, vacío si no hay | Mantener seeded para juegos sin implementar | El usuario lo confirmó; evita mezclar datos reales y falsos |
| `best` / `plays` | Derivados de `scores` | Columnas en `games` | Evita desincronización con los scores |
| Seed de `games` | Los 8 juegos actuales | Solo Asteroids | Biblioteca y Home siguen mostrando el catálogo completo |
| `id` de Asteroids | Conservar `rocas` | Renombrar a `asteroids` | Evita cambiar rutas/enlaces existentes; solo cambia el endpoint |
| "Tu mejor marca" | Eliminar del Hall | Mantener con datos de localStorage | Dependía de datos fake; vuelve cuando haya auth |

---

## Riesgos identificados

| Riesgo | Mitigación |
|---|---|
| Pérdida de datos al migrar `scores_asteroids` | Copiar filas, verificar `count(*)` igual en ambas tablas y solo entonces hacer `drop` |
| `cacheComponents` cachea el ranking y se ve desactualizado | Leer con datos dinámicos (`<Suspense>` + fetch sin cache) o invalidar con `revalidateTag` al guardar un score; revisar `node_modules/next/dist/docs/` antes de implementar |
| Agregados `best`/`plays` lentos con muchos scores | Índice `scores (game_id, score desc)`; optimizar con vista/RPC si hiciera falta |
| Spam o scores falsos vía API pública | Aceptado en este spec (sin auth); anti-cheat queda para un spec posterior |
| Páginas cliente actuales (`/games`, `/hall`) deben partirse en server + client | Mantener los componentes de filtros/pestañas como Client Components que reciben datos por props |

---

## Qué **no** está en este spec

- Autenticación y "tu mejor marca" por usuario.
- Scores de los 7 juegos aún no implementados.
- Dedupe por jugador, paginación y filtros por fecha.
- RLS, cliente Supabase en browser y anti-cheat.
