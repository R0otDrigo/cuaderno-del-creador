"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", texto: "Anotar", icono: "✏️" },
  { href: "/hoy", texto: "Hoy", icono: "📊" },
  { href: "/marcas", texto: "Me deben", icono: "💰" },
];

export default function NavInferior() {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-20 border-t border-borde bg-panel/95 backdrop-blur">
      <ul className="mx-auto grid h-18 max-w-xl grid-cols-3">
        {LINKS.map(({ href, texto, icono }) => {
          const activo = href === "/" ? ruta === "/" : ruta.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={activo ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-0.5 text-base font-semibold ${activo ? "text-acento" : "text-suave hover:text-texto"}`}
              >
                <span aria-hidden className="text-2xl leading-none">{icono}</span>
                {texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
