"use client";

import { useState, useTransition } from "react";
import { saveAlertSettings } from "@/lib/actions";

export function AlertSettings({ enabled, available }: { enabled: boolean; available: boolean }) {
  const [on, setOn] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
        <input
          type="checkbox"
          checked={on}
          disabled={pending || !available}
          onChange={(e) => {
            const v = e.target.checked;
            setOn(v);
            setError(null);
            start(async () => {
              const res = await saveAlertSettings(v);
              if (!res.ok) {
                setOn(!v);
                setError(res.error);
              }
            });
          }}
          className="size-5 accent-[#c8f169]"
        />
        Receber um resumo por e-mail todo dia de manhã, quando houver algo a avisar
      </label>
      {!available && <p className="text-xs text-muted">O envio de e-mails ainda não foi configurado neste app.</p>}
      {error && <p className="text-xs font-semibold text-expense-text">{error}</p>}
    </div>
  );
}
