import { sqliteTable, integer, text, real } from "drizzle-orm/sqlite-core";
import type { Item, Tipo } from "../types";

export const marcas = sqliteTable("marcas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nombre: text("nombre").notNull().unique(),
  telefono: text("telefono"),
});

// Último precio conocido de cada concepto.
export const conceptos = sqliteTable("conceptos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nombre: text("nombre").notNull().unique(), // guardado en minúsculas
  precio: real("precio").notNull(),
});

export const movimientos = sqliteTable("movimientos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tipo: text("tipo").$type<Tipo>().notNull(),
  marcaId: integer("marca_id").references(() => marcas.id),
  items: text("items", { mode: "json" }).$type<Item[]>().notNull(),
  montoTotal: real("monto_total").notNull().default(0),
  fecha: text("fecha").notNull(), // "yyyy-mm-dd HH:MM" hora de Guadalajara
  fechaPago: text("fecha_pago"),
  nota: text("nota"),
});
