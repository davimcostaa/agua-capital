import StyledComponentsRegistry from "@/lib/registry";
import { SITE_URL } from "@/lib/site";
import type { Metadata } from "next";
import { Anta } from "next/font/google";
import "./globals.css";

const anta = Anta({ weight: "400", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Água Capital",
  applicationName: "Água Capital",
  description: "Nível dos reservatórios do Descoberto e de Santa Maria, no Distrito Federal",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <StyledComponentsRegistry>
        <body className={anta.className}>{children}</body>
      </StyledComponentsRegistry>
    </html>
  );
}
