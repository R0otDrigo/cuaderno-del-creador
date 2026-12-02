# Cuaderno del Creador

Libreta contable con IA para youtubers y streamers de Latinoamérica. Proyecto para Deskathon 2026.

**Demo:** LINK_DEMO

## El problema

Los creadores cobran a marcas por menciones, integraciones y reviews, pero llevan esos cobros en notas sueltas, DMs y capturas de pantalla. Se olvidan de quién les debe, cuándo vence cada pago y cuánto gastaron en equipo. El dinero se pierde por desorden, no por falta de trabajo.

## Qué hace

- **Anotar como hablas:** escribe, graba un audio o toma foto de una factura o captura. La IA extrae tipo (ingreso, me deben, cobrado, gasto, pendiente), marca, conceptos, monto y fecha de pago.
- **"¿Lo anoto?":** una tarjeta muestra lo que entendió la IA antes de guardar. Nada se guarda sin tu confirmación.
- **Precios conocidos:** si dices "una mención" sin precio, usa el último precio que registraste.
- **/hoy:** lo que entró hoy, gastos, cuánto te deben en total, los 3 que más deben y pendientes.
- **Cerrar el día:** resumen de 4-5 líneas escrito por la IA.
- **/marcas:** saldo por marca, historial y botón **Recordar pago por WhatsApp** (abre un mensaje prellenado con `wa.me`; nunca envía nada solo).

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Drizzle ORM · SQLite local / Turso en producción · OpenRouter (`google/gemini-3.5-flash-lite`) · Zod · Vercel

## Cómo funciona

```mermaid
flowchart LR
  A[Texto / audio / foto] --> B["/api/extraer"]
  B --> C[OpenRouter<br/>Gemini 3.5 Flash Lite]
  C --> D{Validación Zod}
  D -- falla --> C
  D -- ok --> E[Precios conocidos]
  E --> F[Tarjeta ¿Lo anoto?]
  F -- confirmar --> G["/api/movimientos"]
  G --> H[(Turso / SQLite)]
  H --> I["/hoy y /marcas"]
```

Si la respuesta del modelo no pasa la validación Zod, se reintenta una vez.

## Correrlo local

Requisitos: Node 20+ y una llave de [OpenRouter](https://openrouter.ai/keys).

```bash
npm i
cp .env.example .env.local   # pon tu OPENROUTER_API_KEY
npm run db:push              # crea las tablas en local.db
npm run seed                 # datos demo (marcas ficticias)
npm run dev                  # http://localhost:3000
```

`npm run seed` borra todo y vuelve a cargar los datos demo. `npm test` corre las pruebas de `src/lib`.

## Deploy (Vercel + Turso)

El disco de Vercel es efímero, así que en producción la base vive en [Turso](https://turso.tech).

1. Crea la base y un token:
   ```bash
   turso db create cuaderno
   turso db show cuaderno --url        # TURSO_DATABASE_URL
   turso db tokens create cuaderno     # TURSO_AUTH_TOKEN
   ```
2. Crea las tablas y carga los datos demo en Turso:
   ```bash
   TURSO_DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... npm run db:push
   TURSO_DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... npm run seed
   ```
3. En [vercel.com/new](https://vercel.com/new) importa el repo (framework: Next.js, sin cambios).
4. Agrega las variables de entorno: `OPENROUTER_API_KEY`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` y, si quieres otro modelo, `OPENROUTER_MODEL`.
5. Deploy. Cambia `LINK_DEMO` arriba por la URL.

## Origen

Nació como cuaderno de fiado para tienditas de barrio. El motor es el mismo: anotar en lenguaje natural, confirmar y saber quién te debe.
