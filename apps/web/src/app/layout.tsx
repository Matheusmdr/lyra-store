import type { Metadata } from "next";

import "../index.css";
import SiteChrome from "@/components/site-chrome";
import Providers from "@/components/providers";

export const metadata: Metadata = {
  title: "Lyra Store — Tecnologia para o seu espaço",
  description: "Acessórios, áudio e tecnologia para um setup que funciona melhor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="light" style={{ colorScheme: "light" }}>
      <body className="min-h-svh bg-background text-foreground antialiased">
        <Providers>
          <SiteChrome>{children}</SiteChrome>
        </Providers>
      </body>
    </html>
  );
}
