import { ErrorAmable, resumirCierre } from "@/lib/ai";
import { hoy, resumenHoy, movimientosDeHoy, usd } from "@/lib/queries";
import { ETIQUETA, type CierreResp } from "@/lib/types";

export const maxDuration = 60;

export async function POST() {
  try {
    const [r, movs] = await Promise.all([resumenHoy(), movimientosDeHoy()]);
    const datos = [
      `Fecha: ${hoy()}`,
      `Entró hoy: ${usd(r.ingresosHoy)}. Gastos hoy: ${usd(r.gastosHoy)}. Total que le deben: ${usd(r.porCobrar)}.`,
      `Quién debe más: ${r.topDeudores.map((d) => `${d.nombre} ${usd(d.saldo)}`).join(", ") || "nadie"}.`,
      `Movimientos de hoy:`,
      ...movs.map(
        (m) =>
          `- ${ETIQUETA[m.tipo]} ${m.marca ?? ""} ${usd(m.monto_total)} ${m.items.map((i) => i.nombre).join(", ")}${m.fecha_pago ? ` (paga ${m.fecha_pago})` : ""}`,
      ),
      `Pendientes: ${r.pendientes.map((p) => p.items.map((i) => i.nombre).join(", ")).join("; ") || "ninguno"}.`,
    ].join("\n");
    return Response.json({ ok: true, resumen: (await resumirCierre(datos)).trim() } satisfies CierreResp);
  } catch (e) {
    console.error(e);
    const mensaje = e instanceof ErrorAmable ? e.message : "No pude hacer el resumen. Intenta de nuevo.";
    return Response.json({ ok: false, mensaje } satisfies CierreResp);
  }
}
