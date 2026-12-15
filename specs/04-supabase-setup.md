# Integración de Supabase

**Estado:** Implementado
**Depende de:** SPEC 01
**Fecha:** 2026-12-15
**Objetivo:** Instalar el cliente de Supabase, configurar las variables de entorno y exponer un cliente singleton server-side en `lib/supabase.ts` listo para ser usado en futuros specs.

---

## Alcance

### Dentro

- Instalar `@supabase/supabase-js` y `@supabase/ssr` como dependencia de producción
- Añadir `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` a `.env.local` y `.env.template`
- Crear `lib/supabase/client.ts` — cliente browser para componentes `"use client"`
- Crear `lib/supabase/server.ts` — ciente server para Server Components y route handlers
- Verificar la conexión con un health-check mínimo (ping a Supabase desde una API route temporal)

### Fuera

- Creación de tablas o migraciones SQL (se hace en specs posteriores)
- Autenticación de usuarios (Supabase Auth)
- Row Level Security (se configura cuando haya tablas y RLS tenga sentido)
- Cliente de Supabase en el lado del browser

---

## Modelo de datos

Sin modelos nuevos en este spec. No se crean tablas. Solo infraestructura de conexión.

---

## Plan de implementación

1. **Instalar `@supabase/supabase-js`**
   ```bash
   npm install @supabase/supabase-js
   ```

2. **Actualizar `.env.template`** — añadir las dos nuevas variables al archivo existente:
   ```
   SUPABASE_URL=your_supabase_project_url_here
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here
   ```
   > La `SERVICE_ROLE_KEY` bypasea RLS y solo se usa server-side. Nunca debe tener prefijo `NEXT_PUBLIC_`.

3. **Crear `.env.local`** — añadir los valores reales (URL e clave del dashboard de Supabase → Settings → API):
   ```
   SUPABASE_URL=https://<tu-project-ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<service_role_key>
   ```

4. **Crear `lib/supabase.ts`**
   ```ts
   import { createClient } from '@supabase/supabase-js'

   const supabaseUrl = process.env.SUPABASE_URL!
   const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

   export const supabase = createClient(supabaseUrl, supabaseKey)
   ```
   Este módulo es server-only. No importarlo en Client Components.

5. **Health-check** — crear `app/api/supabase-health/route.ts` temporalmente:
   - `GET` handler que llama a `supabase.from('_pgsodium_key_data').select('count')` o simplemente intenta conectar
   - Devuelve `{ ok: true }` si la conexión funciona, `{ ok: false, error }` si no
   - Este archivo **se elimina** tras confirmar que la conexión funciona (es solo para verificación)

6. **Eliminar `app/api/supabase-health/route.ts`** una vez verificado

---

## Criterios de aceptación

- [x] `npm install @supabase/supabase-js` completa sin errores
- [x] `lib/supabase.ts` existe y exporta `supabase`
- [x] `.env.template` contiene `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`
- [x] `GET /api/supabase-health` devuelve `{ ok: true }` con las credenciales correctas
- [x] `GET /api/supabase-health` devuelve `{ ok: false }` si las credenciales son inválidas (verificación de error handling)
- [x] La app compila y arranca sin errores (`npm run dev`)
- [x] Ningún componente client-side importa directamente `lib/supabase.ts`

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| Tipo de clave | `SERVICE_ROLE_KEY` | `ANON_KEY` | Server-only garantiza que RLS nunca interfiere en esta fase; más flexible para futuros specs |
| Acceso desde cliente | Ninguno | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | El usuario confirmó server-only; exponer clave al browser requiere RLS bien configurado y es out of scope |
| Tablas en este spec | Ninguna | Tabla `scores` de ejemplo | El usuario pidió "solo la integración"; las tablas son specs propios |
| Singleton vs instancia por request | Singleton exportado en `lib/supabase.ts` | `createClient` en cada uso | Coherente con el patrón `lib/` del proyecto; evita reconexiones innecesarias |
