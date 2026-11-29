import Link from "next/link";
import type { ReactNode } from "react";

export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-5 py-10">
      <Link href="/login" className="text-sm font-bold text-accent-soft">
        ← Voltar ao Mymony
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <span className="text-xs text-muted">Atualizado em {updated}</span>
      </header>
      <div className="flex flex-col gap-5 text-sm leading-relaxed text-soft [&_h2]:mt-2 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-text [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">{children}</div>
      <nav className="flex gap-4 border-t border-line pt-5 text-xs font-bold text-muted">
        <Link href="/termos" className="hover:text-text">Termos de uso</Link>
        <Link href="/privacidade" className="hover:text-text">Política de privacidade</Link>
      </nav>
    </main>
  );
}

export function ContactLine() {
  return CONTACT ? (
    <>
      <a href={`mailto:${CONTACT}`} className="font-bold text-accent-soft underline">{CONTACT}</a>
    </>
  ) : (
    <>o canal de contato informado dentro do app (página Ajuda)</>
  );
}
