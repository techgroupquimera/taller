/**
 * MODELO DE DOMINIO — Taller (gestión masónica, REAA simbólico 1°–3°).
 *
 * Este archivo es el CONTRATO. Todos los módulos importan de aquí.
 * No lo edites para añadir campos sin coordinar: rompe a los demás módulos.
 *
 * Convención de grados: smallint 1..33.
 *   1 = Aprendiz, 2 = Compañero, 3 = Maestro (MVP simbólico).
 *   4..33 reservados (filosóficos) para futuro.
 */

// ───────────────────────────── Enums (uniones) ─────────────────────────────

export type Rol =
  | "admin"        // administrador del sistema en la logia
  | "venerable"    // Venerable Maestro (lectura total + aprobaciones)
  | "secretario"   // cuadro, tenidas, asistencias, actas, certificados
  | "tesorero"     // óbolos y movimientos
  | "orador"       // planchas / trabajos
  | "hospitalario" // tronco de beneficencia
  | "hermano";     // ve su propio estado

export type EstadoMiembro =
  | "activo"
  | "sueno"          // en sueños (inactivo temporal)
  | "plancha_quite"  // se retiró
  | "irradiado"      // expulsado
  | "honorario"
  | "fallecido";

export type TipoTenida =
  | "ordinaria"
  | "extraordinaria"
  | "blanca"        // abierta a profanos/familiares
  | "magna"
  | "funebre"
  | "aniversario";

export type EstadoTenida = "programada" | "realizada" | "suspendida";

export type EstadoAsistencia = "presente" | "ausente" | "justificado";

export type EstadoObolo = "pendiente" | "pagado" | "mora" | "exento";

export type TipoMovimiento = "ingreso" | "egreso";

export type EstadoPlancha = "borrador" | "presentada" | "aprobada" | "archivada";

export type TipoCertificado = "presencia" | "grado" | "aniversario";

export type EstadoActa = "borrador" | "revision" | "aprobada";

export type EstadoRecordatorio = "pendiente" | "enviado" | "error" | "cancelado";

// ───────────────────────────── Entidades ─────────────────────────────

export interface Logia {
  id: string;
  nombre: string;
  numero: number | null;
  oriente: string;          // "Santa Cruz de la Sierra"
  valle: string | null;
  rito: string;             // "REAA"
  potencia: string | null;  // p.ej. "Gran Logia de Bolivia"
  fundacion: string | null; // ISO date
  lema: string | null;
  logo_url: string | null;
  color_primario: string | null;
  slug: string;
  activa: boolean;
  created_at: string;
}

export interface Profile {
  id: string;             // = auth.users.id
  logia_id: string;
  miembro_id: string | null;
  rol: Rol;
  email: string | null;
  created_at: string;
}

export interface Miembro {
  id: string;
  logia_id: string;
  nombres: string;
  apellidos: string;
  ci: string | null;
  fecha_nacimiento: string | null;
  email: string | null;
  telefono: string | null;       // WhatsApp (formato +591...)
  direccion: string | null;
  profesion: string | null;
  foto_url: string | null;
  grado: number;                 // 1..33
  estado: EstadoMiembro;
  fecha_iniciacion: string | null;
  fecha_companero: string | null;
  fecha_maestro: string | null;
  matricula: string | null;      // matrícula nacional
  notas: string | null;
  created_at: string;
}

export interface Oficio {
  id: string;
  logia_id: string;
  miembro_id: string;
  cargo: string;            // "Venerable Maestro", "Primer Vigilante"...
  periodo: string;          // "2025-2026"
  desde: string | null;
  hasta: string | null;
  activo: boolean;
}

export interface Tenida {
  id: string;
  logia_id: string;
  fecha: string;            // ISO datetime
  tipo: TipoTenida;
  grado: number;            // grado en que se trabaja
  lugar: string | null;
  orden_del_dia: string | null;
  estado: EstadoTenida;
  created_at: string;
}

export interface Asistencia {
  id: string;
  tenida_id: string;
  miembro_id: string | null;     // null si es visitante externo
  visitante_nombre: string | null;
  visitante_logia: string | null;
  estado: EstadoAsistencia;
  es_visitante: boolean;
}

export interface Obolo {
  id: string;
  logia_id: string;
  miembro_id: string;
  periodo: string;          // "2026-06"
  concepto: string;         // "Capitación"
  monto: number;            // en Bs
  moneda: string;           // "BOB"
  estado: EstadoObolo;
  fecha_vencimiento: string | null;
  fecha_pago: string | null;
  metodo: string | null;
  created_at: string;
}

