"use client";

import { useState, useTransition } from "react";
import { saveFinanceProfile } from "@/lib/actions";
import type { Profile } from "@/lib/advisor";

const sel =
  "min-h-12 w-full rounded-xl border border-edge bg-side px-3.5 text-sm font-semibold text-text outline-none focus:border-accent";

export function ProfileForm({ profile, saved }: { profile: Profile; saved: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      action={(fd) => {
        setError(null);
        start(async () => {
          const res = await saveFinanceProfile(fd);
          if (!res.ok) setError(res.error);
        });
      }}
      className="grid gap-3 sm:grid-cols-2"
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-bold text-muted">Sua renda é…</span>
        <select name="stability" defaultValue={profile.stability} className={sel}>
          <option value="fixa">Fixa (salário todo mês)</option>
          <option value="variavel">Variável (freela, comissão)</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-bold text-muted">Como você lida com risco?</span>
        <select name="risk" defaultValue={profile.risk} className={sel}>
          <option value="conservador">Conservador: prefiro segurança</option>
          <option value="moderado">Moderado: aceito oscilar um pouco</option>
          <option value="arrojado">Arrojado: busco mais retorno</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-bold text-muted">Prioridade agora</span>
        <select name="objective" defaultValue={profile.objective} className={sel}>
          <option value="reserva">Montar a reserva de emergência</option>
          <option value="dividas">Quitar dívidas</option>
          <option value="metas">Realizar minhas metas</option>
          <option value="investir">Fazer o dinheiro render</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-bold text-muted">Alguém depende de você financeiramente?</span>
        <select name="dependents" defaultValue={profile.dependents ? "yes" : "no"} className={sel}>
          <option value="no">Não</option>
          <option value="yes">Sim</option>
        </select>
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-xl bg-accent px-6 text-sm font-extrabold text-ink hover:brightness-110 disabled:opacity-60"
        >
          {pending ? "Salvando…" : saved ? "Atualizar plano" : "Gerar meu plano"}
        </button>
        {error && <span className="text-sm font-semibold text-expense-text">{error}</span>}
      </div>
    </form>
  );
}
