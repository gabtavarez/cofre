import { FreeSettings } from "@/components/FreeSettings";
import { PageHelp } from "@/components/PageHelp";
import { SuggestSavings } from "@/components/SuggestSavings";
import { MonthNav } from "@/components/MonthNav";
import { daysInMonth, monthBounds, parseISO, resolveMonth, todayISO } from "@/lib/dates";
import { round2 } from "@/lib/finance";
import { brl } from "@/lib/format";
import { getFreeBudget } from "@/lib/free";

export default async function SemRemorso({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  const today = todayISO();
  const month = resolveMonth(m);
  const { start, days } = monthBounds(month);

  const fb = await getFreeBudget(month);
  const { income, extraIncome, opening, committed, save, buffer: buf, budget, spentFree, left, configured, savingsPct, bufferPct, selected } = fb;
  const expenseCats = fb.expenseCategories;
  const topFree = fb.spentByCategory;
  const over = left < 0;

  const cur = today.slice(0, 7);
  const dim = daysInMonth(parseISO(start).y, parseISO(start).m);
  const daysLeft = month < cur ? 0 : month > cur ? days : dim - parseISO(today).d + 1;
  const perDay = daysLeft > 0 && !over ? round2(left / daysLeft) : 0;
  const dayOfMonth = month < cur ? dim : month > cur ? 0 : parseISO(today).d;
  const expectedByNow = round2((budget * dayOfMonth) / dim);
  const pctUsed = budget > 0 ? Math.min(100, (spentFree / budget) * 100) : spentFree > 0 ? 100 : 0;
  const paceHigh = month === cur && spentFree > expectedByNow && !over;

  // poupança alta demais: sugere um % que deixa ~30% do que sobra (depois de contas e colchão) como verba
  const room = income - committed - buf;
  const maxPct = income > 0 ? Math.floor((room / income) * 100) : 0;
  const suggestedPct = Math.floor((maxPct * 0.7) / 5) * 5;
  const suggestion =
    budget === 0 && income > 0 && !over && maxPct > 0 && suggestedPct < savingsPct
      ? { pct: suggestedPct, budget: round2(room - (income * suggestedPct) / 100) }
      : null;

  const state = over ? "over" : budget === 0 || paceHigh || (budget > 0 && left / budget < 0.2) ? "warn" : "ok";
  const headline =
    income === 0
      ? "Cadastre suas receitas do mês para eu calcular."
      : budget === 0 && !over
        ? suggestion
          ? `Guardar ${savingsPct}% + colchão de ${bufferPct}% passa do que sobra depois das contas. Com ${suggestion.pct}% de poupança, você ainda guarda bem e tem uma verba no mês.`
          : maxPct <= 0
            ? "As contas do mês já consomem quase toda a renda: não sobra verba livre."
            : "Neste mês não sobra verba depois dos compromissos e da poupança."
        : over
          ? `Você passou ${brl(Math.abs(left))} da verba. Isso sai do seu colchão ou da poupança.`
          : state === "warn"
            ? "Vá com calma: o ritmo está acima do planejado."
            : "Pode gastar sem remorso.";

  const palette = { ok: "bg-accent text-ink", warn: "bg-warn text-[#2a1d00]", over: "bg-expense text-[#230a10]" }[state];

  const parts = [
    { label: "Compromissos", hint: "contas já cadastradas", v: committed, color: "#38bdf8" },
    { label: "Poupança", hint: `${savingsPct}% da renda`, v: save, color: "#b9a7ff" },
    { label: "Colchão", hint: `${bufferPct}% da renda`, v: buf, color: "#ffc857" },
    { label: "Verba livre", hint: "só sua", v: budget, color: "#c8f169" },
  ];
  const total = Math.max(income, committed + save + buf + budget, 1);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">Primeiro você se paga, depois se diverte com tranquilidade</span>
          <h1 className="text-3xl font-extrabold">Gasto sem remorso</h1>
        </div>
        <MonthNav month={month} basePath="/sem-remorso" />
      </header>

      <PageHelp>
        <p>Mostra quanto você pode gastar à vontade no mês, sem atrapalhar contas e poupança.</p>
        <ul>
          <li>A conta é: <b>renda do mês</b>, menos as <b>contas do mês</b>, menos a <b>poupança</b> e o <b>colchão</b> (percentuais que você escolhe).</li>
          <li>O dinheiro que você já tinha guardado e o 13º <b>não entram</b>: o teto é do mês, para não gastar a reserva sem perceber.</li>
          <li>O que sobra é a sua <b>verba livre</b>. Gastos nas categorias marcadas como “livres” saem dela.</li>
          <li>Comece com 10% a 20% de poupança e 5% de colchão e ajuste com o tempo.</li>
        </ul>
      </PageHelp>

      <section className={`flex flex-col gap-3 rounded-[20px] p-6 ${palette}`}>
        <span className="text-[13px] font-bold">{headline}</span>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
          <div className="flex flex-col">
            <span className="text-xs font-semibold">{over ? "Passou da verba" : "Ainda pode gastar comigo"}</span>
            <b className="font-display text-4xl">{brl(Math.abs(left))}</b>
          </div>
          {!over && daysLeft > 0 && budget > 0 && (
            <div className="flex flex-col">
              <span className="text-xs font-semibold">Por dia, até o fim do mês</span>
              <b className="font-display text-2xl">{brl(perDay)}</b>
            </div>
          )}
        </div>
        {suggestion && (
          <SuggestSavings pct={suggestion.pct} budget={suggestion.budget} bufferPct={bufferPct} categoryIds={selected} />
        )}
        <div className="h-2.5 overflow-hidden rounded-full bg-black/20">
          <div className="h-full rounded-full bg-black/45 transition-all duration-700" style={{ width: `${pctUsed}%` }} />
        </div>
        <span className="text-xs font-semibold">
          Gasto comigo: {brl(spentFree)} de {brl(budget)}
          {month === cur && budget > 0 ? ` · esperado até hoje: ${brl(expectedByNow)}` : ""}
        </span>
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-1 text-base font-bold">Como chegamos nesse valor</h2>
        <p className="mb-4 text-xs text-muted">
          Da sua renda do mês ({brl(income)}), separamos as contas, a poupança e um colchão. O que sobra é seu para gastar sem culpa.
          {(opening > 0 || extraIncome > 0) && (
            <>
              {" "}
              Ficam de fora{opening > 0 ? ` os ${brl(opening)} que você já tinha` : ""}
              {opening > 0 && extraIncome > 0 ? " e" : ""}
              {extraIncome > 0 ? ` o 13º/receitas anuais de ${brl(extraIncome)}` : ""}: esse dinheiro é guardado, não verba do mês.
            </>
          )}
        </p>
        <div className="flex h-4 gap-0.5 overflow-hidden rounded-full bg-raised">
          {parts
            .filter((p) => p.v > 0)
            .map((p) => (
              <div key={p.label} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(p.v / total) * 100}%`, background: p.color }} title={`${p.label}: ${brl(p.v)}`} />
            ))}
        </div>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {parts.map((p) => (
            <li key={p.label} className="flex flex-col gap-0.5 rounded-xl border border-line bg-side px-3.5 py-3">
              <span className="flex items-center gap-2 text-xs font-bold text-soft">
                <span className="size-2.5 rounded-full" style={{ background: p.color }} />
                {p.label}
              </span>
              <b className="font-display text-lg">{brl(p.v)}</b>
              <span className="text-[11px] text-muted">
                {p.hint} · {Math.round((p.v / total) * 100)}% do total
              </span>
            </li>
          ))}
        </ul>
        {topFree.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <span className="text-xs font-bold text-muted">Onde foi o gasto comigo</span>
            <ul className="mt-2 flex flex-col gap-1.5 text-sm">
              {topFree.map((c) => (
                <li key={c.name} className="flex justify-between">
                  <span className="text-soft">{c.name}</span>
                  <b>{brl(c.v)}</b>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-[20px] border border-line bg-surface p-5.5">
        <h2 className="mb-1 text-base font-bold">Suas regras</h2>
        <p className="mb-4 text-xs text-muted">
          {configured
            ? "Ajuste o quanto guarda e quais categorias contam como gasto pessoal."
            : "Sugeri categorias e percentuais comuns (guardar 20%, colchão de 10%). Ajuste e salve para fixar."}
        </p>
        <FreeSettings
          key={`${savingsPct}-${bufferPct}`}
          savings={savingsPct}
          buffer={bufferPct}
          categories={expenseCats.map((c) => ({ id: c.id, name: c.name }))}
          selected={selected}
        />
      </section>
    </>
  );
}
