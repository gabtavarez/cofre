"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";

export type Step = { id: string; title: string; why: string; href: string; cta: string; done: boolean };

/** Lista de primeiros passos para quem está começando. Some quando tudo estiver feito ou ao clicar em "Esconder". */
export function GettingStarted({ steps }: { steps: Step[] }) {
  const [hidden, setHidden] = useState(false);
  const done = steps.filter((s) => s.done).length;
  if (hidden || done === steps.length) return null;
  const next = steps.find((s) => !s.done);

  function hide() {
    document.cookie = "mm_onboarding=hidden; path=/; max-age=31536000; samesite=lax";
    setHidden(true);
  }

  return (
    <section className="rounded-[20px] border border-accent/40 bg-accent-bg/60 p-4 sm:p-5.5" aria-labelledby="gs-title">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="gs-title" className="text-base font-bold">
            Primeiros passos
          </h2>
          <p className="text-xs text-muted">
            {done} de {steps.length} feitos · leva uns 5 minutos e deixa o app com a sua cara
          </p>
        </div>
        <button type="button" onClick={hide} className="min-h-10 shrink-0 cursor-pointer rounded-lg px-3 text-xs font-bold text-muted hover:text-text">
          Esconder
        </button>
      </div>
      <div className="my-3 h-1.5 rounded-full bg-raised">
        <div className="h-1.5 rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ol className="flex flex-col gap-1.5">
        {steps.map((s, i) => (
          <li key={s.id}>
            <Link
              href={s.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${s === next ? "bg-surface" : "hover:bg-surface/60"}`}
            >
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  s.done ? "bg-income text-ink" : s === next ? "bg-accent text-ink" : "bg-raised text-muted"
                }`}
                aria-hidden
              >
                {s.done ? <Icon name="check" size={15} stroke={3} /> : i + 1}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <b className={`text-sm ${s.done ? "text-muted line-through" : ""}`}>{s.title}</b>
                {!s.done && <span className="text-xs text-muted">{s.why}</span>}
              </span>
              {s === next && <span className="shrink-0 text-xs font-extrabold text-accent-soft">{s.cta} →</span>}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
