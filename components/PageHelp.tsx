import type { ReactNode } from "react";
import { Icon } from "@/components/icons";

/** Explicação curta da página, fechada por padrão para não pesar a tela. */
export function PageHelp({ title = "Como funciona esta página?", children }: { title?: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl border border-line bg-side px-4 text-sm">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold text-soft select-none hover:text-text [&::-webkit-details-marker]:hidden">
        <Icon name="help" size={18} />
        {title}
        <span className="ml-auto text-muted transition-transform duration-200 group-open:rotate-90">›</span>
      </summary>
      <div className="flex flex-col gap-2 pb-4 text-[13px] leading-relaxed text-muted [&_b]:font-bold [&_b]:text-soft [&_li]:ml-4 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </details>
  );
}
