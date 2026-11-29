import Link from "next/link";
import type { Alert } from "@/lib/alerts";

export function AlertList({ alerts, compact = false }: { alerts: Alert[]; compact?: boolean }) {
  if (alerts.length === 0) return null;
  const shown = compact ? alerts.slice(0, 3) : alerts;
  return (
    <ul className="flex flex-col gap-2">
      {shown.map((a) => (
        <li key={a.id}>
          <Link
            href={a.href}
            className={`flex items-start gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${a.level === "danger" ? "bg-expense-bg text-expense-text" : "bg-[#3a2f12] text-[#ffc857]"}`}
          >
            <span aria-hidden className="mt-0.5">{a.level === "danger" ? "●" : "▲"}</span>
            <span>{a.text}</span>
          </Link>
        </li>
      ))}
      {compact && alerts.length > 3 && (
        <li>
          <Link href="/alertas" className="text-xs font-bold text-accent-soft underline">
            Ver todos os {alerts.length} alertas
          </Link>
        </li>
      )}
    </ul>
  );
}
