import test from "node:test";
import assert from "node:assert/strict";
import { buildPlan, DEFAULT_PROFILE, type AdvisorInput } from "./advisor.ts";

const base: AdvisorInput = {
  profile: DEFAULT_PROFILE,
  today: "2026-11-29",
  avgIncome: 5000,
  avgSurplus: 1000,
  essentials: 2000,
  liquid: 0,
  debts: [],
  goals: [],
};
const sum = (p: ReturnType<typeof buildPlan>) => p.buckets.reduce((s, b) => s + b.amount, 0);

test("sem reserva e sem dívida: tudo vai para a reserva", () => {
  const p = buildPlan(base);
  assert.equal(p.reserveTarget, 6000);
  assert.equal(p.buckets.length, 1);
  assert.equal(p.buckets[0].key, "reserva");
  assert.equal(p.buckets[0].amount, 1000);
  assert.equal(p.reserveEta, 6);
});

test("dívida cara recebe parte e a soma bate com a capacidade", () => {
  const p = buildPlan({ ...base, liquid: 3000, debts: [{ name: "Cartão", balance: 2000, rate: 12, payment: 300 }] });
  assert.ok(p.buckets.some((b) => b.key === "dividas"));
  assert.ok(Math.abs(sum(p) - 1000) < 0.05);
  assert.equal(p.debtOrder[0].name, "Cartão");
});

test("reserva completa e metas com prazo: sobra vai para investir", () => {
  const p = buildPlan({ ...base, liquid: 10000, goals: [{ name: "Viagem", target: 3000, saved: 0, date: "2027-02-28" }] });
  const metas = p.buckets.find((b) => b.key === "metas");
  assert.ok(metas && metas.amount > 0);
  assert.ok(p.buckets.some((b) => b.key === "investir"));
  assert.ok(Math.abs(sum(p) - 1000) < 0.05);
});

test("sem sobra: nada a distribuir e aviso", () => {
  const p = buildPlan({ ...base, avgSurplus: -200 });
  assert.equal(p.capacity, 0);
  assert.equal(p.buckets.length, 0);
  assert.ok(p.insights[0].includes("gasta tudo"));
});

test("renda variável e dependentes ampliam a reserva", () => {
  const p = buildPlan({ ...base, profile: { ...DEFAULT_PROFILE, stability: "variavel", dependents: true } });
  assert.equal(p.reserveMonths, 9);
});

test("13º fica fora da conta do mês e ganha um destino", () => {
  const p = buildPlan({ ...base, liquid: 5000, yearlyIncome: 3500 });
  assert.equal(p.capacity, 1000);
  assert.ok(p.extra && p.extra.amount === 3500);
  assert.ok(p.extra!.use.includes("completam a reserva"));
  const semDivida = buildPlan({ ...base, liquid: 99999, yearlyIncome: 1000 });
  assert.ok(semDivida.extra!.use.includes("invista"));
});
