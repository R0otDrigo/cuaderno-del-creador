import { z } from "zod";
import { RegistroSchema, type Registro } from "./types";

// gemini-2.5-flash ya no está en OpenRouter; 3.5-flash-lite acepta texto+imagen+audio y response_format, y es rápido/barato.
const MODEL = process.env.OPENROUTER_MODEL ?? "google/gemini-3.5-flash-lite";
const BASE_URL = process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";

type Parte =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "input_audio"; input_audio: { data: string; format: string } };
type Mensaje = { role: "system" | "user" | "assistant"; content: string | Parte[] };

export class ErrorAmable extends Error {}

async function chat(messages: Mensaje[], json: boolean): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new ErrorAmable("Falta configurar la clave de la IA en el servidor.");
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.2,
      ...(json && { response_format: { type: "json_object" } }),
    }),
  });
  if (!res.ok) {
    console.error("OpenRouter", res.status, await res.text());
    throw new ErrorAmable("La IA no respondió. Intenta de nuevo en unos segundos.");
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

const SalidaSchema = RegistroSchema.extend({ transcripcion: z.string().nullish() });

const sistema = (hoy: string, conceptos: string[]) => `Eres el asistente contable de un youtuber/streamer latino.
Convierte lo que dice (texto, audio o foto de factura/captura) en UN registro JSON:
{"tipo": "ingreso"|"me_deben"|"cobrado"|"gasto"|"pendiente",
 "marca": string|null,           // marca, sponsor, fan o tienda involucrada
 "items": [{"nombre": string, "cantidad": number, "precio_unit": number|null}],
 "monto_total": number|null,     // en dólares, solo si lo dice o aparece en la factura
 "fecha_pago": "yyyy-mm-dd"|null, // cuándo promete pagar
 "nota": string|null,
 "transcripcion": string|null}   // solo si la entrada fue audio: lo que dijo, literal
Reglas:
- "ingreso": le pagaron al momento (donación, membresías, sponsor pagado, venta de merch).
- "me_deben": trabajo hecho o acordado que aún no le pagan ("me debe", "paga el 15", "quedó a deber").
- "cobrado": una marca le pagó una deuda anterior ("ya me pagó", "me transfirió").
- "gasto": compró algo (equipo, software, editor, internet).
- "pendiente": algo por hacer o comprar, sin dinero de por medio ("falta grabar", "tengo que entregar").
- Hoy es ${hoy}. Convierte fechas relativas ("el viernes", "el 15") a yyyy-mm-dd.
- No inventes precios: si no se dicen, deja precio_unit en null.
- Si un concepto se parece a uno conocido, usa exactamente ese nombre. Conocidos: ${conceptos.join(", ") || "ninguno"}.
- Si la entrada no describe ningún movimiento, responde {"duda": "<pregunta corta y amable>"}.
Responde solo con el JSON.`;

export type Entrada = { texto?: string; audio?: { base64: string; format: string }; foto?: { dataUrl: string } };

export async function extraer(entrada: Entrada, hoy: string, conceptos: string[]) {
  const partes: Parte[] = [];
  if (entrada.texto) partes.push({ type: "text", text: entrada.texto });
  if (entrada.audio) partes.push({ type: "input_audio", input_audio: { data: entrada.audio.base64, format: entrada.audio.format } });
  if (entrada.foto) partes.push({ type: "image_url", image_url: { url: entrada.foto.dataUrl } });
  if (!partes.length) throw new ErrorAmable("Escribe, graba o sube una foto.");

  const messages: Mensaje[] = [
    { role: "system", content: sistema(hoy, conceptos) },
    { role: "user", content: partes },
  ];
  // Un intento + un reintento con el error de validación en el prompt.
  for (let intento = 0; intento < 2; intento++) {
    const crudo = await chat(messages, true);
    try {
      const json = JSON.parse(crudo.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
      if (typeof json?.duda === "string") throw new ErrorAmable(json.duda);
      // Sin z.union: su error ("Invalid input") no le dice al modelo qué corregir.
      const { transcripcion, ...registro } = SalidaSchema.parse(json);
      return { registro: registro satisfies Registro, transcripcion: transcripcion ?? undefined };
    } catch (e) {
      if (e instanceof ErrorAmable) throw e;
      messages.push(
        { role: "assistant", content: crudo },
        { role: "user", content: `Ese JSON no es válido: ${(e instanceof z.ZodError ? z.prettifyError(e) : String(e)).slice(0, 500)}. Devuelve solo el JSON corregido.` },
      );
    }
  }
  throw new ErrorAmable("No entendí bien. ¿Me lo dices de otra forma?");
}

export async function resumirCierre(datos: string) {
  return chat(
    [
      {
        role: "system",
        content:
          "Eres el asistente de un streamer latino. Escribe el cierre del día en 4-5 líneas cortas, en español sencillo y cercano, sin markdown ni viñetas: cuánto entró, cuánto se gastó, quién le debe (y si alguna fecha de pago está cerca) y un consejo concreto para mañana. Usa dólares.",
      },
      { role: "user", content: datos },
    ],
    false,
  );
}
