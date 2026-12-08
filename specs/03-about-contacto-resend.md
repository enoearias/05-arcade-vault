# About — Formulario de contacto con Resend

**Estado:** Implementado
**Depende de:** SPEC 02
**Fecha:** 2026-12-07
**Objetivo:** Conectar el formulario de contacto de `/about` a Resend para enviar correos reales a enoearias@gmail.com.

---

## Alcance

### Dentro

- Instalar `resend` como dependencia de producción
- Crear `.env.local` con `RESEND_API_KEY` y `CONTACT_EMAIL=enoearias@gmail.com`
- Crear `app/api/contact/route.ts` — POST handler que usa Resend para enviar el correo
- Actualizar `app/about/page.tsx`: `onSubmit` llama a la API route en lugar de solo actualizar estado local
- Estado `sending` que deshabilita el botón mientras espera respuesta
- Bloque terminal de error (mismo estilo visual que el terminal de éxito) si el envío falla

### Fuera

- Verificación de dominio personalizado en Resend (el usuario ya tiene la API key; el `from` usa `onboarding@resend.dev` hasta que se configure un dominio propio)
- Rate-limiting o protección anti-spam
- Correo de confirmación al remitente
- Cambios visuales al componente About (ya es idéntico al template)

---

## Modelo de datos

Sin modelos nuevos. El formulario existente ya tiene `{ name, email, msg }`. La API route los recibe como JSON y los reenvía a Resend; no se persiste nada.

---

## Plan de implementación

1. **Instalar `resend`**
   ```bash
   npm install resend
   ```

2. **Crear `.env.local`** en la raíz del proyecto:
   ```
   RESEND_API_KEY=<pegar clave del usuario>
   CONTACT_EMAIL=enoearias@gmail.com
   ```

3. **Crear `app/api/contact/route.ts`**
   - Exportar `async function POST(req: Request)`
   - Leer `{ name, email, msg }` de `req.json()`
   - Devolver `Response.json({ ok: false, error: 'Campos incompletos' }, { status: 400 })` si algún campo está vacío
   - `const resend = new Resend(process.env.RESEND_API_KEY)`
   - `resend.emails.send({ from: 'onboarding@resend.dev', to: process.env.CONTACT_EMAIL, subject: \`[Arcade Vault] Mensaje de ${name}\`, html: \`<p><b>De:</b> ${name} &lt;${email}&gt;</p><p>${msg}</p>\` })`
   - Éxito: `Response.json({ ok: true })`
   - Error: `Response.json({ ok: false, error: err.message }, { status: 500 })`

4. **Actualizar `app/about/page.tsx`**
   - Añadir `const [sending, setSending] = useState(false)` y `const [sendError, setSendError] = useState<string | null>(null)`
   - Reemplazar el `setSent(form.name.trim())` directo por una llamada async a `/api/contact`
   - Deshabilitar el botón `ENVIAR MENSAJE` mientras `sending === true`
   - Si `sendError !== null`, mostrar bloque terminal de error (mismo markup que `terminal-success` pero con una línea `> ERROR: {sendError}` en color rojo neón) en lugar del formulario

5. **Verificación visual con Playwright** — screenshot de `/about` tras enviar correctamente y tras un error

---

## Criterios de aceptación

- [ ] `npm install resend` completa sin errores
- [ ] `GET /about` carga sin errores en consola
- [ ] Formulario con campos completos llama a `POST /api/contact` y recibe `{ ok: true }`
- [ ] El correo llega a enoearias@gmail.com con asunto `[Arcade Vault] Mensaje de {nombre}`
- [ ] El formulario muestra el terminal de éxito tras un envío exitoso
- [ ] El formulario muestra el terminal de error si la API route devuelve `ok: false`
- [ ] El botón ENVIAR queda deshabilitado mientras `sending === true`
- [ ] Campos vacíos siguen mostrando el shake (sin cambios respecto a comportamiento anterior)

---

## Decisiones tomadas y descartadas

| Decisión | Elegida | Descartada | Razón |
|---|---|---|---|
| Almacenamiento de API key | `.env.local` | Hardcodeada en código | Estándar de seguridad Next.js; nunca se expone al cliente |
| Dirección destino | `CONTACT_EMAIL` en `.env.local` | Hardcodeada en route | Fácil de cambiar sin tocar código |
| Dirección `from` | `onboarding@resend.dev` | Dominio personalizado | El usuario no mencionó dominio verificado; Resend lo permite en modo prueba |
| Error handling | Terminal de error estilo retro | Toast / alert | Coherente con el diseño arcade del proyecto |

---

## Riesgos identificados

- **`onboarding@resend.dev` como sender**: algunos clientes de correo pueden marcar como spam correos de este dominio. Si ocurre, configurar un dominio propio verificado en Resend y cambiar `from`.
- **Variables de entorno en build**: Next.js solo expone variables con prefijo `NEXT_PUBLIC_` al cliente; `RESEND_API_KEY` y `CONTACT_EMAIL` son server-only y solo están disponibles en la API route — correcto por diseño.
