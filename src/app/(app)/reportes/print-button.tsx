"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui";

/**
 * Botón de impresión del navegador. Las vistas imprimibles usan la clase
 * `.hoja` y los estilos `@media print` definidos en page.tsx para mostrar
 * solo la hoja seleccionada con un formato sobrio de documento.
 */
export function PrintButton({
  children = "Imprimir",
}: {
  children?: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => window.print()}
      className="no-print"
    >
      <Printer className="size-4" />
      {children}
    </Button>
  );
}
