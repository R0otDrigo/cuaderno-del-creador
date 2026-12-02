import { ErrorAmable, extraer, type Entrada } from "@/lib/ai";
import { completarPrecios, hoy, preciosConocidos } from "@/lib/queries";
import type { ExtraerResp } from "@/lib/types";

export const maxDuration = 60;

const base64 = async (f: File) => Buffer.from(await f.arrayBuffer()).toString("base64");

export async function POST(req: Request) {
  try {
    const entrada: Entrada = {};
    if (req.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await req.formData();
      const texto = form.get("texto");
      const audio = form.get("audio");
      const foto = form.get("foto");
      if (typeof texto === "string" && texto.trim()) entrada.texto = texto.trim().slice(0, 2000);
      if (audio instanceof File) entrada.audio = { base64: await base64(audio), format: "wav" };
      if (foto instanceof File)
        entrada.foto = { dataUrl: `data:${foto.type || "image/jpeg"};base64,${await base64(foto)}` };
    } else {
      const { texto } = await req.json();
      if (typeof texto === "string" && texto.trim()) entrada.texto = texto.trim().slice(0, 2000);
    }
    const precios = await preciosConocidos();
    const { registro, transcripcion } = await extraer(entrada, hoy(), Object.keys(precios));
    const { registro: completo, faltan } = completarPrecios(registro, precios);
    return Response.json({ ok: true, registro: completo, transcripcion, faltanPrecios: faltan } satisfies ExtraerResp);
  } catch (e) {
    console.error(e);
    const mensaje = e instanceof ErrorAmable ? e.message : "Algo salió mal. Intenta de nuevo.";
    return Response.json({ ok: false, mensaje } satisfies ExtraerResp);
  }
}
