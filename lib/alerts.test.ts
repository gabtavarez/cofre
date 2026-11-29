import test from "node:test";
import assert from "node:assert/strict";
import { computeAlerts, type AlertTx } from "./alerts.ts";

const tx = (o: Partial<AlertTx>): AlertTx => ({ kind: "expense", amount: 100, date: "2026-11-30", paid: false, description: "Conta", category_id: null, ...o });

test("conta atrasada e vencimento próximo", () => {
  const a = computeAlerts({ today: "2026-11-29", balanceToday: 5000, categories: [], window: [tx({ date: "2026-11-20", description: "Luz" }), tx({ date: "2026-12-01", description: "Net" })] });
  assert.ok(a.some((x) => x.id === "overdue"));
  assert.ok(a.some((x) => x.text.includes("Net vence em 2 dias")));
});

test("limite estourado e perto do limite", () => {
  const cats = [{ id: "c1", name: "Lazer", kind: "expense" as const, monthly_limit: 200 }, { id: "c2", name: "Mercado", kind: "expense" as const, monthly_limit: 500 }];
  const a = computeAlerts({
    today: "2026-11-29",
    balanceToday: 5000,
    categories: cats,
    window: [tx({ date: "2026-11-10", paid: true, amount: 250, category_id: "c1" }), tx({ date: "2026-11-12", paid: true, amount: 420, category_id: "c2" })],
  });
  assert.equal(a.find((x) => x.id === "lim-c1")?.level, "danger");
  assert.equal(a.find((x) => x.id === "lim-c2")?.level, "warn");
});

test("saldo projetado negativo respeita a ordem das datas e entradas no mesmo dia", () => {
  const a = computeAlerts({ today: "2026-11-29", balanceToday: 100, categories: [], window: [tx({ date: "2026-12-05", amount: 300 }), tx({ date: "2026-12-05", kind: "income", amount: 500 })] });
  assert.ok(!a.some((x) => x.id === "neg-proj"));
  const b = computeAlerts({ today: "2026-11-29", balanceToday: 100, categories: [], window: [tx({ date: "2026-12-05", amount: 300 }), tx({ date: "2026-12-10", kind: "income", amount: 500 })] });
  assert.ok(b.some((x) => x.id === "neg-proj" && x.text.includes("05/12")));
});

test("sem problemas, sem alertas", () => {
  assert.equal(computeAlerts({ today: "2026-11-29", balanceToday: 5000, categories: [], window: [tx({ date: "2026-12-20" })] }).length, 0);
});
