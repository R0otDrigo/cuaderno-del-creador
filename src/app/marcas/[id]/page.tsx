import Link from "next/link";
import { notFound } from "next/navigation";
import ChipTipo from "@/components/ChipTipo";
import { fechaBonita } from "@/components/formato";
import { marcasConSaldo, movimientosDe, usd } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Marca({ params }: PageProps<"/marcas/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const marca = (await marcasConSaldo()).find((m) => m.id === id);
  if (!marca) notFound();
  const movs = await movimientosDe(id);

  const deuda = movs.find((m) => m.tipo === "me_deben");
  const concepto = deuda?.items.map((i) => i.nombre).join(" y ") || deuda?.nota || "lo que quedamos";
  const msg = `¡Hola, equipo de ${marca.nombre}! 👋 Les escribo para recordarles el pago pendiente de ${usd(marca.saldo)} por ${concepto}. ¿Me confirman cuándo lo podrían depositar? ¡Gracias por la confianza!`;
  const tel = marca.telefono?.replace(/\D/g, "") ?? "";
  const wa = `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/marcas" className="inline-flex min-h-12 items-center text-suave hover:text-texto">
        ‹ Todas las marcas
      </Link>
      <header>
        <h1 className="text-3xl font-bold">{marca.nombre}</h1>
        <p className="text-suave">{marca.saldo > 0 ? "Te debe" : "Saldo"}</p>
        <p className={`text-4xl font-bold ${marca.saldo > 0 ? "text-amber-300" : "text-emerald-300"}`}>
          {marca.saldo > 0 ? usd(marca.saldo) : "Al día ✓"}
        </p>
      </header>

      {marca.saldo > 0 && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 text-center text-lg font-bold text-[#0b2e1a]"
        >
          💬 Recordar pago por WhatsApp
        </a>
      )}

      <section>
        <h2 className="mb-2 text-xl font-bold">Historial</h2>
        {movs.length ? (
          <ul className="flex flex-col gap-2">
            {movs.map((m) => (
              <li key={m.id} className="rounded-2xl border border-borde bg-panel p-4">
                <div className="flex items-center justify-between gap-2">
                  <ChipTipo tipo={m.tipo} />
                  <span className="text-xl font-bold">{usd(m.monto_total)}</span>
                </div>
                {m.items.length > 0 && (
                  <p className="mt-2">
                    {m.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")}
                  </p>
                )}
                {m.nota && <p className="mt-1 text-suave italic">“{m.nota}”</p>}
                <p className="mt-1 text-base text-suave">
                  {fechaBonita(m.fecha)}
                  {m.fecha_pago && ` · paga ${fechaBonita(m.fecha_pago)}`}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-suave">Sin movimientos todavía.</p>
        )}
      </section>
    </div>
  );
}
