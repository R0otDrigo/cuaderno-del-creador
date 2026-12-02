import { revalidatePath } from "next/cache";
import { guardarRegistro } from "@/lib/queries";
import { RegistroSchema, type GuardarResp } from "@/lib/types";

export async function POST(req: Request) {
  const parsed = RegistroSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ ok: false, mensaje: "Revisa los datos del registro." } satisfies GuardarResp, { status: 400 });
  try {
    const id = await guardarRegistro(parsed.data);
    revalidatePath("/", "layout");
    return Response.json({ ok: true, id } satisfies GuardarResp);
  } catch (e) {
    console.error(e);
    return Response.json({ ok: false, mensaje: "No pude guardar. Intenta de nuevo." } satisfies GuardarResp, { status: 500 });
  }
}
