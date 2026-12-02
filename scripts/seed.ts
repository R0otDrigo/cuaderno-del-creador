// Borra todo y carga datos demo: 8 marcas ficticias, 23 conceptos con precio, 1 semana de movimientos.
import { db, schema } from "../src/lib/db";
import { ahora } from "../src/lib/queries";
import type { Item, Tipo } from "../src/lib/types";

const { marcas, conceptos, movimientos } = schema;

const MARCAS = [
  ["Teclados Kairo", "5213310000001"],
  ["Café Volcán", "5213310000002"],
  ["NubeVPN", "5213310000003"],
  ["Audífonos Zumba", "5213310000004"],
  ["Energía Rayo", "5213310000005"],
  ["Sillas Trono", "5213310000006"],
  ["Pixel Store", "5213310000007"],
  ["Tienda Merch Propia", null],
] as const;

const CONCEPTOS: [string, number][] = [
  ["integración en video", 400], ["mención en stream", 150], ["short patrocinado", 120],
  ["post en instagram", 90], ["review de producto", 350], ["código de descuento", 60],
  ["stream patrocinado", 500], ["donación", 0], ["membresías del mes", 0],
  ["playera merch", 18], ["taza merch", 12], ["sticker pack", 5],
  ["editor de video", 80], ["thumbnail", 15], ["licencia adobe", 55],
  ["música sin copyright", 15], ["internet fibra", 40], ["luz led", 35],
  ["micrófono", 130], ["webcam", 90], ["capturadora", 160],
  ["brazo para micrófono", 25], ["tarjeta sd", 20], ["hosting web", 10], ["moderador", 50],
];

const p = Object.fromEntries(CONCEPTOS);
const it = (nombre: string, cantidad = 1, precio: number | null = p[nombre]): Item => ({ nombre, cantidad, precio_unit: precio });

// [días atrás, hora, tipo, marca, items, fecha_pago?, nota?]
type Fila = [number, string, Tipo, string | null, Item[], string?, string?];
const enDias = (n: number) => ahora(new Date(Date.now() + n * 864e5)).slice(0, 10);

const FILAS: Fila[] = [
  [6, "11:20", "me_deben", "Teclados Kairo", [it("integración en video")], enDias(2)],
  [6, "20:10", "ingreso", null, [it("donación", 1, 45)], undefined, "donaciones del stream"],
  [6, "21:30", "gasto", null, [it("editor de video")]],
  [5, "10:00", "ingreso", "Café Volcán", [it("mención en stream", 2)]],
  [5, "18:45", "gasto", null, [it("licencia adobe")]],
  [5, "22:00", "ingreso", "Tienda Merch Propia", [it("playera merch", 6), it("taza merch", 4)]],
  [4, "12:30", "me_deben", "NubeVPN", [it("stream patrocinado")], enDias(5)],
  [4, "16:00", "pendiente", "NubeVPN", [it("subir video de review", 1, null)], undefined, "entregar antes del jueves"],
  [4, "21:15", "ingreso", null, [it("membresías del mes", 1, 210)]],
  [3, "09:40", "me_deben", "Audífonos Zumba", [it("review de producto")], enDias(-1), "ya se pasó la fecha"],
  [3, "13:00", "cobrado", "Teclados Kairo", [it("integración en video", 1, 200)], undefined, "primer pago"],
  [3, "19:20", "gasto", null, [it("micrófono")]],
  [2, "11:10", "me_deben", "Energía Rayo", [it("short patrocinado", 3)], enDias(7)],
  [2, "17:30", "ingreso", "Sillas Trono", [it("post en instagram"), it("código de descuento")]],
  [2, "20:50", "ingreso", null, [it("donación", 1, 62)]],
  [2, "23:00", "pendiente", null, [it("comprar capturadora", 1, null)]],
  [1, "10:30", "gasto", null, [it("internet fibra"), it("thumbnail", 3)]],
  [1, "15:15", "me_deben", "Pixel Store", [it("mención en stream", 2)], enDias(3)],
  [1, "21:40", "ingreso", "Tienda Merch Propia", [it("sticker pack", 15), it("playera merch", 3)]],
  [1, "22:30", "cobrado", "Café Volcán", [it("mención en stream", 1, 150)]],
  [0, "09:15", "ingreso", null, [it("donación", 1, 38)], undefined, "stream de la mañana"],
  [0, "11:00", "gasto", null, [it("moderador")]],
  [0, "12:20", "me_deben", "Café Volcán", [it("mención en stream")], enDias(4)],
  [0, "13:05", "pendiente", "Energía Rayo", [it("grabar short #2", 1, null)]],
];

async function main() {
  await db.delete(movimientos);
  await db.delete(conceptos);
  await db.delete(marcas);
  const ids = Object.fromEntries(
    (await db.insert(marcas).values(MARCAS.map(([nombre, telefono]) => ({ nombre, telefono }))).returning()).map(
      (m) => [m.nombre, m.id],
    ),
  );
  // donación y membresías no tienen precio fijo: no se guardan como concepto.
  const conPrecio = CONCEPTOS.filter(([, precio]) => precio > 0);
  await db.insert(conceptos).values(conPrecio.map(([nombre, precio]) => ({ nombre, precio })));
  await db.insert(movimientos).values(
    FILAS.map(([dias, hora, tipo, marca, items, fechaPago, nota]) => ({
      tipo,
      marcaId: marca ? ids[marca] : null,
      items,
      montoTotal: items.reduce((s, i) => s + i.cantidad * (i.precio_unit ?? 0), 0),
      fecha: `${enDias(-dias)} ${hora}`,
      fechaPago: fechaPago ?? null,
      nota: nota ?? null,
    })),
  );
  console.log(`Seed listo: ${MARCAS.length} marcas, ${conPrecio.length} conceptos, ${FILAS.length} movimientos.`);
}

main();
