import { AdjustBalanceButton } from "@/components/AdjustBalanceButton";
import { PageHelp } from "@/components/PageHelp";
import { MonthNav } from "@/components/MonthNav";
import { NewTransactionButton } from "@/components/NewTransactionButton";
import { TxRow, type TxRowData } from "@/components/TxRow";
import { getBase, getBalanceRows, getCategoryHints, getTransactionsBetween } from "@/lib/data";
import { dayHeading, dm, monthBounds, resolveMonth, todayISO } from "@/lib/dates";
import { brl, normalizeDesc } from "@/lib/format";
import { round2, signed, summarize } from "@/lib/finance";

export default async function Lancamentos({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; q?: string; cat?: string; acc?: string; st?: string; k?: string; all?: string; n?: string }>;
}) {
  const { m, q = "", cat = "", acc = "", st = "", k = "", all = "", n = "" } = await searchParams;
  const today = todayISO();
  const month = resolveMonth(m);
  const { start, end } = monthBounds(month);

  const [{ accounts, categories }, txs, rows, hints] = await Promise.all([
    getBase(),
    getTransactionsBetween(start, end),
    getBalanceRows(end > today ? end : today),
    getCategoryHints(),
  ]);

  const searchAll = all === "1";
  const filtered = searchAll || !!(q || cat || acc || st || k);
  const source = searchAll ? await getTransactionsBetween("2000-01-01", "2100-12-31") : txs;
  const needle = normalizeDesc(q);
  const listTxs = source.filter((t) => {
    if (needle && !normalizeDesc(t.description).includes(needle)) return false;
    if (cat && (cat === "none" ? t.category_id !== null : t.category_id !== cat)) return false;
    if (acc && t.account_id !== acc) return false;
    if (k && t.kind !== k) return false;
    if (st === "paid" && !t.paid) return false;
    if (st === "late" && !(!t.paid && t.date < today)) return false;
    if (st === "sched" && !(!t.paid && t.date >= today)) return false;
    return true;
  });
  const listSum = summarize(listTxs);
  // busca em todos os meses: mostra os mais recentes em blocos de 200 para a página não ficar pesada
  const limit = Math.min(5000, Math.max(200, Number(n) || 200));
  const hiddenCount = searchAll ? Math.max(0, listTxs.length - limit) : 0;
  const shownTxs = hiddenCount > 0 ? listTxs.slice(-limit) : listTxs;
  const moreHref = (() => {
    const sp = new URLSearchParams({ m: month, all: "1", n: String(limit + 200) });
    if (q) sp.set("q", q);
    if (cat) sp.set("cat", cat);
    if (acc) sp.set("acc", acc);
    if (st) sp.set("st", st);
    if (k) sp.set("k", k);
    return `/lancamentos?${sp}`;
  })();

  const initial = accounts.reduce((s, a) => s + a.initial_balance, 0);
  const opening = round2(rows.filter((r) => r.date < start).reduce((s, r) => s + signed(r), initial));
  const sum = summarize(txs);
  const closing = round2(opening + sum.income - sum.expense);

  const late = txs.filter((t) => !t.paid && t.date < today).length;
  const scheduled = txs.filter((t) => !t.paid && t.date >= today).length;
  const done = txs.filter((t) => t.paid).length;

  // agrupa por dia com saldo corrente (previsto)
  const groups: { date: string; balance: number; items: TxRowData[] }[] = [];
  let running = opening;
  for (const t of shownTxs) {
    running = round2(running + signed(t));
    let g = groups[groups.length - 1];
    if (!g || g.date !== t.date) {
      g = { date: t.date, balance: running, items: [] };
      groups.push(g);
    }
    g.balance = running;
    g.items.push({
      id: t.id,
      date: dm(t.date),
      description: t.description,
      category: t.category?.name ?? null,
      account: t.account?.name ?? null,
      kind: t.kind,
      amount: t.amount,
      paid: t.paid,
      late: !t.paid && t.date < today,
      tag:
        t.repeat === "installment"
          ? `Parcela ${t.installment_no}/${t.installments_total}`
          : t.repeat === "fixed"
            ? "Fixa"
            : t.repeat === "yearly"
              ? "Anual"
              : null,
      inSeries: !!t.series_id,
      edit: {
        id: t.id,
        kind: t.kind,
        description: t.description,
        amount: t.amount,
        date: t.date,
        accountId: t.account_id,
        categoryId: t.category_id,
        paid: t.paid,
        repeat: t.repeat,
        inSeries: !!t.series_id,
        tag:
          t.repeat === "installment"
            ? `Parcela ${t.installment_no}/${t.installments_total}`
            : t.repeat === "fixed"
              ? "Fixa"
              : t.repeat === "yearly"
                ? "Anual"
                : null,
      },
    });
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">Tudo o que entrou e saiu, dia a dia</span>
          <h1 className="text-3xl font-extrabold tracking-tight">Lançamentos</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <MonthNav month={month} basePath="/lancamentos" />
          <AdjustBalanceButton
            variant="primary"
            accounts={accounts.map((a) => ({
              id: a.id,
              name: a.name,
              initial: a.initial_balance,
              paid: rows.filter((r) => r.paid && r.account_id === a.id).map((r): [string, number] => [r.date, signed(r)]),
            }))}
            categories={categories}
            today={today}
          />
          <NewTransactionButton accounts={accounts} categories={categories} today={today} hints={hints} />
        </div>
      </header>

      <PageHelp>
        <p>Aqui fica tudo o que entra (receitas) e sai (despesas) do seu dinheiro, dia a dia.</p>
        <ul>
          <li>O <b>ícone à esquerda</b> mostra a situação: ✓ pago ou recebido, relógio = agendado, alerta = atrasado. Toque nele para confirmar.</li>
          <li>Toque no <b>nome</b> para editar. A lixeira apaga; em contas fixas ou parceladas você escolhe se apaga só aquela ou as próximas também.</li>
          <li><b>Fixa</b> se repete todo mês, <b>Parcela</b> divide uma compra, <b>Anual</b> volta uma vez por ano.</li>
          <li><b>Saldo do dia</b> é quanto você terá naquele dia, contando o que ainda está agendado.</li>
          <li>Se o saldo do app não bater com o do banco, use <b>Ajustar saldo</b>.</li>
        </ul>
      </PageHelp>

      <form method="get" action="/lancamentos" className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4">
        <input type="hidden" name="m" value={month} />
        <div className="flex gap-2">
          <label className="flex min-w-0 flex-1">
            <span className="sr-only">Buscar pela descrição</span>
            <input name="q" defaultValue={q} placeholder="Buscar lançamento…" className="min-h-11 w-full rounded-xl border border-edge bg-side px-3.5 text-sm font-semibold text-text outline-none focus:border-accent" />
          </label>
          <button type="submit" className="min-h-11 shrink-0 cursor-pointer rounded-xl bg-accent px-5 text-sm font-extrabold text-ink hover:brightness-110">
            Buscar
          </button>
          {filtered && (
            <a href={`/lancamentos?m=${month}`} className="flex min-h-11 shrink-0 items-center rounded-xl px-3 text-sm font-bold text-muted hover:text-text">
              Limpar
            </a>
          )}
        </div>
        <details className="group" open={!!(cat || acc || st || k || searchAll)}>
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-[13px] font-bold text-soft hover:text-text">
            <span className="transition-transform group-open:rotate-90">›</span> Mais filtros e exportar
          </summary>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="flex min-w-36 flex-1 flex-col gap-1.5">
              <span className="text-xs font-bold text-muted">Categoria</span>
              <select name="cat" defaultValue={cat} className="min-h-11 w-full rounded-xl border border-edge bg-side px-3 text-sm font-semibold text-text outline-none focus:border-accent">
                <option value="">Todas</option>
                <option value="none">Sem categoria</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="flex min-w-32 flex-1 flex-col gap-1.5">
              <span className="text-xs font-bold text-muted">Conta</span>
              <select name="acc" defaultValue={acc} className="min-h-11 w-full rounded-xl border border-edge bg-side px-3 text-sm font-semibold text-text outline-none focus:border-accent">
                <option value="">Todas</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </label>
            <label className="flex min-w-32 flex-1 flex-col gap-1.5">
              <span className="text-xs font-bold text-muted">Tipo</span>
              <select name="k" defaultValue={k} className="min-h-11 w-full rounded-xl border border-edge bg-side px-3 text-sm font-semibold text-text outline-none focus:border-accent">
                <option value="">Todos</option>
                <option value="expense">Despesas</option>
                <option value="income">Receitas</option>
              </select>
            </label>
            <label className="flex min-w-32 flex-1 flex-col gap-1.5">
              <span className="text-xs font-bold text-muted">Situação</span>
              <select name="st" defaultValue={st} className="min-h-11 w-full rounded-xl border border-edge bg-side px-3 text-sm font-semibold text-text outline-none focus:border-accent">
                <option value="">Todas</option>
                <option value="paid">Pagos / recebidos</option>
                <option value="sched">Agendados</option>
                <option value="late">Atrasados</option>
              </select>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[13px] font-semibold text-soft">
              <input type="checkbox" name="all" value="1" defaultChecked={searchAll} className="size-5 accent-[#c8f169]" />
              Buscar em todos os meses
            </label>
            <button type="submit" className="min-h-11 cursor-pointer rounded-xl border border-edge px-5 text-sm font-extrabold text-text hover:border-accent">
              Aplicar filtros
            </button>
          </div>
          <div className="mt-3 flex w-full flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
            <span>Baixar planilha (abre no Excel):</span>
            <a className="font-bold text-accent-soft hover:underline" href={`/api/export?m=${month}`} download>Este mês</a>
            <a className="font-bold text-accent-soft hover:underline" href="/api/export" download>Tudo</a>
            <span className="hidden text-line sm:inline">|</span>
            <a className="font-bold text-accent-soft hover:underline" href="/importar">Importar extrato do banco</a>
          </div>
        </details>
      </form>

      {filtered && (
        <p className="rounded-xl bg-raised px-4 py-3 text-sm text-soft">
          {listTxs.length} {listTxs.length === 1 ? "lançamento" : "lançamentos"}
          {searchAll ? " em todos os meses" : ` em ${month.split("-").reverse().join("/")}`} · receitas{" "}
          <b className="text-income-text">{brl(listSum.income)}</b> · despesas{" "}
          <b className="text-expense-text">{brl(listSum.expense)}</b>
        </p>
      )}

      <section className={`flex flex-wrap rounded-[20px] border border-line bg-surface py-2 ${filtered ? "hidden" : ""}`}>
        {[
          { l: "Saldo anterior", v: brl(opening), c: "" },
          { l: "Receitas", v: brl(sum.income), c: "text-income-text" },
          { l: "Despesas", v: brl(sum.expense), c: "text-expense-text" },
          { l: "Saldo final projetado", v: brl(closing), c: "" },
        ].map((s) => (
          <div key={s.l} className="flex min-w-44 flex-1 flex-col gap-1 px-6 py-3.5">
            <span className="text-xs font-semibold text-muted">{s.l}</span>
            <b className={`text-xl ${s.c}`}>{s.v}</b>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-[20px] border border-line bg-surface">
        <div className="flex flex-wrap gap-2 px-5 py-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-expense-bg px-3.5 py-2 text-[13px] font-bold text-expense-text">
            <span className="size-2 rounded-full bg-expense" />
            Atrasados · {late}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-warn-bg px-3.5 py-2 text-[13px] font-bold text-warn-text">
            <span className="size-2 rounded-full bg-warn" />
            Agendados · {scheduled}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-income-bg px-3.5 py-2 text-[13px] font-bold text-income-text">
            <span className="size-2 rounded-full bg-income" />
            Confirmados · {done}
          </span>
        </div>

        {groups.length === 0 && (
          <p className="border-t border-line px-5 py-12 text-center text-sm text-muted">
            {filtered ? "Nenhum lançamento encontrado com esses filtros." : "Nenhum lançamento neste mês. Use “Novo lançamento” para começar."}
          </p>
        )}

        {hiddenCount > 0 && (
          <a href={moreHref} className="flex min-h-12 items-center justify-center border-t border-line text-sm font-bold text-accent-soft hover:underline">
            Mostrar {Math.min(200, hiddenCount)} lançamentos mais antigos ({hiddenCount} ocultos)
          </a>
        )}
        <div>
          <div>
            {groups.map((g) => (
              <div key={g.date} className="cv-auto">
                <div className="flex items-center justify-between gap-3 border-t border-line bg-side px-4 py-2.5 text-xs font-bold sm:px-5">
                  <span className={g.date === today ? "text-accent-soft" : g.date < today ? "text-muted" : "text-soft"}>
                    {searchAll ? g.date.split("-").reverse().join("/") + " · " : ""}{dayHeading(g.date)}
                    {g.date === today ? " · hoje" : ""}
                  </span>
                  {!filtered && (
                    <span className="font-semibold text-muted">
                      <span className="hidden sm:inline">Saldo do dia</span>
                      <span className="sm:hidden">Saldo</span> <b className="ml-1 text-text tabular-nums">{brl(g.balance)}</b>
                    </span>
                  )}
                </div>
                {g.items.map((it) => (
                  <TxRow key={it.id} t={it} accounts={accounts} categories={categories} today={today} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
