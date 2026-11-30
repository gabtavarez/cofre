/** Conselheiro financeiro por regras (sem IA): transforma perfil + números da conta em um plano mensal. */

export type Stability = "fixa" | "variavel";
export type Risk = "conservador" | "moderado" | "arrojado";
export type Objective = "reserva" | "dividas" | "metas" | "investir";

export type Profile = {
  stability: Stability;
  risk: Risk;
  objective: Objective;
  dependents: boolean;
};

export const DEFAULT_PROFILE: Profile = { stability: "fixa", risk: "moderado", objective: "reserva", dependents: false };

export type AdvisorInput = {
  profile: Profile;
  today: string; // YYYY-MM-DD
  avgIncome: number; // receita média mensal
  avgSurplus: number; // sobra média mensal (receitas − despesas)
  essentials: number; // despesas essenciais do mês (fora do lazer)
  liquid: number; // dinheiro em contas + renda fixa/tesouro (o que serve de reserva)
  debts: { name: string; balance: number; rate: number; payment: number }[]; // rate = % a.m.
  goals: { name: string; target: number; saved: number; date: string | null }[];
  yearlyIncome?: number; // 13º e outras receitas anuais dos próximos 12 meses (fora da média do mês)
  monthsOfData?: number; // quantos meses de histórico entraram na média
};

export type Bucket = { key: "dividas" | "reserva" | "metas" | "investir"; label: string; amount: number; why: string };
export type Plan = {
  capacity: number; // quanto dá para guardar por mês
  savingsRate: number; // % da receita
  reserveMonths: number;
  reserveTarget: number;
  reserveGap: number;
  reserveEta: number | null; // meses até completar com a parcela sugerida
  buckets: Bucket[];
  debtOrder: { name: string; rate: number; balance: number }[];
  goalNeeds: { name: string; need: number; monthly: number; months: number | null; late: boolean }[];
  insights: string[];
  investHint: string;
  extra: { amount: number; use: string } | null; // sugestão para o 13º / receitas anuais
};

const r2 = (n: number) => Math.round(n * 100) / 100;
export const EXPENSIVE_RATE = 1.5; // % a.m. a partir do qual a dívida vale quitar antes de investir

function monthsUntil(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const m = (ty - fy) * 12 + (tm - fm) + (td >= fd ? 0 : -1);
  return Math.max(1, m + 1);
}

