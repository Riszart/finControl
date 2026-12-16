import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinControl Web — Finanzas Personales",
  description: "Control personal de cuentas, gastos, deudas y cobranzas en la nube",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#0F2744",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
