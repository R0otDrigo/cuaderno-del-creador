"use client";

import { useState } from "react";
import type { CierreResp } from "@/lib/types";

export default function BotonCierre() {
  const [cargando, setCargando] = useState(false);
  const [r, setR] = useState<CierreResp | null>(null);

  async function cerrar() {
    setCargando(true);
    try {
      setR(await (await fetch("/api/cierre", { method: "POST" })).json());
    } catch {
      setR({ ok: false, mensaje: "No me pude conectar. Revisa tu internet e intenta de nuevo." });
    }
    setCargando(false);
  }

  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      <button
        type="button"
        onClick={cerrar}
        disabled={cargando}
        className="min-h-14 w-full rounded-2xl bg-acento text-xl font-bold text-fondo disabled:opacity-60"
      >
        {cargando ? "Haciendo tu resumen…" : r?.ok ? "Volver a resumir" : "🌙 Cerrar el día"}
      </button>
      {r && !r.ok && <p className="rounded-2xl bg-rose-500/15 p-4 text-rose-200">{r.mensaje}</p>}
      {r?.ok && (
        <div className="rounded-2xl border-2 border-acento/60 bg-panel p-4">
          <h2 className="mb-2 text-xl font-bold">Así cerró tu día</h2>
          <p className="whitespace-pre-line text-lg leading-relaxed">{r.resumen}</p>
        </div>
      )}
    </div>
  );
}
