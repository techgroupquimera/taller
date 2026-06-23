import type { EstadoMiembro } from "@/lib/types";

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "gold";

/** Tono de Badge por estado del hermano. */
export const ESTADO_TONE: Record<EstadoMiembro, Tone> = {
  activo: "success",
  sueno: "warning",
  plancha_quite: "neutral",
  irradiado: "danger",
  honorario: "gold",
  fallecido: "info",
};
