"use client";

import { useState, useTransition } from "react";
import { categorizeExisting } from "@/lib/actions";

export function CategorizeButton() {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setMsg(null);
            const res = await categorizeExisting();
            setMsg(!res.ok ? res.error : res.updated ? `${res.updated} lançamento(s) categorizado(s).` : "Nada para categorizar: nenhum lançamento sem categoria combina com as regras.");
          })
        }
        className="min-h-12 rounded-xl border border-edge bg-side px-5 text-sm font-extrabold text-text hover:border-accent disabled:opacity-60"
      >
        {pending ? "Categorizando…" : "Categorizar lançamentos antigos"}
      </button>
      {msg && <span className="text-sm font-semibold text-soft">{msg}</span>}
    </div>
  );
}
