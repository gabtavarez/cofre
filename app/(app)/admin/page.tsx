import { notFound } from "next/navigation";
import { ActionForm, DeleteButton, Field, fieldCls } from "@/components/forms";
import { createProKey, deleteProKey, getAdminEmail, grantProByEmail } from "@/lib/adminActions";
import { brl } from "@/lib/format";
import { PLAN_IDS, PLANS } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function Admin() {
  if (!(await getAdminEmail())) notFound();
  const admin = createAdminClient();
  const [{ data: keys }, { data: pays }, { data: access }] = await Promise.all([
    admin.from("pro_keys").select("code,plan,note,created_at,redeemed_at").order("created_at", { ascending: false }).limit(200),
    admin.from("payments").select("id,plan,amount,status,created_at").order("created_at", { ascending: false }).limit(50),
    admin.from("pro_access").select("lifetime,expires_at"),
  ]);
  const now = Date.now();
  const active = (access ?? []).filter((a) => a.lifetime || (a.expires_at && new Date(a.expires_at).getTime() > now)).length;
  const approved = (pays ?? []).filter((p) => p.status === "approved");
  const total = approved.reduce((s, p) => s + Number(p.amount), 0);
  const free = (keys ?? []).filter((k) => !k.redeemed_at);

  return (
    <>
      <header className="flex flex-col gap-1">
        <span className="text-[13px] text-muted">Só você vê esta página</span>
        <h1 className="text-3xl font-extrabold">Admin do Pro</h1>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Contas com Pro ativo" value={String(active)} />
        <Stat label="Pagamentos aprovados" value={String(approved.length)} />
        <Stat label="Total recebido" value={brl(total)} />
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-4 text-base font-bold">Gerar chaves de Pro</h2>
        <ActionForm action={createProKey} submitLabel="Gerar">
          <Field label="Plano" className="min-w-40">
            <select name="plan" className={fieldCls} defaultValue="30d">
              {PLAN_IDS.map((id) => (
                <option key={id} value={id}>
                  {PLANS[id].label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Quantas" className="w-24">
            <input name="qty" type="number" min={1} max={20} defaultValue={1} className={fieldCls} />
          </Field>
          <Field label="Para quem? (anotação)" className="min-w-52 flex-1">
            <input name="note" maxLength={80} className={fieldCls} />
          </Field>
        </ActionForm>
        <p className="mt-3 text-xs text-muted">A pessoa cola a chave em Planos → “Tenho uma chave”. Cada chave vale uma vez.</p>
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-4 text-base font-bold">Dar (ou tirar) Pro por e-mail</h2>
        <ActionForm action={grantProByEmail} submitLabel="Aplicar">
          <Field label="E-mail da conta" className="min-w-60 flex-1">
            <input name="email" type="email" required className={fieldCls} />
          </Field>
          <Field label="Ação" className="min-w-44">
            <select name="plan" className={fieldCls} defaultValue="30d">
              {PLAN_IDS.map((id) => (
                <option key={id} value={id}>
                  Dar {PLANS[id].label}
                </option>
              ))}
              <option value="revoke">Remover Pro</option>
            </select>
          </Field>
        </ActionForm>
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-3 text-base font-bold">Chaves ({free.length} livres)</h2>
        {(keys ?? []).length === 0 ? (
          <p className="text-sm text-muted">Nenhuma chave ainda.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {(keys ?? []).map((k) => (
              <li key={k.code} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-side px-4 py-2.5">
                <code className="select-all font-mono text-xs font-bold">{k.code}</code>
                <span className="text-xs text-muted">
                  {PLANS[k.plan as keyof typeof PLANS]?.label} · {k.note ?? "sem nota"} ·{" "}
                  {k.redeemed_at ? `usada em ${new Date(k.redeemed_at).toLocaleDateString("pt-BR")}` : "livre"}
                </span>
                {!k.redeemed_at && <DeleteButton action={deleteProKey.bind(null, k.code)} label="Apagar esta chave" />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-3 text-base font-bold">Pagamentos recentes</h2>
        {(pays ?? []).length === 0 ? (
          <p className="text-sm text-muted">Nenhum pagamento ainda.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {(pays ?? []).map((p) => (
              <li key={p.id} className="flex justify-between gap-3 rounded-xl bg-side px-4 py-2.5">
                <span>
                  {new Date(p.created_at).toLocaleString("pt-BR")} · {PLANS[p.plan as keyof typeof PLANS]?.label}
                </span>
                <span className="text-muted">
                  {brl(Number(p.amount))} · {p.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[20px] border border-line bg-surface p-5">
      <span className="text-xs font-bold text-muted">{label}</span>
      <div className="mt-1 text-2xl font-extrabold">{value}</div>
    </div>
  );
}
