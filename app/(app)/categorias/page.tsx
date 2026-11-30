import { ActionForm, DeleteButton, Field, LimitInput, fieldCls } from "@/components/forms";
import { PageHelp } from "@/components/PageHelp";
import { CategorizeButton } from "@/components/CategorizeButton";
import { addCategoryRule, createCategory, deleteCategory, deleteCategoryRule, setCategoryLimit } from "@/lib/actions";
import { createClient } from "@/lib/supabase/server";
import { getBase } from "@/lib/data";

export default async function Categorias() {
  const { categories } = await getBase();
  const supabase = await createClient();
  const { data: rules } = await supabase.from("category_rules").select("id,keyword,category_id").order("created_at");
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const expense = categories.filter((c) => c.kind === "expense");
  const income = categories.filter((c) => c.kind === "income");

  return (
    <>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Categorias e limites</h1>
        <p className="mt-1 text-sm text-muted">
          O limite mensal de cada categoria de despesa aparece na visão geral. Deixe vazio para não limitar.
        </p>
      </header>

      <PageHelp>
        <p>Categorias agrupam os gastos (Mercado, Transporte, Lazer…) para você ver para onde vai o dinheiro.</p>
        <ul>
          <li><b>Limite mensal</b>: um teto opcional por categoria. Você vê a barra na Visão geral e recebe um alerta perto de estourar.</li>
          <li><b>Categorização automática</b>: lançamentos sem categoria são classificados pela descrição. Crie regras suas para o que o app não reconhecer.</li>
        </ul>
      </PageHelp>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-4 text-base font-bold">Nova categoria</h2>
        <ActionForm action={createCategory} submitLabel="Adicionar">
          <Field label="Nome" className="min-w-52 flex-1">
            <input name="name" required placeholder="Ex.: Pets" className={fieldCls} />
          </Field>
          <Field label="Tipo" className="min-w-40">
            <select name="kind" defaultValue="expense" className={fieldCls}>
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
          </Field>
          <Field label="Limite mensal (R$)" className="min-w-44">
            <input name="monthly_limit" inputMode="decimal" placeholder="opcional" className={fieldCls} />
          </Field>
        </ActionForm>
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-1 text-base font-bold">Categorização automática</h2>
        <p className="mb-4 text-xs text-muted">
          Lançamentos sem categoria são categorizados sozinhos pela descrição (ex.: “iFood” → Alimentação, “Uber” → Transporte). Crie regras suas para o que o app não souber; as suas têm prioridade.
        </p>
        <ActionForm action={addCategoryRule} submitLabel="Criar regra">
          <Field label="Quando a descrição tiver…" className="min-w-52 flex-1">
            <input name="keyword" required maxLength={60} placeholder="Ex.: padaria do zé" className={fieldCls} />
          </Field>
          <Field label="Usar a categoria" className="min-w-52">
            <select name="category_id" required defaultValue="" className={fieldCls}>
              <option value="" disabled>
                Escolha…
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.kind === "expense" ? "despesa" : "receita"})
                </option>
              ))}
            </select>
          </Field>
        </ActionForm>
        {(rules ?? []).length > 0 && (
          <ul className="mt-4 flex flex-col gap-2 text-sm">
            {(rules ?? []).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-side px-4 py-2">
                <span>
                  “{r.keyword}” → <b>{catName.get(r.category_id) ?? "?"}</b>
                </span>
                <DeleteButton action={deleteCategoryRule.bind(null, r.id)} label={`Apagar a regra ${r.keyword}`} />
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4">
          <CategorizeButton />
        </div>
      </section>

      <div className="flex flex-wrap gap-4">
        <section className="min-w-80 flex-[3_1_420px] overflow-hidden rounded-[20px] border border-line bg-surface">
          <h2 className="px-5 py-4 text-base font-bold">Despesas</h2>
          {expense.map((c) => (
            <div key={c.id} className="flex items-center gap-3 border-t border-line px-5 py-2.5">
              <b className="flex-1 truncate text-sm">{c.name}</b>
              <LimitInput initial={c.monthly_limit} action={setCategoryLimit.bind(null, c.id)} />
              <DeleteButton action={deleteCategory.bind(null, c.id)} label={`Apagar a categoria ${c.name}`} />
            </div>
          ))}
        </section>

        <section className="min-w-72 flex-[2_1_300px] self-start overflow-hidden rounded-[20px] border border-line bg-surface">
          <h2 className="px-5 py-4 text-base font-bold">Receitas</h2>
          {income.map((c) => (
            <div key={c.id} className="flex items-center gap-3 border-t border-line px-5 py-2.5">
              <b className="flex-1 truncate text-sm">{c.name}</b>
              <DeleteButton action={deleteCategory.bind(null, c.id)} label={`Apagar a categoria ${c.name}`} />
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
