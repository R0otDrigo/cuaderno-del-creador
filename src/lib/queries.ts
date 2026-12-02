import { desc, eq, like, sql } from "drizzle-orm";
import { db, schema } from "./db";
import type { MarcaSaldo, Movimiento, Registro, ResumenHoy } from "./types";

const { marcas, conceptos, movimientos } = schema;
const TZ = "America/Mexico_City"; // Guadalajara

// "yyyy-mm-dd HH:MM" en hora local de Guadalajara (sv-SE da ese formato).
export const ahora = (d = new Date()) =>
  d.toLocaleString("sv-SE", { timeZone: TZ }).slice(0, 16);
export const hoy = () => ahora().slice(0, 10);

// Para comparar nombres: sin mayúsculas, acentos ni espacios extra ("CAFE volcán " == "Café Volcán").
const clave = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export const totalDe = (r: Registro) =>
  r.monto_total ?? r.items.reduce((s, i) => s + i.cantidad * (i.precio_unit ?? 0), 0);

// Rellena precios faltantes con el último precio conocido. Devuelve lo que aún falta preguntar.
export function completarPrecios(r: Registro, precios: Record<string, number>) {
  const items = r.items.map((i) =>
    i.precio_unit != null ? i : { ...i, precio_unit: precioDe(precios, i.nombre) },
  );
  const necesitaPrecio = r.tipo !== "pendiente" && r.monto_total == null;
  const faltan = necesitaPrecio ? items.filter((i) => i.precio_unit == null).map((i) => i.nombre) : [];
  return { registro: { ...r, items }, faltan };
}

const precioDe = (precios: Record<string, number>, nombre: string) => {
  const k = nombre.trim().toLowerCase();
  return Object.hasOwn(precios, k) ? precios[k] : null; // hasOwn: "constructor" no es un precio
};

export async function preciosConocidos() {
  const rows = await db.select().from(conceptos);
  return Object.fromEntries(rows.map((c) => [c.nombre, c.precio]));
}

export async function guardarRegistro(r: Registro) {
  let marcaId: number | null = null;
  const nombre = r.marca?.trim();
  if (nombre) {
    // En JS y no con lower() de SQLite, que no baja mayúsculas acentuadas ("CAFÉ").
    // shortcut: trae todas las marcas, bien para un creador con decenas; con miles, guardar una columna clave.
    const m = (await db.select().from(marcas)).find((x) => clave(x.nombre) === clave(nombre));
    marcaId = m?.id ?? (await db.insert(marcas).values({ nombre }).returning())[0].id;
  }
  // Un cobro puede ser parcial: no es el precio del concepto.
  if (r.tipo !== "pendiente" && r.tipo !== "cobrado") {
    for (const i of r.items) {
      if (i.precio_unit == null) continue;
      await db
        .insert(conceptos)
        .values({ nombre: i.nombre.trim().toLowerCase(), precio: i.precio_unit })
        .onConflictDoUpdate({ target: conceptos.nombre, set: { precio: i.precio_unit } });
    }
  }
  const [row] = await db
    .insert(movimientos)
    .values({
      tipo: r.tipo,
      marcaId,
      items: r.items,
      montoTotal: totalDe(r),
      fecha: ahora(),
      fechaPago: r.fecha_pago ?? null,
      nota: r.nota ?? null,
    })
    .returning({ id: movimientos.id });
  return row.id;
}

const saldo = sql<number>`coalesce(sum(case ${movimientos.tipo}
  when 'me_deben' then ${movimientos.montoTotal}
  when 'cobrado' then -${movimientos.montoTotal} else 0 end), 0)`;

export async function marcasConSaldo(): Promise<MarcaSaldo[]> {
  return db
    .select({ id: marcas.id, nombre: marcas.nombre, telefono: marcas.telefono, saldo })
    .from(marcas)
    .leftJoin(movimientos, eq(movimientos.marcaId, marcas.id))
    .groupBy(marcas.id)
    .orderBy(desc(saldo));
}

const movSelect = {
  id: movimientos.id,
  tipo: movimientos.tipo,
  marca: marcas.nombre,
  items: movimientos.items,
  monto_total: movimientos.montoTotal,
  fecha: movimientos.fecha,
  fecha_pago: movimientos.fechaPago,
  nota: movimientos.nota,
};

export async function movimientosDe(marcaId: number): Promise<Movimiento[]> {
  return db
    .select(movSelect)
    .from(movimientos)
    .leftJoin(marcas, eq(movimientos.marcaId, marcas.id))
    .where(eq(movimientos.marcaId, marcaId))
    .orderBy(desc(movimientos.fecha));
}

export async function movimientosDeHoy(): Promise<Movimiento[]> {
  return db
    .select(movSelect)
    .from(movimientos)
    .leftJoin(marcas, eq(movimientos.marcaId, marcas.id))
    .where(like(movimientos.fecha, `${hoy()}%`))
    .orderBy(desc(movimientos.fecha));
}

export async function resumenHoy(): Promise<ResumenHoy> {
  const [deHoy, saldos, pendientes] = await Promise.all([
    movimientosDeHoy(),
    marcasConSaldo(),
    db
      .select(movSelect)
      .from(movimientos)
      .leftJoin(marcas, eq(movimientos.marcaId, marcas.id))
      .where(eq(movimientos.tipo, "pendiente"))
      .orderBy(desc(movimientos.fecha))
      .limit(6),
  ]);
  const suma = (t: string) =>
    deHoy.filter((m) => m.tipo === t).reduce((s, m) => s + m.monto_total, 0);
  const deudores = saldos.filter((m) => m.saldo > 0);
  return {
    ingresosHoy: suma("ingreso") + suma("cobrado"),
    gastosHoy: suma("gasto"),
    porCobrar: deudores.reduce((s, m) => s + m.saldo, 0),
    topDeudores: deudores.slice(0, 3),
    pendientes,
  };
}

export const usd = (n: number) =>
  n.toLocaleString("es-MX", { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
