# Guion del video (3:00)

Cuaderno del Creador, Deskathon 2026. Grabación de pantalla del celular con voz en off.

## Antes de grabar

- [ ] `npm run seed` justo antes (las fechas se calculan desde hoy; Audífonos Zumba debe salir vencida).
- [ ] Foto de una factura de un micrófono lista en la galería del celular.
- [ ] Permiso de micrófono ya concedido en el navegador del celular (que no salga el popup en cámara).
- [ ] Permiso de cámara/galería concedido.
- [ ] WhatsApp instalado en el celular para que abra el `wa.me`.
- [ ] Grabación de pantalla del celular activada, notificaciones en "No molestar".
- [ ] Hacer una pasada completa de prueba y volver a correr `npm run seed`.
- [ ] Diagrama del README abierto (captura o render de mermaid) para el segmento 2:15.

## 0:00 – 0:20 · El problema

| Pantalla | Voz en off |
|---|---|
| Collage rápido: app de notas con montos sueltos, DMs con marcas, capturas de transferencias. | "Si eres creador, tus cobros viven en notas sueltas, en DMs con marcas y en capturas de pantalla. Una marca dice 'te pago el viernes'… y el viernes nadie se acuerda. Ni tú." |

## 0:20 – 2:15 · Demo en vivo

**0:20 – 0:50 · Audio**

| Pantalla | Voz en off |
|---|---|
| Abrir la app, tocar el micrófono y decir: *"Café Volcán me debe 150 de la mención de hoy, paga el viernes."* | "Esto es Cuaderno del Creador. Le hablo como le hablaría a un asistente." |
| Aparece la tarjeta **¿Lo anoto?**: me deben, Café Volcán, mención en stream, $150, fecha de pago viernes. | "La IA entiende que es una deuda, de qué marca, por qué concepto, cuánto y cuándo paga. Nada se guarda hasta que yo confirmo." |
| Tocar **Confirmar**. | "Anotado." |

**0:50 – 1:15 · Foto de factura**

| Pantalla | Voz en off |
|---|---|
| Tocar la cámara, elegir la foto de la factura del micrófono. | "También acepta fotos. Compré un micrófono nuevo; le paso la factura." |
| Tarjeta: gasto, micrófono, monto. Confirmar. | "Lo clasifica como gasto con su monto. Confirmo." |

**1:15 – 1:35 · Dashboard /hoy**

| Pantalla | Voz en off |
|---|---|
| Ir a **/hoy**: entró hoy, gastos, te deben en total, top 3 deudores, pendientes. | "En Hoy veo lo que entró, lo que gasté, cuánto me deben en total, quién me debe más y lo que tengo pendiente por entregar." |

**1:35 – 2:00 · Marcas y WhatsApp**

| Pantalla | Voz en off |
|---|---|
| Ir a **/marcas**: lista con saldos. | "Cada marca con su saldo." |
| Abrir **Audífonos Zumba**: fecha de pago vencida, historial. | "Audífonos Zumba ya se pasó de la fecha." |
| Tocar **Recordar pago por WhatsApp**: abre WhatsApp con el mensaje prellenado. No enviar. | "Un toque y tengo el recordatorio escrito, con monto y concepto. Yo decido si lo mando; la app nunca envía nada sola." |

**2:00 – 2:15 · Cerrar el día**

| Pantalla | Voz en off |
|---|---|
| Volver a **/hoy**, tocar **Cerrar el día**, aparece el resumen de 4-5 líneas. | "Al final del día, un resumen: cuánto entró, cuánto salió, quién me debe y qué sigue para mañana." |

## 2:15 – 2:45 · Cómo funciona

| Pantalla | Voz en off |
|---|---|
| Diagrama del README: entrada → `/api/extraer` → OpenRouter Gemini → validación Zod (1 reintento) → precios conocidos → tarjeta → `/api/movimientos` → Turso → /hoy y /marcas. | "Texto, audio o foto van a Gemini 3.5 Flash Lite por OpenRouter, que regresa un registro estructurado. Lo validamos con Zod y, si sale mal, reintentamos una vez. Si falta un precio, usamos el último que anotaste. Tú confirmas, se guarda en Turso y los tableros se actualizan. Next.js en Vercel." |

## 2:45 – 3:00 · Impacto y siguiente paso

| Pantalla | Voz en off |
|---|---|
| Pantalla de /marcas con saldos, luego logo/título. | "Para un creador chico, una mención olvidada es la renta del mes. Cuaderno del Creador hace que ningún pago se pierda. Siguiente paso: avisarte en la app antes de que venza cada pago y exportar a Excel para el contador." |