export function buildPlan(inp: AdvisorInput): Plan {
  const { profile: p } = inp;
  const capacity = Math.max(0, r2(inp.avgSurplus));
  const income = Math.max(0, inp.avgIncome);
  const savingsRate = income > 0 ? r2((capacity / income) * 100) : 0;

  // Reserva de emergência: 3 meses (renda fixa) ou 6 (variável); +3 com dependentes, teto de 12.
  const reserveMonths = Math.min(12, (p.stability === "variavel" ? 6 : 3) + (p.dependents ? 3 : 0));
  const base = inp.essentials > 0 ? inp.essentials : Math.max(0, income - inp.avgSurplus) * 0.7;
  const reserveTarget = r2(base * reserveMonths);
  const reserveGap = Math.max(0, r2(reserveTarget - inp.liquid));
  const starterGap = Math.max(0, r2(base - inp.liquid)); // 1º mês de despesas

  const expensive = inp.debts.filter((d) => d.balance > 0 && d.rate >= EXPENSIVE_RATE);
  const debtOrder = [...inp.debts.filter((d) => d.balance > 0)]
    .sort((a, b) => b.rate - a.rate)
    .map((d) => ({ name: d.name, rate: d.rate, balance: d.balance }));
  const debtNeed = r2(expensive.reduce((s, d) => s + d.balance, 0));

  // Necessidade mensal de cada meta (prazo) — metas sem prazo não entram aqui.
  const goalNeeds = inp.goals
    .map((g) => {
      const remaining = Math.max(0, g.target - g.saved);
      if (remaining <= 0) return null;
      if (!g.date) return { name: g.name, need: r2(remaining), monthly: 0, months: null, late: false };
      const late = g.date < inp.today;
      const months = late ? 1 : monthsUntil(inp.today, g.date);
      return { name: g.name, need: r2(remaining), monthly: r2(remaining / months), months, late };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const goalsMonthly = r2(goalNeeds.reduce((s, g) => s + g.monthly, 0));
  const goalsOpen = r2(goalNeeds.reduce((s, g) => s + g.need, 0));

  // Pesos por etapa e objetivo.
  type W = { dividas: number; reserva: number; metas: number; investir: number };
  let w: W;
  if (starterGap > 0) w = expensive.length ? { dividas: 40, reserva: 60, metas: 0, investir: 0 } : { dividas: 0, reserva: 100, metas: 0, investir: 0 };
  else if (expensive.length) w = { dividas: 65, reserva: 20, metas: 15, investir: 0 };
  else if (reserveGap > 0) w = { dividas: 0, reserva: 55, metas: 30, investir: 15 };
  else w = { dividas: 0, reserva: 0, metas: 50, investir: 50 };

  const bias = (k: keyof W, pts: number) => {
    if (w[k] === 0) return;
    w[k] += pts;
  };
  if (p.objective === "reserva") bias("reserva", 10);
  if (p.objective === "dividas") bias("dividas", 10);
  if (p.objective === "metas") bias("metas", 10);
  if (p.objective === "investir") bias("investir", 10);
  if (p.risk === "arrojado") bias("investir", 5);
  if (p.risk === "conservador") bias("reserva", 5);

  const caps: W = {
    dividas: debtNeed,
    reserva: reserveGap,
    metas: Math.max(goalsMonthly, 0) + (goalNeeds.some((g) => g.months === null) ? goalsOpen * 0.1 : 0),
    investir: Infinity,
  };

  // Distribui por peso respeitando tetos; o que sobra de um balde vai para os outros, e por fim para investir.
  const amt: W = { dividas: 0, reserva: 0, metas: 0, investir: 0 };
  let pool = capacity;
  const keys: (keyof W)[] = ["dividas", "reserva", "metas", "investir"];
  for (let round = 0; round < 4 && pool > 0.01; round++) {
    const open = keys.filter((k) => w[k] > 0 && amt[k] < caps[k] - 0.01);
    if (!open.length) break;
    const tw = open.reduce((s, k) => s + w[k], 0);
    const start = pool;
    for (const k of open) {
      const give = Math.min((start * w[k]) / tw, caps[k] - amt[k]);
      amt[k] += give;
      pool -= give;
    }
  }
  if (pool > 0.01) amt.investir += pool;

  const reserveEta = reserveGap > 0 && amt.reserva > 0 ? Math.ceil(reserveGap / amt.reserva) : reserveGap > 0 ? null : 0;

  const why: Record<keyof W, string> = {
    dividas: expensive.length
      ? `Juros de ${Math.max(...expensive.map((d) => d.rate)).toLocaleString("pt-BR")}% a.m. custam mais do que qualquer investimento rende. Ataque primeiro: ${debtOrder[0]?.name}.`
      : "Sem dívida cara no momento.",
    reserva: reserveGap > 0 ? `Meta: ${reserveMonths} meses de despesas essenciais (${r2(reserveTarget).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}).` : "Reserva completa.",
    metas: goalNeeds.length ? "Valor mensal para cumprir os prazos das suas metas." : "Crie metas para dar destino ao dinheiro.",
    investir: "Dinheiro de longo prazo, depois do básico resolvido.",
  };
  const labels: Record<keyof W, string> = { dividas: "Quitar dívidas caras", reserva: "Reserva de emergência", metas: "Suas metas", investir: "Investir" };
  const buckets: Bucket[] = keys
    .map((k) => ({ key: k, label: labels[k], amount: r2(amt[k]), why: why[k] }))
    .filter((b) => b.amount > 0);

  // Observações sobre o hábito.
  const insights: string[] = [];
  if (income <= 0) insights.push("Cadastre receitas e despesas para o plano ter base. Os números abaixo são só um ponto de partida.");
  else if (capacity <= 0) insights.push("Hoje você gasta tudo o que ganha. Antes de guardar, ache de onde cortar: comece pelas 3 maiores categorias de despesa.");
  else if (savingsRate < 10) insights.push(`Você guarda ${savingsRate.toLocaleString("pt-BR")}% da renda. A referência é 20%; suba aos poucos, 2 pontos por mês.`);
  else if (savingsRate >= 20) insights.push(`Você guarda ${savingsRate.toLocaleString("pt-BR")}% da renda, acima dos 20% de referência. Bom ritmo.`);
  else insights.push(`Você guarda ${savingsRate.toLocaleString("pt-BR")}% da renda. Falta pouco para os 20% de referência.`);
  if (income > 0 && inp.essentials / income > 0.6) insights.push(`Despesas fora do lazer consomem ${Math.round((inp.essentials / income) * 100)}% da renda (o ideal é até ~60%). Revise contratos e assinaturas.`);
  if (inp.monthsOfData !== undefined && inp.monthsOfData > 0 && inp.monthsOfData < 3)
    insights.push(`A média usa só ${inp.monthsOfData} ${inp.monthsOfData === 1 ? "mês" : "meses"} de histórico. Fica mais precisa conforme você lança os gastos do dia a dia.`);
  if (p.stability === "variavel") insights.push("Renda variável: guarde mais nos meses bons e mantenha reserva maior (6 meses).");
  const late = goalNeeds.filter((g) => g.late);
  if (late.length) insights.push(`Meta(s) com prazo vencido: ${late.map((g) => g.name).join(", ")}. Ajuste a data para o plano refletir a realidade.`);
  if (goalsMonthly > capacity && goalNeeds.some((g) => g.months !== null))
    insights.push(`Para cumprir todos os prazos você precisaria guardar ${goalsMonthly.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} por mês nas metas, mais do que a sua sobra. Alongue prazos ou reduza valores.`);

  const investHint =
    p.risk === "conservador"
      ? "Perfil conservador: priorize liquidez e segurança (Tesouro Selic, CDB de liquidez diária). Renda variável só depois da reserva completa."
      : p.risk === "arrojado"
        ? "Perfil arrojado: após a reserva, parte do aporte pode ir para renda variável diversificada (fundos de índice, FIIs) com horizonte de 5+ anos, mantendo o resto em renda fixa."
        : "Perfil moderado: base em renda fixa (Tesouro, CDB) e uma fatia menor em renda variável diversificada para prazos acima de 5 anos.";

  // 13º e afins: não entram na conta do mês; sugerimos um destino único, pela mesma ordem de prioridade
  const yearlyIncome = Math.max(0, r2(inp.yearlyIncome ?? 0));
  let extra: Plan["extra"] = null;
  if (yearlyIncome > 0) {
    const fmt = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const use = debtNeed > 0
      ? `Use para quitar ${debtOrder[0]?.name ?? "a dívida mais cara"}: livrar-se de juros altos é o melhor “rendimento”.`
      : reserveGap > 0
        ? yearlyIncome >= reserveGap
          ? `${fmt(reserveGap)} completam a reserva de emergência de uma vez; o resto (${fmt(r2(yearlyIncome - reserveGap))}) pode ir para metas ou investimentos.`
          : `Coloque tudo na reserva de emergência: dos ${fmt(reserveGap)} que faltam, ficariam só ${fmt(r2(reserveGap - yearlyIncome))}.`
        : goalNeeds.length
          ? `Reforce as metas (${goalNeeds.slice(0, 2).map((g) => g.name).join(", ")}) e invista o que sobrar.`
          : "Reserva em dia e sem dívidas caras: invista, e separe uma parte para algo que você queira.";
    extra = { amount: yearlyIncome, use };
  }

  return { capacity, savingsRate, reserveMonths, reserveTarget, reserveGap, reserveEta, buckets, debtOrder, goalNeeds, insights, investHint, extra };
}
