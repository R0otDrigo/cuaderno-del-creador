import { test } from "node:test";
import assert from "node:assert/strict";
import { completarPrecios, totalDe } from "./queries";
import type { Registro } from "./types";

const precios = { "mención en stream": 150, thumbnail: 15 };
const reg = (r: Partial<Registro>): Registro => ({ tipo: "me_deben", marca: null, items: [], ...r });

test("rellena precios conocidos sin importar mayúsculas y espacios", () => {
  const { registro, faltan } = completarPrecios(
    reg({ items: [{ nombre: " Mención en Stream", cantidad: 2, precio_unit: null }, { nombre: "thumbnail", cantidad: 1 }] }),
    precios,
  );
  assert.deepEqual(registro.items.map((i) => i.precio_unit), [150, 15]);
  assert.deepEqual(faltan, []);
  assert.equal(totalDe(registro), 315);
});

test("no pisa un precio dicho y reporta los que faltan", () => {
  const { registro, faltan } = completarPrecios(
    reg({ items: [{ nombre: "thumbnail", cantidad: 1, precio_unit: 20 }, { nombre: "constructor", cantidad: 1 }] }),
    precios,
  );
  assert.equal(registro.items[0].precio_unit, 20);
  assert.equal(registro.items[1].precio_unit, null);
  assert.deepEqual(faltan, ["constructor"]);
});

test("con monto_total o tipo pendiente no hace falta precio", () => {
  const items = [{ nombre: "algo nuevo", cantidad: 1 }];
  assert.deepEqual(completarPrecios(reg({ items, monto_total: 99 }), precios).faltan, []);
  assert.deepEqual(completarPrecios(reg({ tipo: "pendiente", items }), precios).faltan, []);
});

test("totalDe: monto_total manda; si no, suma cantidad × precio (null = 0)", () => {
  const items = [{ nombre: "a", cantidad: 3, precio_unit: 10 }, { nombre: "b", cantidad: 1, precio_unit: null }];
  assert.equal(totalDe(reg({ items })), 30);
  assert.equal(totalDe(reg({ items, monto_total: 0 })), 0);
});
