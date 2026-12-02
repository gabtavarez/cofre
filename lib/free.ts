import { getBalanceRows, getBase, getTransactionsBetween } from "@/lib/data";
import { daysInMonth, monthBounds, parseISO, todayISO } from "@/lib/dates";
import { round2, signed } from "@/lib/finance";
import { createClient } from "@/lib/supabase/server";

export const DEFAULT_FREE =
  /lazer|restaurante|bar\b|jogo|game|roupa|compra|entreten|pessoal|streaming|viagem|hobby|cinema|presente|delivery|ifood|besteira|rol[eê]/i;

export type FreeBudget = {
  income: number; // receitas do mês, sem 13º/anuais e sem ajustes de saldo
  extraIncome: number; // 13º e outras receitas anuais do mês (fora da verba)
  opening: number; // saldo que já havia antes do mês (só informativo, não entra na verba)
  committed: number;
  essentials: number; // compromissos de um mês normal: sem "Ajuste de saldo" e sem contas anuais
  save: number;
  buffer: number;
  configured: boolean;
  savingsPct: number;
  bufferPct: number;
  selected: string[];
  expenseCategories: { id: string; name: string }[];
  spentByCategory: { name: string; v: number }[];
  reserved: number; // poupança + colchão
  budget: number;
  spentFree: number;
  left: number;
  daysLeft: number;
  freeCategories: { id: string; name: string }[];
};

/**
 * Verba "sem remorso" do mês: renda do mês − compromissos − poupança − colchão, menos o já gasto em categorias pessoais.
 * O dinheiro guardado de meses anteriores e o 13º não entram: o teto é do mês, não do patrimônio.
 */
export async function getFreeBudget(month: string): Promise<FreeBudget> {
  const { start, end } = monthBounds(month);
  const today = todayISO();
  const supabase = await createClient();
  const [{ accounts, categories }, txs, rows, { data: settings }] = await Promise.all([
    getBase(),
    getTransactionsBetween(start, end),
    getBalanceRows(end),
    supabase.from("free_spend_settings").select("savings_pct,buffer_pct,category_ids").maybeSingle(),
  ]);

  const expenseCats = categories.filter((c) => c.kind === "expense");
  const selected = settings
    ? ((settings.category_ids ?? []) as string[]).filter((id) => expenseCats.some((c) => c.id === id))
    : expenseCats.filter((c) => DEFAULT_FREE.test(c.name)).map((c) => c.id);
  const free = new Set(selected);
  const savingsPct = Number(settings?.savings_pct ?? 20);
  const bufferPct = Number(settings?.buffer_pct ?? 10);

  const initial = accounts.reduce((a, c) => a + c.initial_balance, 0);
  const opening = Math.max(0, round2(rows.filter((r) => r.date < start).reduce((a, r) => a + signed(r), initial)));
  const isAdj = (t: { description: string }) => t.description === "Ajuste de saldo";
  const incomes = txs.filter((t) => t.kind === "income" && !isAdj(t));
  const income = round2(incomes.filter((t) => t.repeat !== "yearly").reduce((s, t) => s + t.amount, 0));
  const extraIncome = round2(incomes.filter((t) => t.repeat === "yearly").reduce((s, t) => s + t.amount, 0));
  // ajuste de saldo corrige o passado (dinheiro que já não estava lá), não é conta deste mês
  const expenses = txs.filter((t) => t.kind === "expense" && !isAdj(t));
  const committed = expenses.filter((t) => !t.category_id || !free.has(t.category_id)).reduce((s, t) => s + t.amount, 0);
  const essentials = expenses
    .filter((t) => (!t.category_id || !free.has(t.category_id)) && t.description !== "Ajuste de saldo" && t.repeat !== "yearly")
    .reduce((s, t) => s + t.amount, 0);
  const spentFree = expenses.filter((t) => t.category_id && free.has(t.category_id)).reduce((s, t) => s + t.amount, 0);
  // Poupança e colchão = % da renda do mês (sem 13º).
  const save = round2((income * savingsPct) / 100);
  const buffer = round2((income * bufferPct) / 100);
  const reserved = round2(save + buffer);
  const budget = Math.max(0, round2(income - committed - reserved));

  const cur = today.slice(0, 7);
  const { y, m } = parseISO(start);
  const dim = daysInMonth(y, m);
  const daysLeft = month < cur ? 0 : month > cur ? dim : dim - parseISO(today).d + 1;

  return {
    income,
    extraIncome,
    opening,
    committed: round2(committed),
    essentials: round2(essentials),
    save,
    buffer,
    configured: !!settings,
    savingsPct,
    bufferPct,
    selected,
    expenseCategories: expenseCats.map((c) => ({ id: c.id, name: c.name })),
    spentByCategory: expenseCats
      .filter((c) => free.has(c.id))
      .map((c) => ({ name: c.name, v: expenses.filter((t) => t.category_id === c.id).reduce((a, t) => a + t.amount, 0) }))
      .filter((c) => c.v > 0)
      .sort((a, b) => b.v - a.v),
    reserved,
    budget,
    spentFree: round2(spentFree),
    left: round2(budget - spentFree),
    daysLeft,
    freeCategories: expenseCats.filter((c) => free.has(c.id)).map((c) => ({ id: c.id, name: c.name })),
  };
}
