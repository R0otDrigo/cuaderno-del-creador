import Link from "next/link";
import BotonCierre from "@/components/BotonCierre";
import { fechaBonita } from "@/components/formato";
import { hoy, resumenHoy, usd } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Hoy() {
  const r = await resumenHoy();
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold">Hoy</h1>
        <p className="text-suave first-letter:uppercase">{fechaBonita(hoy())}</p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Cifra titulo="Entró hoy" valor={usd(r.ingresosHoy)} color="text-emerald-300" />
        <Cifra titulo="Gastos hoy" valor={usd(r.gastosHoy)} color="text-rose-300" />
      </div>
      <Link href="/marcas" className="block rounded-2xl border border-borde bg-panel p-4 hover:border-acento">
        <p className="text-suave">Te deben en total</p>
        <p className="text-4xl font-bold text-acento">{usd(r.porCobrar)}</p>
      </Link>

      <section className="rounded-2xl border border-borde bg-panel p-4">
        <h2 className="mb-2 text-xl font-bold">Quién te debe más</h2>
        {r.topDeudores.length ? (
          <ol className="flex flex-col">
            {r.topDeudores.map((d, k) => (
              <li key={d.id}>
                <Link
                  href={`/marcas/${d.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 border-b border-borde/60 py-2 last:border-0"
                >
                  <span>
                    <span className="mr-2 text-suave">{k + 1}.</span>
                    {d.nombre}
                  </span>
                  <span className="font-bold text-amber-300">{usd(d.saldo)} ›</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-suave">Nadie te debe nada. ¡Bien ahí! 🎉</p>
        )}
      </section>

      <section className="rounded-2xl border border-borde bg-panel p-4">
        <h2 className="mb-2 text-xl font-bold">Pendientes</h2>
        {r.pendientes.length ? (
          <ul className="flex flex-col gap-2">
            {r.pendientes.map((p) => (
              <li key={p.id} className="flex gap-2">
                <span aria-hidden>☐</span>
                <span>
                  {p.items.map((i) => i.nombre).join(", ") || p.nota}
                  {p.marca && <span className="text-suave"> · {p.marca}</span>}
                  {p.fecha_pago && <span className="text-suave"> · {fechaBonita(p.fecha_pago)}</span>}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-suave">Sin pendientes por ahora.</p>
        )}
      </section>

      <BotonCierre />
    </div>
  );
}

function Cifra({ titulo, valor, color }: { titulo: string; valor: string; color: string }) {
  return (
    <div className="rounded-2xl border border-borde bg-panel p-4">
      <p className="text-suave">{titulo}</p>
      <p className={`text-2xl font-bold ${color}`}>{valor}</p>
    </div>
  );
}
