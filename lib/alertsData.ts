import { cache } from "react";
import { computeAlerts, type Alert } from "@/lib/alerts";
import { getBalanceRows, getBase, getTransactionsBetween } from "@/lib/data";
import { addDays, monthBounds, todayISO } from "@/lib/dates";

/** Alertas do usuário logado (reaproveita as consultas já cacheadas da requisição). */
export const getAlerts = cache(async function getAlerts(): Promise<Alert[]> {
  const today = todayISO();
  const start = monthBounds(today.slice(0, 7)).start;
  const [{ accounts, categories }, rows, txs] = await Promise.all([getBase(), getBalanceRows(today), getTransactionsBetween(start, addDays(today, 30))]);
  const initial = accounts.reduce((s, a) => s + a.initial_balance, 0);
  const balanceToday = rows.reduce((s, r) => (r.paid ? s + (r.kind === "income" ? r.amount : -r.amount) : s), initial);
  return computeAlerts({
    today,
    balanceToday,
    categories,
    window: txs.map((t) => ({ kind: t.kind, amount: t.amount, date: t.date, paid: t.paid, description: t.description, category_id: t.category_id })),
  });
});
