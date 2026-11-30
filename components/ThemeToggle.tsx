"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

/** Alterna entre tema escuro (padrão) e claro; a escolha fica salva neste aparelho. */
export function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => setLight(document.documentElement.dataset.theme === "light"), []);

  function toggle() {
    const next = !light;
    setLight(next);
    const root = document.documentElement;
    if (next) root.dataset.theme = "light";
    else delete root.dataset.theme;
    try {
      localStorage.setItem("theme", next ? "light" : "dark");
    } catch {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next ? "#f3f5fa" : "#0a0f1e");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={light ? "Usar tema escuro" : "Usar tema claro"}
      title={light ? "Tema escuro" : "Tema claro"}
      className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-text"
    >
      <Icon name={light ? "moon" : "sun"} size={19} />
    </button>
  );
}
