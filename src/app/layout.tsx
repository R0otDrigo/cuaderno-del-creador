import type { Metadata, Viewport } from "next";
import NavInferior from "@/components/NavInferior";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cuaderno del Creador",
  description: "Tu cuaderno de cuentas: dile qué pasó y yo lo anoto.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0e0d13",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full">
        <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 pt-4 pb-22">{children}</main>
        <NavInferior />
      </body>
    </html>
  );
}
