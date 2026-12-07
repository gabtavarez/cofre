import { MonthNav } from "@/components/MonthNav";
import { PageHelp } from "@/components/PageHelp";
import { WishNotes } from "@/components/WishNotes";
import { WishlistClient, type Wish } from "@/components/WishlistClient";
import { getBalanceRows, getBase } from "@/lib/data";
import { signed } from "@/lib/finance";
import { monthBounds, resolveMonth, todayISO } from "@/lib/dates";
import { getFreeBudget } from "@/lib/free";
import { createClient } from "@/lib/supabase/server";

export default async function Desejos({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  const realToday = todayISO();
  const month = resolveMonth(m);
  // Em mês futuro, os desejos com "esperar até" dentro do mês já contam como liberados.
  const today = month > realToday.slice(0, 7) ? monthBounds(month).end : realToday;
  const supabase = await createClient();
  const monthEnd = monthBounds(month).end;
  const [free, { accounts }, { data }, { data: notes }, rows] = await Promise.all([
    getFreeBudget(month),
    getBase(),
    supabase
      .from("wishlist_items")
      .select("id,name,price,priority,url,wait_until,bought_at")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("wishlist_notes").select("content").maybeSingle(),
    getBalanceRows(monthEnd),
  ]);
  // saldo previsto no fim do mês: tudo o que você já tem + o que ainda entra/sai até lá (inclui 13º)
  const endBalance =
    Math.round((accounts.reduce((a, c) => a + c.initial_balance, 0) + rows.reduce((a, r) => a + signed(r), 0)) * 100) / 100;

  const wishes: Wish[] = (data ?? []).map((w) => ({
    id: w.id,
    name: w.name,
    price: Number(w.price),
    priority: w.priority as 1 | 2 | 3,
    url: w.url,
    waitUntil: w.wait_until,
    boughtAt: w.bought_at,
  }));

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted">Seus desejos, de acordo com a sua verba do mês</span>
          <h1 className="text-3xl font-extrabold">Lista de desejos</h1>
        </div>
        <MonthNav month={month} basePath="/desejos" />
      </header>

      <PageHelp>
        <p>Anote o que quer comprar e quanto custa. O app compara com a sua verba livre do mês (Gasto sem remorso) para mostrar o que cabe agora.</p>
        <p>Quando comprar, use <b>Comprei</b>: o item vira um lançamento de despesa automaticamente.</p>
      </PageHelp>
      <WishlistClient
        wishes={wishes}
        today={today}
        left={free.left}
        budget={free.budget}
        month={{
          income: free.income,
          // sobra do mês = renda do mês − tudo o que sai no mês (contas + gastos pessoais), antes de guardar
          left: Math.round((free.income - free.committed - free.spentFree) * 100) / 100,
          reserved: free.reserved,
          extraIncome: free.extraIncome,
          total: endBalance,
          committed: free.committed,
        }}
        accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
        categories={free.freeCategories}
      />
      <WishNotes initial={notes?.content ?? ""} />
    </>
  );
}
