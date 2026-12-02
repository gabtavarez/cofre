"use client";

import { useState, useTransition } from "react";
import { saveFreeSettings } from "@/lib/actions";
import { brl } from "@/lib/format";

/** Botão de um toque para baixar a poupança a um percentual que deixa verba livre no mês. */
export function SuggestSavings({ pct, budget, bufferPct, categoryIds }: { pct: number; budget: number; bufferPct: number; categoryIds: string[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await saveFreeSettings(pct, bufferPct, categoryIds);
            if (!res.ok) setError(res.error);
          })
        }
        className="min-h-11 cursor-pointer rounded-xl bg-ink px-4 text-sm font-extrabold text-accent hover:brightness-125 disabled:opacity-60"
      >
        {pending ? "Ajustando…" : `Guardar ${pct}% e liberar ${brl(budget)}`}
      </button>
      {error && <span className="text-xs font-bold">{error}</span>}
    </div>
  );
}
