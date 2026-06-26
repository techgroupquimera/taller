/**
 * Constantes del módulo Recordatorios.
 *
 * Se aíslan aquí (y NO en actions.ts) porque los archivos "use server" solo
 * pueden exportar funciones async; las constantes y objetos viven fuera.
 *
 * Plantillas de mensaje con variables interpoladas {{nombre}}, {{monto}},
 * {{fecha}} (y algunas auxiliares como {{tratamiento}}, {{periodos}}, {{lugar}},
 * {{orden}}, {{tipo}}). El render lo hace renderPlantilla() en logic.ts.
 */
import type { EstadoRecordatorio } from "@/lib/types";

export const FIRMA_TESORERIA =
  "Tesorería · Supremo Consejo Masónico de Santa Cruz";
export const FIRMA_SECRETARIA =
  "Secretaría · Supremo Consejo Masónico de Santa Cruz";

/** Variables admitidas en las plantillas (para ayudar al usuario en la UI). */
export const VARIABLES_PLANTILLA = ["nombre", "monto", "fecha"] as const;
export type VariablePlantilla = (typeof VARIABLES_PLANTILLA)[number];

export interface PlantillaRecordatorio {
  id: string;
  tipo: "obolo" | "citacion";
  nombre: string;
  descripcion: string;
  /** Cuerpo con variables {{...}}. */
  cuerpo: string;
}

/**
 * Plantillas predefinidas, sobrias y fraternales. El usuario elige una al
 * generar; el render sustituye las variables con los datos reales.
 */
export const PLANTILLAS: PlantillaRecordatorio[] = [
  {
    id: "obolo_fraternal",
    tipo: "obolo",
    nombre: "Óbolo · recordatorio fraternal",
    descripcion: "Tono cálido, agradeciendo la regularización.",
    cuerpo:
      "{{tratamiento}} {{nombre}}, reciba un fraternal T∴A∴F∴\n\n" +
      "Le recordamos con aprecio que su capitación de {{periodos}} figura " +
      "pendiente, por un total de {{monto}}. Cuando le sea posible, " +
      "agradeceremos su regularización para sostener los trabajos del Taller.\n\n" +
      FIRMA_TESORERIA,
  },
  {
    id: "obolo_breve",
    tipo: "obolo",
    nombre: "Óbolo · aviso breve",
    descripcion: "Mensaje corto y directo, igualmente cordial.",
    cuerpo:
      "{{tratamiento}} {{nombre}}, T∴A∴F∴\n\n" +
      "Su capitación de {{periodos}} ({{monto}}) figura pendiente. " +
      "Agradeceremos su regularización a su comodidad.\n\n" +
      FIRMA_TESORERIA,
  },
  {
    id: "citacion_formal",
    tipo: "citacion",
    nombre: "Citación · formal",
    descripcion: "Citación por disposición del V∴M∴ con orden del día.",
    cuerpo:
      "{{tratamiento}} {{nombre}}, T∴A∴F∴\n\n" +
      "Por disposición del V∴M∴, se le cita a la Tenida {{tipo}} que se " +
      "celebrará el {{fecha}}{{lugar}}.\n\n" +
      "{{orden}}" +
      "Se ruega puntualidad y la decoración correspondiente al grado.\n" +
      FIRMA_SECRETARIA,
  },
  {
    id: "citacion_sobria",
    tipo: "citacion",
    nombre: "Citación · sobria",
    descripcion: "Citación escueta sin orden del día.",
    cuerpo:
      "{{tratamiento}} {{nombre}}, T∴A∴F∴\n\n" +
      "Se le cita a la Tenida {{tipo}} del {{fecha}}{{lugar}}. " +
      "Se ruega puntualidad.\n" +
      FIRMA_SECRETARIA,
  },
];

/** Plantilla por defecto por tipo. */
export const PLANTILLA_DEFECTO: Record<"obolo" | "citacion", string> = {
  obolo: "obolo_fraternal",
  citacion: "citacion_formal",
};

/** Etiquetas de estado (compartidas entre _ui y logic). */
export const ESTADO_RECORDATORIO_LABEL: Record<EstadoRecordatorio, string> = {
  pendiente: "Pendiente",
  enviado: "Enviado",
  error: "Con error",
  cancelado: "Cancelado",
};

/** Prioridad de orden: accionables primero. */
export const ORDEN_ESTADO: Record<EstadoRecordatorio, number> = {
  error: 0,
  pendiente: 1,
  enviado: 2,
  cancelado: 3,
};
