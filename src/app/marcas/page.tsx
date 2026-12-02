import Link from "next/link";
import { marcasConSaldo, usd } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Marcas() {
  const marcas = await marcasConSaldo(); // ya vienen de mayor a menor saldo
  const total = marcas.reduce((s, m) => s + Math.max(0, m.saldo), 0);
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold">Me deben</h1>
        <p className="text-suave">Por cobrar en total</p>
        <p className="text-4xl font-bold text-acento">{usd(total)}</p>
      </header>
      {marcas.length ? (
        <ul className="flex flex-col gap-2">
          {marcas.map((m) => (
            <li key={m.id}>
              <Link
                href={`/marcas/${m.id}`}
                className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-borde bg-panel px-4 py-3 text-lg hover:border-acento"
              >
                <span className="font-semibold">{m.nombre}</span>
                <span className={m.saldo > 0 ? "font-bold text-amber-300" : "text-suave"}>
                  {m.saldo > 0 ? usd(m.saldo) : "Al día ✓"} ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-suave">
          Todavía no hay marcas.{" "}
          <Link href="/" className="text-acento underline">
            Anota tu primer trato
          </Link>
          .
        </p>
      )}
    </div>
  );
}
