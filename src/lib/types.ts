import { z } from "zod";

// Contrato compartido. El esquema Zod es la única fuente de verdad: valida al LLM y tipa todo.
export const TIPOS = ["ingreso", "me_deben", "cobrado", "gasto", "pendiente"] as const;
export type Tipo = (typeof TIPOS)[number];

export const ETIQUETA: Record<Tipo, string> = {
  ingreso: "Ingreso",
  me_deben: "Me deben",
  cobrado: "Cobrado",
  gasto: "Gasto",
  pendiente: "Pendiente",
};

export const ItemSchema = z.object({
  nombre: z.string().min(1),
  cantidad: z.number().positive(),
  precio_unit: z.number().nonnegative().nullish(),
});

export const RegistroSchema = z.object({
  tipo: z.enum(TIPOS),
  marca: z.string().nullish(), // marca, sponsor, fan o proveedor
  items: z.array(ItemSchema),
  monto_total: z.number().nonnegative().nullish(),
  fecha_pago: z.string().nullish(), // yyyy-mm-dd
  nota: z.string().nullish(),
});

export type Item = z.infer<typeof ItemSchema>;
export type Registro = z.infer<typeof RegistroSchema>;

// POST /api/extraer  (JSON {texto} o multipart con "audio" | "foto")
export type ExtraerResp =
  | { ok: true; registro: Registro; transcripcion?: string; faltanPrecios: string[] }
  | { ok: false; mensaje: string };

// POST /api/movimientos  body: Registro
export type GuardarResp = { ok: true; id: number } | { ok: false; mensaje: string };

// POST /api/cierre
export type CierreResp = { ok: true; resumen: string } | { ok: false; mensaje: string };

export type MarcaSaldo = { id: number; nombre: string; telefono: string | null; saldo: number };

export type Movimiento = {
  id: number;
  tipo: Tipo;
  marca: string | null;
  items: Item[];
  monto_total: number;
  fecha: string;
  fecha_pago: string | null;
  nota: string | null;
};

export type ResumenHoy = {
  ingresosHoy: number;
  gastosHoy: number;
  porCobrar: number;
  topDeudores: MarcaSaldo[];
  pendientes: Movimiento[];
};
