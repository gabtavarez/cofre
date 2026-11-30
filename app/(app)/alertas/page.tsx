import { AlertList } from "@/components/AlertList";
import { PageHelp } from "@/components/PageHelp";
import { AlertSettings } from "@/components/AlertSettings";
import { getAlerts } from "@/lib/alertsData";
import { emailConfigured } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";

export default async function Alertas() {
  const supabase = await createClient();
  const [alerts, { data: settings }] = await Promise.all([getAlerts(), supabase.from("alert_settings").select("email_enabled").maybeSingle()]);
  return (
    <>
      <header className="flex flex-col gap-1">
        <span className="text-[13px] text-muted">Contas a vencer, limites e saldo</span>
        <h1 className="text-3xl font-extrabold">Alertas</h1>
      </header>

      <PageHelp>
        <p>Avisos para nada te pegar de surpresa:</p>
        <ul>
          <li>Contas <b>atrasadas</b> e contas que <b>vencem em até 3 dias</b>.</li>
          <li>Categorias que passaram de <b>80%</b> ou estouraram o limite do mês.</li>
          <li>Quando o <b>saldo previsto</b> fica negativo nos próximos 30 dias.</li>
        </ul>
      </PageHelp>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-4 text-base font-bold">Agora</h2>
        {alerts.length === 0 ? (
          <p className="text-sm text-muted">Tudo certo: nenhuma conta atrasada, nenhum limite estourado e o saldo projetado dos próximos 30 dias não fica negativo.</p>
        ) : (
          <AlertList alerts={alerts} />
        )}
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-4 text-base font-bold">Avisos por e-mail</h2>
        <AlertSettings enabled={!!settings?.email_enabled} available={emailConfigured()} />
      </section>
    </>
  );
}
