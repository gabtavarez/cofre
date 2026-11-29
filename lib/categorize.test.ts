import test from "node:test";
import assert from "node:assert/strict";
import { suggestCategory, type CatLite } from "./categorize.ts";

const cats: CatLite[] = [
  { id: "a", name: "Alimentação", kind: "expense" },
  { id: "t", name: "Transporte", kind: "expense" },
  { id: "s", name: "Assinaturas", kind: "expense" },
  { id: "r", name: "Salário", kind: "income" },
];

test("padrão conhecido casa com o nome da categoria", () => {
  assert.equal(suggestCategory("iFood *Restaurante", "expense", [], cats), "a");
  assert.equal(suggestCategory("UBER TRIP", "expense", [], cats), "t");
  assert.equal(suggestCategory("Claude Anthropic AI", "expense", [], cats), "s");
  assert.equal(suggestCategory("Salario", "income", [], cats), "r");
});

test("regra do usuário tem prioridade e ignora acentos", () => {
  assert.equal(suggestCategory("Padaria do Zé", "expense", [{ keyword: "padaria", category_id: "t" }], cats), "t");
});

test("sem correspondência devolve null; tipo errado não casa", () => {
  assert.equal(suggestCategory("Coisa qualquer", "expense", [], cats), null);
  assert.equal(suggestCategory("Salario", "expense", [], cats), null);
});
