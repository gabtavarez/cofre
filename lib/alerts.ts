/** Alertas calculados a partir dos lançamentos: atrasos, vencimentos próximos, limite de categoria e saldo projetado negativo. */

export type AlertTx = { kind: "expense" | "income"; amount: number; date: string; paid: boolean; description: string; category_id: string | null };
export type AlertCat = { id: string; name: string; kind: "expense" | "income"; monthly_limit: number | null };
export type Alert = { id: string; level: "danger" | "warn"; text: string; href: string };

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
function addDaysISO(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);

export function computeAlerts(input: {
  today: string;
  balanceToday: number; // saldo das contas hoje (só pagos até hoje)
  window: AlertTx[]; // lançamentos do início do mês até ~30 dias à frente
  categories: AlertCat[];
}): Alert[] {
  const { today, balanceToday, window, categories } = input;
  const out: Alert[] = [];

  // 1) atrasados
  const overdue = window.filter((t) => t.kind === "expense" && !t.paid && t.date < today);
  if (overdue.length) {
    const sum = overdue.reduce((s, t) => s + t.amount, 0);
    out.push({ id: "overdue", level: "danger", text: `${overdue.length} ${overdue.length === 1 ? "conta atrasada" : "contas atrasadas"} (${brl(sum)}). Confirme o pagamento ou ajuste a data.`, href: "/lancamentos" });
  }

  // 2) vencem em até 3 dias
  const soon = window
    .filter((t) => t.kind === "expense" && !t.paid && t.date >= today && t.date <= addDaysISO(today, 3))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  for (const t of soon.slice(0, 5)) {
    const d = dayDiff(today, t.date);
    out.push({ id: `due-${t.date}-${t.description}`, level: "warn", text: `${t.description} vence ${d === 0 ? "hoje" : d === 1 ? "amanhã" : `em ${d} dias (${dm(t.date)})`}: ${brl(t.amount)}.`, href: "/lancamentos" });
  }
  if (soon.length > 5) out.push({ id: "due-more", level: "warn", text: `Mais ${soon.length - 5} contas vencem nos próximos 3 dias.`, href: "/lancamentos" });

  // 3) limites de categoria (mês atual, pagas e a pagar)
  const month = today.slice(0, 7);
  const spent = new Map<string, number>();
  for (const t of window) if (t.kind === "expense" && t.category_id && t.date.startsWith(month)) spent.set(t.category_id, (spent.get(t.category_id) ?? 0) + t.amount);
  for (const c of categories) {
    if (c.kind !== "expense" || !c.monthly_limit || c.monthly_limit <= 0) continue;
    const v = spent.get(c.id) ?? 0;
    const pct = v / c.monthly_limit;
    if (pct >= 1) out.push({ id: `lim-${c.id}`, level: "danger", text: `Limite de ${c.name} estourado: ${brl(v)} de ${brl(c.monthly_limit)}.`, href: "/categorias" });
    else if (pct >= 0.8) out.push({ id: `lim-${c.id}`, level: "warn", text: `${c.name} já usou ${Math.round(pct * 100)}% do limite (${brl(v)} de ${brl(c.monthly_limit)}).`, href: "/categorias" });
  }

  // 4) saldo projetado negativo nos próximos 30 dias
  const horizon = addDaysISO(today, 30);
  const events = window
    .filter((t) => (t.date > today && t.date <= horizon) || (!t.paid && t.date <= today))
    .map((t) => ({ date: t.date < today ? today : t.date, v: t.kind === "income" ? t.amount : -t.amount }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.v - a.v)); // no mesmo dia, entradas antes das saídas
  let run = balanceToday;
  if (run < 0) out.push({ id: "neg-now", level: "danger", text: `Seu saldo hoje está negativo: ${brl(run)}.`, href: "/contas" });
  else {
    for (const e of events) {
      run += e.v;
      if (run < 0) {
        out.push({ id: "neg-proj", level: "danger", text: `O saldo projetado fica negativo em ${dm(e.date)}: ${brl(run)}. Adie uma despesa ou antecipe uma receita.`, href: "/lancamentos" });
        break;
      }
    }
  }

  const rank = { danger: 0, warn: 1 } as const;
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}
