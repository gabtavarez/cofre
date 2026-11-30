"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/Logo";
import { PrivacyToggle } from "@/components/PrivacyToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { signOut } from "@/lib/actions";
import { getSelectedMonth, subscribeMonth } from "@/lib/monthStore";

type IconName = Parameters<typeof Icon>[0]["name"];
type Item = { href: string; label: string; icon: IconName; pro?: boolean; hint?: string };

const TOP: Item[] = [
  { href: "/", label: "Visão geral", icon: "home", hint: "Resumo do mês: saldo, entradas e saídas" },
  { href: "/lancamentos", label: "Lançamentos", icon: "list", hint: "Tudo o que entrou e saiu, dia a dia" },
  { href: "/contas", label: "Contas", icon: "wallet", hint: "Seus bancos e carteiras, com o saldo de cada um" },
];

const GROUPS: { id: string; label: string; items: Item[] }[] = [
  {
    id: "planejar",
    label: "Planejar",
    items: [
      { href: "/sem-remorso", label: "Gasto sem remorso", icon: "tag", hint: "Quanto dá para gastar livre, sem culpa" },
      { href: "/desejos", label: "Lista de desejos", icon: "gift", hint: "Coisas que quer comprar e quanto custam" },
      { href: "/categorias", label: "Categorias e limites", icon: "pie", hint: "Organize os gastos e defina tetos por mês" },
      { href: "/metas", label: "Metas", icon: "target", hint: "Objetivos para juntar dinheiro, com prazo" },
      { href: "/dividas", label: "Dívidas", icon: "debt", hint: "Empréstimos e parcelamentos, e quanto falta" },
    ],
  },
  {
    id: "acompanhar",
    label: "Acompanhar",
    items: [
      { href: "/plano", label: "Plano de dinheiro", icon: "compass", pro: true, hint: "Para onde mandar o que sobra todo mês" },
      { href: "/alertas", label: "Alertas", icon: "alert", hint: "Contas vencendo, limites e saldo negativo" },
      { href: "/relatorios", label: "Relatórios", icon: "bars", pro: true, hint: "Gráficos para comparar meses e categorias" },
      { href: "/patrimonio", label: "Patrimônio", icon: "layers", pro: true, hint: "Tudo o que você tem menos o que deve" },
    ],
  },
  {
    id: "investir",
    label: "Investir",
    items: [
      { href: "/investimentos", label: "Investimentos", icon: "sprout", hint: "Onde seu dinheiro está aplicado" },
      { href: "/simulador", label: "Simulador", icon: "calc", hint: "Veja quanto um valor rende com o tempo" },
      { href: "/financiamento", label: "Financiar imóvel", icon: "house", pro: true, hint: "Compare SAC e Price e aluguel x compra" },
      { href: "/aprender", label: "Aprender a investir", icon: "book", hint: "Lições curtas, do zero" },
    ],
  },
];

const MORE: Item[] = [
  { href: "/importar", label: "Importar extrato", icon: "upload", pro: true, hint: "Traga o extrato do banco em vez de digitar" },
  { href: "/compartilhar", label: "Compartilhar", icon: "users", hint: "Use a mesma conta com outra pessoa" },
  { href: "/planos", label: "Planos", icon: "crown" },
  { href: "/ajuda", label: "Ajuda e perguntas", icon: "help" },
  { href: "/privacidade", label: "Termos e privacidade", icon: "book" },
];

const MONTH_PAGES = ["/", "/lancamentos", "/sem-remorso", "/desejos", "/relatorios"];
const useMonthHref = () => {
  const m = useSyncExternalStore(subscribeMonth, getSelectedMonth, () => null);
  return (href: string) => (m && MONTH_PAGES.includes(href) ? `${href}?m=${m}` : href);
};

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

function NavLink({ item, pathname, small, showHint }: { item: Item; pathname: string; small?: boolean; showHint?: boolean }) {
  const active = isActive(pathname, item.href);
  const withMonth = useMonthHref();
  return (
    <Link
      href={withMonth(item.href)}
      aria-current={active ? "page" : undefined}
      title={item.hint}
      className={`flex items-center gap-3 rounded-xl px-3.5 ${showHint && item.hint ? "py-2" : "whitespace-nowrap"} ${small ? "min-h-10 text-[13px]" : "min-h-11 text-sm"} ${
        active ? "bg-accent font-extrabold text-ink" : "font-semibold text-muted hover:bg-surface hover:text-text"
      }`}
    >
      <Icon name={item.icon} size={small ? 18 : 20} />
      {showHint && item.hint ? (
        <span className="flex min-w-0 flex-col">
          <span>{item.label}</span>
          <span className={`text-xs font-medium ${active ? "text-ink/70" : "text-muted"}`}>{item.hint}</span>
        </span>
      ) : (
        item.label
      )}
      {item.pro && <span className="ml-auto rounded-md bg-accent-bg px-1.5 py-0.5 text-[10px] font-extrabold text-accent-soft">PRO</span>}
    </Link>
  );
}

