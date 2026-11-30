"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { deleteTransaction, setPaid } from "@/lib/actions";
import { TransactionDialog } from "@/components/LazyTransactionDialog";
import type { EditTarget } from "@/components/TransactionDialog";
import { brl } from "@/lib/format";
import type { Account, Category } from "@/lib/types";

export type TxRowData = {
  id: string;
  date: string; // dd/mm
  description: string;
  category: string | null;
  account: string | null;
  kind: "expense" | "income";
  amount: number;
  paid: boolean;
  late: boolean;
  tag: string | null;
  inSeries: boolean;
  edit: EditTarget;
};

export function TxRow({
  t,
  accounts,
  categories,
  today,
}: {
  t: TxRowData;
  accounts: Account[];
  categories: Category[];
  today: string;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [paid, setOptPaid] = useOptimistic(t.paid);

  const status = paid ? "paid" : t.late ? "late" : "sched";
  const statusColor = status === "paid" ? "text-income" : status === "late" ? "text-expense" : "text-warn";
  const statusLabel = paid
    ? t.kind === "income" ? "Recebido" : "Pago"
    : t.late ? "Atrasado" : "Agendado";
  const actionLabel = paid
    ? "Marcar como não pago"
    : t.kind === "income" ? "Marcar como recebido" : "Marcar como pago";

  function toggle() {
    setError(null);
    startTransition(async () => {
      setOptPaid(!paid);
      const res = await setPaid(t.id, !paid);
      if (!res.ok) setError(res.error);
    });
  }

  function remove(scope: "one" | "future") {
    setError(null);
    setRemoving(true);
    startTransition(async () => {
      const res = await deleteTransaction(t.id, scope);
      if (!res.ok) {
        setError(res.error);
        setRemoving(false);
      } else setConfirming(false);
    });
  }

  const signedAmount = `${t.kind === "income" ? "+" : "−"}${brl(t.amount).replace("−", "")}`;
  const amountColor = t.kind === "income" ? "text-income-text" : "text-expense-text";

  return (
    <div className={`row-hover border-t border-line transition-all duration-300 ${removing ? "scale-[0.98] opacity-40" : ""}`}>
      <div className="flex min-h-16 items-center gap-2 px-3 sm:gap-4 sm:px-5">
        <button
          type="button"
          onClick={toggle}
          title={`${statusLabel} · ${actionLabel}`}
          aria-label={`${statusLabel}. ${actionLabel}`}
          className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-raised sm:size-9 ${statusColor}`}
        >
          <Icon name={status === "paid" ? "check" : status === "late" ? "alert" : "clock"} size={22} stroke={2} />
        </button>
        <span className="hidden w-11 shrink-0 text-[13px] font-semibold text-muted sm:block">{t.date}</span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Editar ${t.description}`}
          className="flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-0.5 py-2 text-left"
        >
          <span className="flex w-full min-w-0 items-center gap-2.5">
            <b className="truncate text-sm">{t.description}</b>
            {t.tag && (
              <span className="hidden shrink-0 rounded-full bg-accent-bg px-2.5 py-0.5 text-[11px] font-bold text-accent-soft sm:inline">
                {t.tag}
              </span>
            )}
          </span>
          <span className="flex w-full min-w-0 items-center gap-1.5 truncate text-xs text-muted sm:hidden">
            <span>{t.date}</span>
            {t.category && <span className="truncate">· {t.category}</span>}
            {t.tag && <span className="shrink-0 font-bold text-accent-soft">· {t.tag}</span>}
          </span>
        </button>
        <span className="hidden w-36 shrink-0 md:block">
          {t.category && (
            <span className="rounded-full bg-raised px-3 py-1.5 text-xs font-semibold text-soft">{t.category}</span>
          )}
        </span>
        <span className="hidden w-24 shrink-0 truncate text-[13px] text-muted lg:block">{t.account}</span>
        <b className={`shrink-0 text-right text-sm tabular-nums sm:w-28 ${amountColor}`}>{signedAmount}</b>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Editar lançamento"
          title="Editar"
          className="hidden size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text sm:flex"
        >
          <Icon name="edit" size={18} />
        </button>
        <button
          type="button"
          onClick={() => setConfirming((v) => !v)}
          aria-label="Apagar lançamento"
          title="Apagar"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-expense-text sm:size-9"
        >
          <Icon name="trash" size={18} />
        </button>
      </div>

      {confirming && (
        <div className="flex flex-wrap items-center justify-end gap-2 bg-side px-5 py-3 text-[13px]">
          <span className="mr-auto text-soft">Apagar “{t.description}”?</span>
          <button type="button" onClick={() => setConfirming(false)} className="min-h-10 cursor-pointer rounded-lg px-3 font-bold text-muted hover:text-text">
            Cancelar
          </button>
          <button type="button" onClick={() => remove("one")} disabled={pending} className="min-h-10 cursor-pointer rounded-lg bg-expense-bg px-3.5 font-bold text-expense-text">
            Só este
          </button>
          {t.inSeries && (
            <button type="button" onClick={() => remove("future")} disabled={pending} className="min-h-10 cursor-pointer rounded-lg bg-expense-bg px-3.5 font-bold text-expense-text">
              Este e os próximos
            </button>
          )}
        </div>
      )}
      {editing && (
        <TransactionDialog
          accounts={accounts}
          categories={categories}
          today={today}
          edit={t.edit}
          onClose={() => setEditing(false)}
        />
      )}
      {error && <p className="bg-expense-bg px-5 py-2 text-xs font-semibold text-expense-text">{error}</p>}
    </div>
  );
}
