import StyledComponentsRegistry from "@/lib/registry";
import type { Metadata } from "next";
import "./globals.css";


export const metadata: Metadata = {
  title: "Água Capital",
  description: "Níveis dos reservatórios de Santa Maria e do Descoberto, no Distrito Federal",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-br">
      <StyledComponentsRegistry>
        <body>{children}</body>
      </StyledComponentsRegistry>
    </html>
  );
}