function Groups({ pathname, collapsible, showHint }: { pathname: string; collapsible: boolean; showHint?: boolean }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <>
      {GROUPS.map((g) => {
        const hasActive = g.items.some((i) => isActive(pathname, i.href));
        const expanded = !collapsible || (open[g.id] ?? hasActive);
        return (
          <div key={g.id} className="flex flex-col">
            <button
              type="button"
              onClick={() => collapsible && setOpen((o) => ({ ...o, [g.id]: !expanded }))}
              aria-expanded={expanded}
              className="flex min-h-9 w-full cursor-pointer items-center justify-between rounded-lg px-3.5 text-[11px] font-extrabold tracking-[0.12em] text-muted uppercase hover:text-text"
            >
              {g.label}
              {collapsible && (
                <span className={`transition-transform duration-200 ${expanded ? "" : "-rotate-90"}`}>
                  <Icon name="chevron" size={14} stroke={2.2} />
                </span>
              )}
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ${expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="flex flex-col gap-0.5 overflow-hidden">
                {g.items.map((i) => (
                  <NavLink key={i.href} item={i} pathname={pathname} showHint={showHint} />
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

export function Sidebar({ email }: { email: string }) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState(false);

  useEffect(() => setSheet(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheet]);

  const withMonth = useMonthHref();
  const moreActive = !TOP.some((i) => isActive(pathname, i.href));

  return (
    <>
      {/* Celular: barra de topo + abas inferiores + menu completo */}
      <header className="flex items-center justify-between border-b border-line bg-side px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 md:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <PrivacyToggle />
        </div>
      </header>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-side/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {TOP.map((i) => {
          const active = isActive(pathname, i.href);
          return (
            <Link
              key={i.href}
              href={withMonth(i.href)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-bold ${active ? "text-accent" : "text-muted"}`}
            >
              <Icon name={i.icon} size={22} />
              {i.label.replace("Visão geral", "Início")}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setSheet(true)}
          aria-label="Abrir menu completo"
          className={`flex min-h-16 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-bold ${moreActive ? "text-accent" : "text-muted"}`}
        >
          <Icon name="menu" size={22} />
          Menu
        </button>
      </nav>

      {sheet && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="anim-backdrop absolute inset-0 bg-black/60" onClick={() => setSheet(false)} />
          <div className="anim-pop absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col gap-3 overflow-y-auto rounded-t-3xl border-t border-edge bg-side px-4 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between px-2">
              <span className="truncate text-xs text-muted">{email}</span>
              <button
                type="button"
                onClick={() => setSheet(false)}
                aria-label="Fechar menu"
                className="flex size-10 cursor-pointer items-center justify-center rounded-xl text-muted hover:bg-surface"
              >
                <Icon name="close" />
              </button>
            </div>
            <Groups pathname={pathname} collapsible={false} showHint />
            <div className="flex flex-col gap-0.5 border-t border-line pt-3">
              {MORE.map((i) => (
                <NavLink key={i.href} item={i} pathname={pathname} showHint />
              ))}
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-muted hover:bg-surface hover:text-text"
                >
                  <Icon name="logout" />
                  Sair
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Computador */}
      <aside className="hidden w-62 shrink-0 flex-col gap-5 border-r border-line bg-side px-5 py-7 md:sticky md:top-0 md:flex md:h-screen">
        <div className="flex items-center justify-between px-2">
          <Logo />
          <div className="flex items-center">
            <ThemeToggle />
            <PrivacyToggle />
          </div>
        </div>

        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-1" aria-label="Navegação principal">
          {TOP.map((i) => (
            <NavLink key={i.href} item={i} pathname={pathname} />
          ))}
          <div className="mt-3 flex flex-col gap-1">
            <Groups pathname={pathname} collapsible />
          </div>
        </nav>

        <div className="flex flex-col gap-1 border-t border-line pt-3">
          {MORE.map((i) => (
            <NavLink key={i.href} item={i} pathname={pathname} small />
          ))}
          <p className="truncate px-3.5 pt-2 text-[11px] text-muted" title={email}>
            {email}
          </p>
          <form action={signOut}>
            <button
              type="submit"
              className="flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 text-[13px] font-semibold text-muted hover:bg-surface hover:text-text"
            >
              <Icon name="logout" size={18} />
              Sair
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
