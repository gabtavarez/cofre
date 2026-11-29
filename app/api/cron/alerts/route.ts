import { computeAlerts } from "@/lib/alerts";
import { addDays, monthBounds, todayISO } from "@/lib/dates";
import { emailConfigured, sendEmail } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Roda todo dia (vercel.json): manda um resumo por e-mail a quem ativou os alertas e tem algo a avisar. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("unauthorized", { status: 401 });
  if (!emailConfigured()) return Response.json({ sent: 0, reason: "RESEND_API_KEY ausente" });

  const admin = createAdminClient();
  const { data: users } = await admin.from("alert_settings").select("user_id").eq("email_enabled", true);
  const today = todayISO();
  const start = monthBounds(today.slice(0, 7)).start;
  const base = process.env.APP_URL || "https://cofre-app-two.vercel.app";
  let sent = 0;

  for (const u of users ?? []) {
    const uid = u.user_id as string;
    const [{ data: accs }, { data: cats }, { data: paid }, { data: win }, { data: auth }] = await Promise.all([
      admin.from("accounts").select("initial_balance").eq("user_id", uid),
      admin.from("categories").select("id,name,kind,monthly_limit").eq("user_id", uid),
      admin.from("transactions").select("kind,amount").eq("user_id", uid).eq("paid", true).lte("date", today).limit(20000),
      admin.from("transactions").select("kind,amount,date,paid,description,category_id").eq("user_id", uid).gte("date", start).lte("date", addDays(today, 30)).limit(5000),
      admin.auth.admin.getUserById(uid),
    ]);
    const email = auth?.user?.email;
    if (!email) continue;
    const balanceToday =
      (accs ?? []).reduce((s, a) => s + Number(a.initial_balance), 0) +
      (paid ?? []).reduce((s, t) => s + (t.kind === "income" ? Number(t.amount) : -Number(t.amount)), 0);
    const alerts = computeAlerts({
      today,
      balanceToday,
      categories: (cats ?? []).map((c) => ({ id: c.id, name: c.name, kind: c.kind, monthly_limit: c.monthly_limit === null ? null : Number(c.monthly_limit) })),
      window: (win ?? []).map((t) => ({ kind: t.kind, amount: Number(t.amount), date: t.date, paid: t.paid, description: t.description, category_id: t.category_id })),
    });
    if (alerts.length === 0) continue;
    const html = `<div style="font-family:system-ui,sans-serif;max-width:520px"><h2>Seus alertas do Mymony</h2><ul>${alerts
      .map((a) => `<li style="margin:6px 0;color:${a.level === "danger" ? "#b3263e" : "#8a6100"}">${esc(a.text)}</li>`)
      .join("")}</ul><p><a href="${base}/alertas">Abrir o Mymony</a></p><p style="color:#888;font-size:12px">Você recebe este e-mail porque ativou os alertas. Para desativar, vá em Alertas no app.</p></div>`;
    if (await sendEmail(email, `Mymony: ${alerts.length} ${alerts.length === 1 ? "alerta" : "alertas"} para hoje`, html)) sent++;
  }
  return Response.json({ sent });
}
