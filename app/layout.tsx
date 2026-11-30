import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

// fontes servidas pelo próprio site, pré-carregadas e só com o alfabeto latino (português incluso)
const manrope = localFont({ src: "./fonts/manrope.woff2", variable: "--font-manrope", weight: "200 800", display: "swap" });
const sora = localFont({ src: "./fonts/sora.woff2", variable: "--font-sora", weight: "100 800", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Mymony", template: "%s · Mymony" },
  description: "Mymony — seu dinheiro, do seu jeito.",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Mymony", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0a0f1e",
  viewportFit: "cover",
};

/** Aplica o tema salvo antes da primeira pintura, para não piscar. */
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`h-full antialiased ${manrope.variable} ${sora.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
