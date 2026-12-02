"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import TarjetaConfirmacion from "@/components/TarjetaConfirmacion";
import { aWav, reducirFoto } from "@/components/medios";
import type { ExtraerResp, GuardarResp, Registro } from "@/lib/types";

type Msg =
  | { id: number; de: "bot"; texto: string; cargando?: boolean; linkHoy?: boolean }
  | { id: number; de: "yo"; texto: string; foto?: string }
  | { id: number; de: "tarjeta"; registro: Registro; faltan: string[]; estado: "abierta" | "guardada" | "cancelada" };
type NuevoMsg = Msg extends infer M ? (M extends Msg ? Omit<M, "id"> : never) : never;

const EJEMPLOS = [
  "Café Volcán me debe 150 de la mención, paga el viernes",
  "Me cayeron 80 de donaciones en el stream de hoy",
  "Gasté 45 en un micrófono nuevo",
];
const MAX_SEG = 60;
const lista = (xs: string[]) => new Intl.ListFormat("es", { type: "disjunction" }).format(xs);
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function Anotar() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [grabando, setGrabando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const sig = useRef(0);
  const rec = useRef<MediaRecorder | null>(null);
  const cancelado = useRef(false);
  const entrada = useRef<HTMLTextAreaElement>(null);
  const fin = useRef<HTMLDivElement>(null);

  useEffect(() => fin.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [msgs]);
  // Si se sale de la página grabando, soltamos el micrófono.
  useEffect(
    () => () => {
      cancelado.current = true;
      if (rec.current?.state === "recording") rec.current.stop();
    },
    [],
  );

  function agregar(m: NuevoMsg) {
    const id = ++sig.current;
    setMsgs((xs) => [...xs, { ...m, id } as Msg]);
    return id;
  }
  const cambiar = (id: number, cambio: Partial<Msg>) =>
    setMsgs((xs) => xs.map((x) => (x.id === id ? ({ ...x, ...cambio } as Msg) : x)));
  const quitar = (id: number) => setMsgs((xs) => xs.filter((x) => x.id !== id));
  const bot = (t: string) => agregar({ de: "bot", texto: t });

  async function enviar(datos: { texto?: string; audio?: Blob; foto?: Blob }, yoId: number) {
    setOcupado(true);
    const carga = agregar({ de: "bot", texto: "Anotando…", cargando: true });
    let r: ExtraerResp;
    try {
      let body: BodyInit;
      const headers: HeadersInit = {};
      if (datos.audio || datos.foto) {
        const fd = new FormData();
        if (datos.texto) fd.append("texto", datos.texto);
        if (datos.audio) fd.append("audio", datos.audio, "nota.wav");
        if (datos.foto) fd.append("foto", datos.foto, "foto.jpg");
        body = fd;
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify({ texto: datos.texto });
      }
      r = await (await fetch("/api/extraer", { method: "POST", headers, body })).json();
    } catch {
      r = { ok: false, mensaje: "No me pude conectar. Revisa tu internet e intenta de nuevo." };
    }
    quitar(carga);
    setOcupado(false);
    if (!r.ok) return bot(r.mensaje);
    if (r.transcripcion) cambiar(yoId, { texto: `🎤 ${r.transcripcion}` });
    if (r.faltanPrecios.length) bot(`No sé cuánto cobras por ${lista(r.faltanPrecios)}, ¿cuánto fue?`);
    agregar({ de: "tarjeta", registro: r.registro, faltan: r.faltanPrecios, estado: "abierta" });
  }

  function mandarTexto() {
    const t = texto.trim();
    if (!t || ocupado) return;
    setTexto("");
    enviar({ texto: t }, agregar({ de: "yo", texto: t }));
  }

  async function guardar(id: number, registro: Registro) {
    let r: GuardarResp;
    try {
      r = await (
        await fetch("/api/movimientos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(registro),
        })
      ).json();
    } catch {
      r = { ok: false, mensaje: "No me pude conectar para guardarlo. Intenta de nuevo." };
    }
    if (!r.ok) return void bot(r.mensaje);
    cambiar(id, { registro, estado: "guardada" });
    agregar({ de: "bot", texto: "Listo, anotado ✅", linkHoy: true });
  }

  async function alElegirFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    let foto: Blob;
    try {
      foto = await reducirFoto(f);
    } catch {
      return void bot("No pude abrir esa foto. ¿Intentas con otra?");
    }
    const t = texto.trim();
    setTexto("");
    // shortcut: el object URL no se libera; son pocas fotos por sesión.
    enviar({ texto: t || undefined, foto }, agregar({ de: "yo", texto: t, foto: URL.createObjectURL(foto) }));
  }

  async function grabar() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
      return void bot("Tu navegador no me deja grabar audio aquí. Mejor escríbeme o mándame una foto 🙂");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const negado = err instanceof DOMException && err.name === "NotAllowedError";
      return void bot(
        negado
          ? "Necesito permiso para usar tu micrófono. Actívalo en la configuración del navegador (el candadito junto a la dirección) y vuelve a intentar."
          : "No encontré un micrófono que funcione. Mejor escríbeme 🙂",
      );
    }
    const r = new MediaRecorder(stream);
    const trozos: Blob[] = [];
    let s = 0;
    const timer = window.setInterval(() => {
      setSegundos(++s);
      if (s >= MAX_SEG && r.state === "recording") r.stop();
    }, 1000);
    r.ondataavailable = (e) => trozos.push(e.data);
    r.onstop = async () => {
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      rec.current = null;
      setGrabando(false);
      if (cancelado.current) return;
      const yo = agregar({ de: "yo", texto: "🎤 Nota de voz" });
      try {
        enviar({ audio: await aWav(new Blob(trozos, { type: r.mimeType })) }, yo);
      } catch {
        bot("No pude procesar el audio. ¿Lo intentas otra vez o me lo escribes?");
      }
    };
    cancelado.current = false;
    rec.current = r;
    setSegundos(0);
    setGrabando(true);
    r.start();
  }

  function parar(cancelar: boolean) {
    cancelado.current = cancelar;
    if (rec.current?.state === "recording") rec.current.stop();
  }

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="sr-only">Anotar</h1>
      <div role="log" aria-live="polite" aria-label="Conversación" className="flex flex-1 flex-col gap-3 pb-4">
        <Burbuja de="bot">
          <p>¡Hola! 👋 Cuéntame qué pasó y yo lo anoto. Puedes escribirme, mandarme un audio o una foto del ticket.</p>
          <p className="mt-2 text-suave">Por ejemplo, toca uno:</p>
          <div className="mt-2 flex flex-col gap-2">
            {EJEMPLOS.map((ej) => (
              <button
                key={ej}
                type="button"
                onClick={() => {
                  setTexto(ej);
                  entrada.current?.focus();
                }}
                className="min-h-12 rounded-xl border border-borde bg-fondo px-3 py-2 text-left hover:border-acento"
              >
                “{ej}”
              </button>
            ))}
          </div>
        </Burbuja>

        {msgs.map((m) =>
          m.de === "tarjeta" ? (
            <TarjetaConfirmacion
              key={m.id}
              registro={m.registro}
              faltan={m.faltan}
              estado={m.estado}
              onConfirmar={(r) => guardar(m.id, r)}
              onCancelar={() => {
                cambiar(m.id, { estado: "cancelada" });
                bot("Va, no lo anoto. 👌");
              }}
            />
          ) : m.de === "yo" ? (
            <Burbuja key={m.id} de="yo">
              {m.foto && (
                // eslint-disable-next-line @next/next/no-img-element -- blob: local, next/image no aplica
                <img src={m.foto} alt="Foto que mandaste" className="mb-2 max-h-56 rounded-xl" />
              )}
              {m.texto && <p className="whitespace-pre-wrap">{m.texto}</p>}
            </Burbuja>
          ) : (
            <Burbuja key={m.id} de="bot">
              <p className={m.cargando ? "animate-pulse text-suave" : ""}>{m.texto}</p>
              {m.linkHoy && (
                <Link href="/hoy" className="mt-2 inline-block font-semibold text-acento underline underline-offset-4">
                  Ver cómo va el día →
                </Link>
              )}
            </Burbuja>
          ),
        )}
        <div ref={fin} />
      </div>

      <div className="sticky bottom-18 -mx-4 border-t border-borde bg-fondo/95 px-4 py-3 backdrop-blur">
        {grabando ? (
          <div className="flex items-center gap-3">
            <p className="flex-1 text-lg" aria-live="polite">
              <span aria-hidden className="mr-2 inline-block size-3 animate-pulse rounded-full bg-rose-500" />
              Grabando {reloj(segundos)} <span className="text-suave">/ {reloj(MAX_SEG)}</span>
            </p>
            <button
              type="button"
              onClick={() => parar(true)}
              className="min-h-14 rounded-xl px-3 text-suave underline-offset-4 hover:underline"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => parar(false)}
              className="min-h-14 rounded-xl bg-rose-500 px-5 text-lg font-bold text-white"
            >
              ■ Listo
            </button>
          </div>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              mandarTexto();
            }}
          >
            <label className="flex-1">
              <span className="sr-only">Escribe qué pasó</span>
              <textarea
                ref={entrada}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    mandarTexto();
                  }
                }}
                rows={1}
                placeholder="Escribe qué pasó…"
                className="block max-h-40 min-h-14 w-full resize-none rounded-xl border border-borde bg-panel px-3 py-3 text-lg placeholder:text-suave/70 field-sizing-content"
              />
            </label>
            <label
              className={`grid size-14 shrink-0 place-items-center rounded-xl border border-borde bg-panel text-2xl focus-within:ring-3 focus-within:ring-acento ${ocupado ? "opacity-40" : "cursor-pointer"}`}
              title="Mandar foto"
            >
              <span aria-hidden>📷</span>
              <span className="sr-only">Mandar foto del ticket</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                disabled={ocupado}
                onChange={alElegirFoto}
              />
            </label>
            {texto.trim() ? (
              <button
                type="submit"
                disabled={ocupado}
                className="grid size-14 shrink-0 place-items-center rounded-xl bg-acento text-2xl font-bold text-fondo disabled:opacity-40"
                aria-label="Enviar"
              >
                ➤
              </button>
            ) : (
              <button
                type="button"
                onClick={grabar}
                disabled={ocupado}
                className="grid size-14 shrink-0 place-items-center rounded-xl bg-acento text-2xl text-fondo disabled:opacity-40"
                aria-label="Grabar nota de voz"
              >
                🎤
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

function Burbuja({ de, children }: { de: "bot" | "yo"; children: React.ReactNode }) {
  return (
    <div
      className={`max-w-[88%] rounded-2xl px-4 py-3 text-lg ${
        de === "yo" ? "self-end rounded-br-sm bg-acento text-fondo" : "self-start rounded-bl-sm bg-panel"
      }`}
    >
      {children}
    </div>
  );
}
