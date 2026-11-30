"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { TransactionDialog } from "@/components/LazyTransactionDialog";
import type { Account, Category } from "@/lib/types";

export function NewTransactionButton({
  accounts,
  categories,
  today,
  hints,
}: {
  accounts: Account[];
  categories: Category[];
  today: string;
  hints?: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onPointerEnter={() => void import("@/components/TransactionDialog")}
        className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-[14px] bg-accent px-5.5 text-sm font-extrabold text-ink hover:brightness-110"
      >
        <Icon name="plus" size={18} stroke={2.6} />
        Novo lançamento
      </button>
      {open && (
        <TransactionDialog accounts={accounts} categories={categories} today={today} hints={hints} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
