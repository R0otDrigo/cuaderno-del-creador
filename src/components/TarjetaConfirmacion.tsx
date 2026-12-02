"use client";

import { useState } from "react";
import { ETIQUETA, TIPOS, type Registro, type Tipo } from "@/lib/types";
import ChipTipo from "./ChipTipo";
import { fechaBonita, usd } from "./formato";

type Props = {
  registro: Registro;
  faltan: string[];
  estado: "abierta" | "guardada" | "cancelada";
  onConfirmar: (r: Registro) => Promise<void>;
  onCancelar: () => void;
};

// Los números se editan como texto para que "vacío" sea null y no 0 ni NaN.
type Borrador = {
  tipo: Tipo;
  marca: string;
  items: { nombre: string; cantidad: string; precio: string }[];
  total: string;
  fecha_pago: string;
  nota: string;
};

const aTexto = (n: number | null | undefined) => (n == null ? "" : String(n));
const aNum = (s: string) => {
  const n = s.trim() === "" ? NaN : Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

function aBorrador(r: Registro): Borrador {
  return {
    tipo: r.tipo,
    marca: r.marca ?? "",
    items: r.items.map((i) => ({ nombre: i.nombre, cantidad: aTexto(i.cantidad), precio: aTexto(i.precio_unit) })),
    total: aTexto(r.monto_total),
    fecha_pago: r.fecha_pago ?? "",
    nota: r.nota ?? "",
  };
}

function aRegistro(b: Borrador): Registro {
  return {
    tipo: b.tipo,
    marca: b.marca.trim() || null,
    items: b.items.map((i) => ({ nombre: i.nombre.trim(), cantidad: aNum(i.cantidad) ?? 0, precio_unit: aNum(i.precio) })),
    monto_total: aNum(b.total),
    fecha_pago: b.fecha_pago || null,
    nota: b.nota.trim() || null,
  };
}

const sumaItems = (r: Registro) => r.items.reduce((s, i) => s + i.cantidad * (i.precio_unit ?? 0), 0);

const campo =
  "w-full min-h-12 rounded-xl border border-borde bg-fondo px-3 text-lg text-texto placeholder:text-suave/60";

export default function TarjetaConfirmacion({ registro, faltan, estado, onConfirmar, onCancelar }: Props) {
  const [editando, setEditando] = useState(faltan.length > 0);
  const [b, setB] = useState(() => aBorrador(registro));
  const [guardando, setGuardando] = useState(false);

  const r = aRegistro(b);
  const total = r.monto_total ?? sumaItems(r);
  const itemsOk = r.items.every((i) => i.nombre && i.cantidad > 0);
  const preciosOk =
    r.tipo === "pendiente" || r.monto_total != null || (r.items.length > 0 && r.items.every((i) => i.precio_unit != null));
  const listo = itemsOk && preciosOk;
  const falta = (nombre: string) => faltan.some((f) => f.toLowerCase() === nombre.trim().toLowerCase());

  const setItem = (k: number, cambio: Partial<Borrador["items"][number]>) =>
    setB({ ...b, items: b.items.map((i, j) => (j === k ? { ...i, ...cambio } : i)) });

  async function confirmar() {
    setGuardando(true);
    await onConfirmar(r);
    setGuardando(false);
  }

  if (estado !== "abierta")
    return (
      <div className="rounded-2xl border border-borde bg-panel p-4 text-suave">
        <p className="mb-1 font-semibold">{estado === "guardada" ? "✅ Anotado" : "✖️ Cancelado"}</p>
        <p>
          {ETIQUETA[r.tipo]}
          {r.marca && ` · ${r.marca}`} · {usd(total)}
        </p>
      </div>
    );

  return (
    <section aria-label="Confirmar registro" className="rounded-2xl border-2 border-acento/60 bg-panel p-4">
      <h2 className="mb-3 text-xl font-bold">¿Lo anoto?</h2>

      {editando ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-suave">Tipo</span>
            <select className={campo} value={b.tipo} onChange={(e) => setB({ ...b, tipo: e.target.value as Tipo })}>
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {ETIQUETA[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-suave">Marca o persona</span>
            <input className={campo} value={b.marca} onChange={(e) => setB({ ...b, marca: e.target.value })} />
          </label>

          {b.items.map((i, k) => {
            const resaltar = falta(i.nombre) && aNum(i.precio) == null;
            return (
              <fieldset key={k} className="rounded-xl border border-borde p-3">
                <legend className="px-1 text-suave">Concepto {b.items.length > 1 ? k + 1 : ""}</legend>
                <label className="flex flex-col gap-1">
                  <span className="sr-only">Nombre del concepto</span>
                  <input
                    className={campo}
                    value={i.nombre}
                    placeholder="¿Qué fue?"
                    onChange={(e) => setItem(k, { nombre: e.target.value })}
                  />
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-suave">Cantidad</span>
                    <input
                      className={campo}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={i.cantidad}
                      onChange={(e) => setItem(k, { cantidad: e.target.value })}
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className={resaltar ? "font-semibold text-amber-300" : "text-suave"}>
                      Precio c/u (USD){resaltar && " ← falta"}
                    </span>
                    <input
                      className={`${campo} ${resaltar ? "border-amber-400 ring-2 ring-amber-400/60" : ""}`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="any"
                      value={i.precio}
                      aria-invalid={resaltar || undefined}
                      onChange={(e) => setItem(k, { precio: e.target.value })}
                    />
                  </label>
                </div>
              </fieldset>
            );
          })}

          <label className="flex flex-col gap-1">
            <span className="text-suave">Total (USD)</span>
            <input
              className={campo}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={b.total}
              placeholder={`Vacío = suma de conceptos (${usd(sumaItems(r))})`}
              onChange={(e) => setB({ ...b, total: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-suave">¿Cuándo paga?</span>
            <input
              className={campo}
              type="date"
              value={b.fecha_pago}
              onChange={(e) => setB({ ...b, fecha_pago: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-suave">Nota</span>
            <input className={campo} value={b.nota} onChange={(e) => setB({ ...b, nota: e.target.value })} />
          </label>
        </div>
      ) : (
        <dl className="flex flex-col gap-2 text-lg">
          <div className="flex flex-wrap items-center gap-2">
            <dt className="sr-only">Tipo</dt>
            <dd>
              <ChipTipo tipo={r.tipo} />
            </dd>
            {r.marca && (
              <>
                <dt className="sr-only">Marca</dt>
                <dd className="font-semibold">{r.marca}</dd>
              </>
            )}
          </div>
          {r.items.length > 0 && (
            <>
              <dt className="sr-only">Conceptos</dt>
              <dd>
                <ul className="flex flex-col gap-1">
                  {r.items.map((i, k) => (
                    <li key={k} className="flex justify-between gap-3">
                      <span>
                        {i.cantidad} × {i.nombre}
                      </span>
                      <span className="text-suave">{i.precio_unit != null ? usd(i.precio_unit) : "sin precio"}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </>
          )}
          <div className="flex items-baseline justify-between border-t border-borde pt-2">
            <dt className="text-suave">Total</dt>
            <dd className="text-2xl font-bold text-acento">{usd(total)}</dd>
          </div>
          {r.fecha_pago && (
            <div className="flex justify-between gap-3">
              <dt className="text-suave">Paga</dt>
              <dd>{fechaBonita(r.fecha_pago)}</dd>
            </div>
          )}
          {r.nota && (
            <div>
              <dt className="sr-only">Nota</dt>
              <dd className="text-suave italic">“{r.nota}”</dd>
            </div>
          )}
        </dl>
      )}

      {!listo && (
        <p className="mt-3 text-amber-300" role="status">
          {itemsOk ? "Pon el precio o el total para poder anotarlo." : "Cada concepto necesita nombre y cantidad."}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={confirmar}
          disabled={!listo || guardando}
          className="min-h-14 rounded-xl bg-acento text-lg font-bold text-fondo disabled:opacity-40"
        >
          {guardando ? "Guardando…" : "Confirmar"}
        </button>
        <button
          type="button"
          onClick={() => setEditando(!editando)}
          disabled={guardando}
          className="min-h-14 rounded-xl border-2 border-borde bg-panel2 text-lg font-semibold"
        >
          {editando ? "Ver resumen" : "Editar"}
        </button>
      </div>
      <button
        type="button"
        onClick={onCancelar}
        disabled={guardando}
        className="mt-2 min-h-12 w-full rounded-xl text-base text-suave underline-offset-4 hover:underline"
      >
        Cancelar
      </button>
    </section>
  );
}
