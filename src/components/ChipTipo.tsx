import { ETIQUETA, type Tipo } from "@/lib/types";
import { COLOR_TIPO } from "./formato";

export default function ChipTipo({ tipo }: { tipo: Tipo }) {
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-base font-semibold ring-1 ${COLOR_TIPO[tipo]}`}>
      {ETIQUETA[tipo]}
    </span>
  );
}
