# MVP Visual — Arcade Vault

**Estado:** Implementado  
**Depende de:** —  
**Fecha:** 2026-12-06  
**Objetivo:** Implementar las 5 pantallas visuales de Arcade Vault en Next.js 16 con App Router, sin lógica de juego real.

---

## Alcance

### Dentro

- Pantalla **Biblioteca** (`/`) — hero, filtros de categoría, búsqueda, grid de GameCards con efecto tilt
- Pantalla **Detalle** (`/game/[id]`) — cover, tags, descripción, estadísticas, leaderboard lateral, botones de acción
- Pantalla **Reproductor** (`/game/[id]/play`) — HUD (jugador/score/vidas/nivel), pantalla CRT mock animada con score aleatorio, pausa, modal de fin de juego con guardado de iniciales
- Pantalla **Auth** (`/auth`) — tabs Iniciar Sesión / Crear Cuenta, formulario, botón invitado, botones sociales decorativos
- Pantalla **Salón de la Fama** (`/hall`) — tabs por juego, podio top-3, tabla de 12 posiciones, fila del usuario logueado (si existe)
- Componente `Nav` compartido — logo, links, contador de créditos, botón auth/signout, menú móvil con drawer
- CSS portado de `references/templates/styles.css` a `app/globals.css` con todas las variables y animaciones neón
- Datos mock (`GAMES`, `CATS`, `seededScores`) en `lib/data.ts`
- Persistencia de sesión de usuario en `localStorage` (clave `av_user`)
- Persistencia de scores guardados en `localStorage` (clave `av_scores`)

### Fuera

- Lógica de juego real (canvas, controles, colisiones) — queda para specs posteriores
- Autenticación real (OAuth, base de datos) — el formulario solo simula login
- Backend / API routes
- Internacionalización

---

## Modelo de datos

```ts
// lib/data.ts
interface Game {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
  cover: string;       // clase CSS del fondo de portada
  color: "cyan" | "magenta" | "green" | "yellow";
  best: number;
  plays: string;
}

interface ScoreRow {
  rank: number;
  name: string;
  score: number;
  date: string;        // "DD/MM/YYYY"
}

interface User {
  name: string;        // máx. 10 chars, uppercase
}

interface SavedScore {
  game: string;        // Game.id
  score: number;
  name: string;
  at: number;          // Date.now()
}
```

8 juegos mock definidos en `references/templates/data.jsx`. Función `seededScores(seed, count)` para leaderboards deterministas.

---

## Plan de implementación

1. **Portar CSS** — copiar `references/templates/styles.css` a `app/globals.css`; verificar que las variables `--cyan`, `--magenta`, `--yellow`, `--line`, `--ink`, `--ink-dim`, `--ink-faint`, `--gold` y todas las clases `.av-*`, `.btn`, `.chip`, `.card`, `.crt`, `.modal-*`, `.pixel`, `.neon-*`, `.mono`, `.fade-in`, `.flicker`, `.blink`, `.pulse` están presentes.

2. **Crear `lib/data.ts`** — trasladar `GAMES`, `CATS`, `seededScores` del template a TypeScript con los tipos del modelo de datos.

3. **Crear `lib/user.ts`** — funciones `getUser()`, `setUser(u)`, `clearUser()` que leen/escriben `localStorage.av_user`; y `saveScore(entry)` para `av_scores`.

4. **Crear `components/Nav.tsx`** (Client Component) — logo, links Biblioteca / Salón de la Fama, coin counter, botón auth/signout, hamburger + drawer móvil. Recibe `user: User | null`, `onSignOut: () => void`.

5. **Crear `app/layout.tsx`** — importa fuentes (Press Start 2P, Courier Prime, JetBrains Mono via `next/font/google`), incluye `Nav` con estado de usuario gestionado con `useState` + `localStorage`, footer.

6. **Crear `app/page.tsx`** — pantalla Biblioteca: hero con título flickering, barra de búsqueda, chips de categoría, grid de `GameCard`. Filtrado client-side con `useState`.

