"use client";

import dynamic from "next/dynamic";

/** A janela de lançamento só é baixada quando alguém abre: deixa o carregamento inicial mais leve. */
export const TransactionDialog = dynamic(() => import("@/components/TransactionDialog").then((m) => m.TransactionDialog), {
  ssr: false,
});
