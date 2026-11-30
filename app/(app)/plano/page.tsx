import { ProfileForm } from "@/components/ProfileForm";
import { PageHelp } from "@/components/PageHelp";
import { proGate } from "@/components/ProGate";
import { DEFAULT_PROFILE, buildPlan, type Profile } from "@/lib/advisor";
import { createClient } from "@/lib/supabase/server";
import { getDebts, getGoals, getInvestments, getMonthlySurplus, getNetWorth } from "@/lib/data";
import { monthLabel, shiftMonth, todayISO } from "@/lib/dates";
import { getFreeBudget } from "@/lib/free";
import { brl } from "@/lib/format";

const COLORS = { dividas: "#ff8fa3", reserva: "#38bdf8", metas: "#b9a7ff", investir: "#c8f169" } as const;

export default async function Plano() {
  const gate = await proGate("Plano de dinheiro", "Receba um plano mensal de poupança e uso do dinheiro, montado com o seu perfil, metas, dívidas e a sua rotina de receitas e despesas.");
  if (gate) return gate;

  const today = todayISO();
  const supabase = await createClient();
  const [{ data: row }, surplus, free, goals, debts, invs, nw] = await Promise.all([
    supabase.from("finance_profile").select("stability,risk,objective,dependents").maybeSingle(),
    getMonthlySurplus(today),
    getFreeBudget(today.slice(0, 7)),
    getGoals(),
    getDebts(),
    getInvestments(),
    getNetWorth(today),
  ]);
  const saved = !!row;
  const profile: Profile = row ? (row as Profile) : DEFAULT_PROFILE;

  const safeInv = invs.filter((i) => i.kind === "renda_fixa" || i.kind === "tesouro").reduce((s, i) => s + i.current_value, 0);
  const plan = buildPlan({
    profile,
    today,
    avgIncome: surplus.avgIncome,
    avgSurplus: surplus.avg,
    essentials: free.essentials,
    liquid: Math.max(0, nw.accounts) + safeInv,
    debts: debts.map((d) => ({ name: d.name, balance: d.current_balance, rate: d.monthly_rate, payment: d.monthly_payment })),
    goals: goals.map((g) => ({ name: g.name, target: g.target_amount, saved: g.saved, date: g.target_date })),
    yearlyIncome: surplus.yearlyIncome,
    monthsOfData: surplus.months,
  });
  const total = plan.buckets.reduce((s, b) => s + b.amount, 0);

  return (
    <>
      <header className="flex flex-col gap-1">
        <span className="text-[13px] text-muted">Para onde o seu dinheiro deve ir, em ordem de prioridade</span>
        <h1 className="text-3xl font-extrabold">Plano de dinheiro</h1>
      </header>

      <PageHelp>
        <p>Uma sugestão de para onde mandar o dinheiro que sobra todo mês, na ordem que mais ajuda.</p>
        <ul>
          <li>Responda as 4 perguntas do perfil. O app cruza com suas receitas, despesas, metas e dívidas.</li>
          <li>A ordem é: <b>dívidas caras</b> (juros altos), <b>reserva de emergência</b>, <b>metas</b> e, por fim, <b>investir</b>.</li>
          <li>Reserva de emergência é um dinheiro guardado para imprevistos, como 3 a 6 meses das suas despesas básicas.</li>
        </ul>
      </PageHelp>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-1 text-base font-bold">Seu perfil</h2>
        <p className="mb-4 text-xs text-muted">Quatro perguntas rápidas. O plano cruza as respostas com os seus lançamentos, metas e dívidas.</p>
        <ProfileForm profile={profile} saved={saved} />
      </section>

      {!saved ? (
        <p className="rounded-[20px] border border-dashed border-edge bg-side p-8 text-center text-sm text-muted">
          Responda acima e clique em “Gerar meu plano”.
        </p>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            <Stat
              label="Dá para guardar por mês"
              value={brl(plan.capacity)}
              hint={`${plan.savingsRate.toLocaleString("pt-BR")}% da renda de um mês normal${surplus.yearlyIncome > 0 ? ", sem o 13º" : ""}`}
            />
            <Stat
              label="Reserva de emergência"
              value={plan.reserveGap > 0 ? brl(plan.reserveGap) : "Completa"}
              hint={plan.reserveGap > 0 ? `faltam, de ${brl(plan.reserveTarget)} (${plan.reserveMonths} meses)` : `${plan.reserveMonths} meses de despesas`}
            />
            <Stat
              label="Reserva pronta em"
              value={plan.reserveGap <= 0 ? "·" : plan.reserveEta ? `${plan.reserveEta} ${plan.reserveEta === 1 ? "mês" : "meses"}` : "sem sobra"}
              hint={plan.reserveEta && plan.reserveEta > 0 ? `por volta de ${monthLabel(shiftMonth(today.slice(0, 7), plan.reserveEta))}` : "no ritmo sugerido"}
            />
          </section>

          <section className="rounded-[20px] border border-line bg-surface p-5.5">
            <h2 className="mb-4 text-base font-bold">Como dividir o que sobra</h2>
            {plan.buckets.length === 0 ? (
              <p className="text-sm text-muted">Sem sobra mensal para dividir. Veja as observações abaixo.</p>
            ) : (
              <>
                <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-side" role="img" aria-label="Divisão sugerida">
                  {plan.buckets.map((b) => (
                    <div key={b.key} style={{ width: `${(b.amount / total) * 100}%`, background: COLORS[b.key] }} />
                  ))}
                </div>
                <ol className="flex flex-col gap-3">
                  {plan.buckets.map((b, i) => (
                    <li key={b.key} className="flex gap-3 rounded-xl bg-side px-4 py-3">
                      <span className="mt-1 size-3 shrink-0 rounded-full" style={{ background: COLORS[b.key] }} />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <b className="text-sm">
                            {i + 1}. {b.label}
                          </b>
                          <span className="text-sm font-extrabold">
                            {brl(b.amount)} <span className="text-xs font-semibold text-muted">({Math.round((b.amount / total) * 100)}%)</span>
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted">{b.why}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            )}
            {plan.buckets.some((b) => b.key === "investir") && <p className="mt-4 text-xs text-soft">{plan.investHint}</p>}
          </section>

          {plan.extra && (
            <section className="rounded-[20px] border border-line bg-surface p-5.5">
              <h2 className="mb-1 text-base font-bold">13º e outras receitas do ano</h2>
              <p className="mb-3 text-xs text-muted">
                {brl(plan.extra.amount)} nos próximos 12 meses. Esse dinheiro não entra na conta do mês acima, para o plano não contar com ele todo mês.
              </p>
              <p className="rounded-xl bg-side px-4 py-3 text-sm text-soft">{plan.extra.use}</p>
            </section>
          )}

          {plan.debtOrder.length > 0 && (
            <section className="rounded-[20px] border border-line bg-surface p-5.5">
              <h2 className="mb-1 text-base font-bold">Ordem para quitar as dívidas</h2>
              <p className="mb-3 text-xs text-muted">Pague o mínimo de todas e coloque o extra na de maior juros primeiro.</p>
              <ol className="flex flex-col gap-2 text-sm">
                {plan.debtOrder.map((d, i) => (
                  <li key={d.name} className="flex justify-between gap-3 rounded-xl bg-side px-4 py-2.5">
                    <span>
                      {i + 1}. {d.name}
                    </span>
                    <span className="text-muted">
                      {brl(d.balance)} · {d.rate.toLocaleString("pt-BR")}% a.m.
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {plan.goalNeeds.length > 0 && (
            <section className="rounded-[20px] border border-line bg-surface p-5.5">
              <h2 className="mb-3 text-base font-bold">O que cada meta pede</h2>
              <ul className="flex flex-col gap-2 text-sm">
                {plan.goalNeeds.map((g) => (
                  <li key={g.name} className="flex justify-between gap-3 rounded-xl bg-side px-4 py-2.5">
                    <span>{g.name}</span>
                    <span className="text-muted">
                      {g.months === null ? `faltam ${brl(g.need)} · sem prazo` : g.late ? `faltam ${brl(g.need)} · prazo vencido` : `${brl(g.monthly)}/mês por ${g.months} ${g.months === 1 ? "mês" : "meses"}`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-[20px] border border-line bg-surface p-5.5">
            <h2 className="mb-3 text-base font-bold">Observações</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-soft">
              {plan.insights.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>

          <p className="text-xs text-muted">
            Plano educativo, calculado por regras a partir da sua média de receitas e despesas. Não é recomendação de investimento: a decisão final é sua.
          </p>
        </>
      )}
    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-[20px] border border-line bg-surface p-5">
      <span className="text-xs font-bold text-muted">{label}</span>
      <div className="mt-1 text-2xl font-extrabold">{value}</div>
      <span className="text-xs text-muted">{hint}</span>
    </div>
  );
}
