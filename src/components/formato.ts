// Formateadores sin dependencias de servidor: sirven en cliente y servidor.
import type { Tipo } from "@/lib/types";

export const usd = (n: number) =>
  n.toLocaleString("es-MX", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

// "2026-12-05" -> "viernes 5 de dic."; deja intacto lo que no sea fecha.
export function fechaBonita(f: string) {
  const d = new Date(`${f.slice(0, 10)}T12:00`);
  return isNaN(d.getTime())
    ? f
    : d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "short" });
}

export const COLOR_TIPO: Record<Tipo, string> = {
  ingreso: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/40",
  me_deben: "bg-amber-400/15 text-amber-300 ring-amber-400/40",
  cobrado: "bg-sky-400/15 text-sky-300 ring-sky-400/40",
  gasto: "bg-rose-400/15 text-rose-300 ring-rose-400/40",
  pendiente: "bg-violet-400/15 text-violet-300 ring-violet-400/40",
};
