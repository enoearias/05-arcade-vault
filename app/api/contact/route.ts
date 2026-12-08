import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  const { name, email, msg } = await request.json() as { name?: string; email?: string; msg?: string };

  if (!name?.trim() || !email?.trim() || !msg?.trim()) {
    return Response.json({ ok: false, error: "Campos incompletos" }, { status: 400 });
  }

  try {
    await resend.emails.send({
      from: "onboarding@resend.dev",
      to: process.env.CONTACT_EMAIL!,
      subject: `[Arcade Vault] Mensaje de ${name.trim()}`,
      html: `<p><b>De:</b> ${name.trim()} &lt;${email.trim()}&gt;</p><p>${msg.trim().replace(/\n/g, "<br>")}</p>`,
    });
    return Response.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error desconocido";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