7. **Crear `components/GameCard.tsx`** (Client Component) — tilt 3-D con `onMouseMove`, categoría badge, título, descripción, score badge, botón JUGAR. Navega a `/game/[id]` al hacer clic.

8. **Crear `app/game/[id]/page.tsx`** — pantalla Detalle: cover CSS, tags, descripción, stats strip, botones JUGAR/VOLVER, leaderboard lateral generado con `seededScores`.

9. **Crear `app/game/[id]/play/page.tsx`** (Client Component) — HUD, pantalla CRT mock con `setInterval` que incrementa score aleatoriamente (igual que el template), estado pausa/fin, modal de fin de juego con input de iniciales y botón guardar.

10. **Crear `app/auth/page.tsx`** — tabs `in`/`up`, formulario sin validación real, `onLogin` guarda user en `localStorage` y redirige a `/`, botón invitado.

11. **Crear `app/hall/page.tsx`** — tabs por juego, podio top-3, tabla de 12 posiciones, fila del usuario si está logueado.

12. **Verificación visual** — recorrer las 5 rutas, comprobar que el diseño neón coincide con el HTML de referencia en `references/templates/`.

---

## Criterios de aceptación

- [ ] `GET /` carga la Biblioteca con el hero "ARCADE VAULT", chips de categoría y 8 cards
- [ ] El filtro por categoría y la búsqueda reducen las cards visibles sin recargar
- [ ] `GET /game/bloque-buster` muestra el detalle con leaderboard de 10 posiciones
- [ ] `GET /game/bloque-buster/play` muestra el HUD; el score sube automáticamente; el botón PAUSA detiene el incremento; el botón FIN abre el modal de fin de juego
- [ ] El modal de fin de juego permite ingresar iniciales y guardar la puntuación (persiste en `localStorage`)
- [ ] `GET /auth` muestra el formulario; tras hacer submit se guarda el user en `localStorage` y redirige a `/`; el Nav muestra el nombre del usuario
- [ ] El botón "signout" en el Nav borra el user de `localStorage` y vuelve a mostrar "Iniciar Sesión"
- [ ] `GET /hall` muestra el salón con el podio y la tabla; cambiar de tab cambia el juego activo
- [ ] El Nav es responsive: en móvil aparece el hamburger y el drawer lateral
- [ ] No hay errores en consola del navegador al navegar entre las 5 rutas
- [ ] Las fuentes Press Start 2P, Courier Prime y JetBrains Mono se cargan correctamente
- [ ] Los efectos visuales (neón, CRT, tilt de cards, animaciones fade-in/flicker/blink) se ven en todas las pantallas

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| Routing | Next.js App Router (`/game/[id]`, `/hall`, `/auth`) | Hash routing del template | El proyecto ya usa App Router; URLs limpias son más mantenibles |
| Estado global de usuario | `useState` en `app/layout.tsx` + `localStorage` | Zustand / Context | Mínima complejidad para MVP; sin estado servidor necesario |
| CSS | Portado a `app/globals.css` | Tailwind utilities | El template tiene ~700 líneas de CSS custom con variables y keyframes que son más legibles en un archivo dedicado que en clases Tailwind |
| Fuentes | `next/font/google` | `<link>` en `<head>` | Optimización automática de Next.js; evita FOUC |
| Datos mock | `lib/data.ts` (TypeScript) | Importar el `.jsx` del template | El proyecto es TypeScript; los datos son estáticos y no cambian |
| Lógica de juego | Mock con `setInterval` (igual que template) | Canvas real | Fuera del alcance de este spec; la pantalla de reproductor existe solo para mostrar el shell visual |

---

## Riesgos identificados

- **CSS conflicts con Tailwind 4**: el loader de Tailwind puede interferir con las clases custom del template. Mitigación: usar prefijo `av-` para todas las clases del proyecto (ya lo hace el template) y verificar que Tailwind no purgue clases necesarias.
- **`next/font/google` y Press Start 2P**: verificar que la fuente esté disponible en Google Fonts con el subconjunto latin. Si falla, fallback a `monospace`.
- **`localStorage` en Server Components**: `lib/user.ts` debe ser usado únicamente desde Client Components o en `useEffect`.