export interface Movimiento {
  id: string;
  logia_id: string;
  tipo: TipoMovimiento;
  categoria: string;        // "Capitación", "Tronco de Beneficencia", "Ágape"...
  descripcion: string | null;
  monto: number;
  moneda: string;
  fecha: string;
  miembro_id: string | null;
  obolo_id: string | null;
  registrado_por: string | null;
  es_beneficencia: boolean; // pertenece al Tronco de la Viuda
  created_at: string;
}

export interface Plancha {
  id: string;
  logia_id: string;
  titulo: string;
  autor_id: string | null;
  grado: number;
  tema: string | null;
  resumen: string | null;
  archivo_url: string | null;
  tenida_id: string | null;
  estado: EstadoPlancha;
  fecha: string | null;
  created_at: string;
}

export interface Acta {
  id: string;
  logia_id: string;
  tenida_id: string;
  contenido: string | null;
  audio_url: string | null;
  transcripcion: string | null;
  estado: EstadoActa;
  aprobada_por: string | null;
  created_at: string;
}

export interface Certificado {
  id: string;
  logia_id: string;
  miembro_id: string;
  tipo: TipoCertificado;
  tenida_id: string | null;
  titulo: string;
  descripcion: string | null;
  pdf_url: string | null;
  codigo: string;           // código de verificación único
  emitido: string;          // ISO date
  created_at: string;
}

export interface Post {
  id: string;
  logia_id: string;
  titulo: string;
  slug: string;
  extracto: string | null;
  contenido: string | null;
  portada_url: string | null;
  publicado: boolean;
  publico: boolean;         // visible en el portal público
  autor_id: string | null;
  fecha: string;
  created_at: string;
}

export interface Recordatorio {
  id: string;
  logia_id: string;
  miembro_id: string | null;
  tipo: string;             // "obolo" | "citacion"
  canal: string;            // "whatsapp"
  mensaje: string;
  estado: EstadoRecordatorio;
  programado_para: string | null;
  enviado_at: string | null;
  created_at: string;
}

// ───────────────────────── Etiquetas para UI ─────────────────────────

export const ROL_LABEL: Record<Rol, string> = {
  admin: "Administrador",
  venerable: "Venerable Maestro",
  secretario: "Secretario",
  tesorero: "Tesorero",
  orador: "Orador",
  hospitalario: "Hospitalario",
  hermano: "Hermano",
};

export const GRADO_LABEL: Record<number, string> = {
  1: "Aprendiz",
  2: "Compañero",
  3: "Maestro",
};

export const GRADO_ABREV: Record<number, string> = {
  1: "Apr∴",
  2: "Comp∴",
  3: "M∴M∴",
};

export const ESTADO_MIEMBRO_LABEL: Record<EstadoMiembro, string> = {
  activo: "Activo",
  sueno: "En sueños",
  plancha_quite: "Plancha de quite",
  irradiado: "Irradiado",
  honorario: "Honorario",
  fallecido: "Pasó al Oriente Eterno",
};

export const TIPO_TENIDA_LABEL: Record<TipoTenida, string> = {
  ordinaria: "Ordinaria",
  extraordinaria: "Extraordinaria",
  blanca: "Blanca",
  magna: "Magna",
  funebre: "Fúnebre",
  aniversario: "Aniversario",
};

export const ESTADO_OBOLO_LABEL: Record<EstadoObolo, string> = {
  pendiente: "Pendiente",
  pagado: "Pagado",
  mora: "En mora",
  exento: "Exento",
};

export const ESTADO_PLANCHA_LABEL: Record<EstadoPlancha, string> = {
  borrador: "Borrador",
  presentada: "Presentada",
  aprobada: "Aprobada",
  archivada: "Archivada",
};

export const ESTADO_ACTA_LABEL: Record<EstadoActa, string> = {
  borrador: "Borrador",
  revision: "En revisión",
  aprobada: "Aprobada",
};

/** Cargos clásicos del cuadro lógico (oficios / luces / dignidades). */
export const CARGOS = [
  "Venerable Maestro",
  "Primer Vigilante",
  "Segundo Vigilante",
  "Orador",
  "Secretario",
  "Tesorero",
  "Hospitalario",
  "Maestro de Ceremonias",
  "Experto",
  "Guarda Templo",
  "Primer Diácono",
  "Segundo Diácono",
] as const;
