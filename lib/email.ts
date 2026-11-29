/** Envio de e-mail pelo Resend (https://resend.com). Sem RESEND_API_KEY, devolve false e nada é enviado. */
export const emailConfigured = () => !!process.env.RESEND_API_KEY;

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.ALERTS_FROM || "Mymony <onboarding@resend.dev>", to, subject, html }),
  }).catch(() => null);
  if (!res?.ok) console.error("[email] falha ao enviar", res?.status, (await res?.text().catch(() => ""))?.slice(0, 200));
  return !!res?.ok;
}
