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
  // ── Escocismo (opcionales; sólo poblados en el Supremo Consejo) ──
  codigo_masonico?: string | null;  // IDENTIFICADOR principal, ej. "SCMSC-B 1109"
  cuerpo_id?: string | null;        // cuerpo principal según su grado tope (cache)
  tratamiento?: string | null;      // "Ilustre y Poderoso Hermano", etc.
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
  cuerpo_id?: string | null; // escocismo: cuerpo donde ejerce el cargo
  taller_id?: string | null;
  grado?: number | null;     // grado asociado al cargo (ej. Inspector Litúrgico IX)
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
  cuerpo_id?: string | null; // escocismo: cuerpo que celebra la tenida
  taller_id?: string | null;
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
  cuerpo_id?: string | null;
  taller_id?: string | null;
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
  // escocismo: grado/cuerpo desnormalizados de la tenida (para acceso por grado)
  grado?: number | null;
  cuerpo_id?: string | null;
  taller_id?: string | null;
  pdf_url?: string | null;
  cuestionario_id?: string | null;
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

// ─────────────────── Escocismo (Supremo Consejo IV–XXXIII) ───────────────────

/** Cuerpo / clase del escocismo (Logia de Perfección, Capítulo Rosacruz, …). */
export interface Cuerpo {
  id: string;
  logia_id: string;             // tenant = Supremo Consejo
  nombre: string;               // "Respetable y Augusta Logia de Perfección"
  abreviatura: string | null;   // "Logia de Perfección"
  grado_tope: number;           // 14, 18, 24, 28, 30, 31, 32, 33
  grados_que_trabaja: number[]; // {4,9,14} para Perfección; {18} para Rosacruz…
  orden: number;                // 1..8 jerarquía ascendente
  descripcion: string | null;
  created_at: string;
}

/** Taller / unidad nombrada dentro de un cuerpo (Lealtad N°01, Estrella de Grigota…). */
export interface Taller {
  id: string;
  logia_id: string;
  cuerpo_id: string;
  nombre: string;
  numero: number | null;
  oriente: string | null;
  activo: boolean;
  created_at: string;
}

/** Pertenencia N:M de un miembro a un taller. */
export interface MiembroTaller {
  id: string;
  logia_id: string;
  miembro_id: string;
  taller_id: string;
  desde: string | null;
  activo: boolean;
}

/** Ficha extensa (1:1 con miembro): la Hoja de Vida. */
export interface MiembroFicha {
  id: string;
  logia_id: string;
  miembro_id: string;
  // Datos personales
  apellido_paterno: string | null;
  apellido_materno: string | null;
  grupo_sanguineo: string | null;
  lugar_nacimiento: string | null;
  nacionalidad: string | null;
  idioma: string | null;
  estado_civil: string | null;
  donador_sangre: boolean;
  donador_medula: boolean;
  donador_organos: boolean;
  // Progenitores
  padre_nombre: string | null;
  madre_nombre: string | null;
  // Contacto
  ciudad: string | null;
  telefono_domicilio: string | null;
  // Trabajo
  situacion_laboral: string | null;
  areas_especializacion: string | null;
  trabajo_lugar: string | null;
  trabajo_cargo: string | null;
  trabajo_telefono: string | null;
  trabajo_direccion: string | null;
  trabajo_ciudad: string | null;
  // Esposa / pareja
  pareja_nombre: string | null;
  pareja_contacto: string | null;
  created_at: string;
}

export interface MiembroHijo {
  id: string;
  logia_id: string;
  miembro_id: string;
  apellidos: string | null;
  nombres: string | null;
  fecha_nacimiento: string | null;
  sexo: string | null;
}

export type NivelEstudio =
  | "primaria" | "secundaria" | "universitario"
  | "diplomado" | "maestria" | "doctorado" | "otro";

export interface MiembroEstudio {
  id: string;
  logia_id: string;
  miembro_id: string;
  nivel: NivelEstudio;
  institucion: string | null;
  titulo: string | null;
  ciudad_pais: string | null;
  anio: number | null;
}

/** Registro en el simbolismo (1:1, trayectoria 1°–3° + afiliación). */
export interface RegistroSimbolismo {
  id: string;
  logia_id: string;
  miembro_id: string;
  logia_iniciacion: string | null;
  valle: string | null;
  rito: string | null;
  fecha_iniciacion: string | null;
  fecha_aumento_salario: string | null;
  fecha_exaltacion: string | null;
  logia_aumento: string | null;
  logia_exaltacion: string | null;
  afiliacion_rls: string | null;
  cenit: string | null;
  fecha_afiliacion: string | null;
  ritual: string | null;
}

export interface CargoSimbolismo {
  id: string;
  logia_id: string;
  miembro_id: string;
  gestion: string;       // "2005"
  cargo: string;
  logia: string | null;
}

/** Registro en un cuerpo del Rito York. */
export interface RegistroYork {
  id: string;
  logia_id: string;
  miembro_id: string;
  cuerpo_york: string;   // "Santo Arco Real de Jerusalén", etc.
  capitulo: string | null;
  fecha_iniciacion: string | null;
  membership_number: string | null;
  valle: string | null;
}

export interface CargoYork {
  id: string;
  logia_id: string;
  miembro_id: string;
  gestion: string;
  cargo: string;
  cuerpo_york: string | null;
}

/** Registro de un grado alcanzado en el escocismo (proposición/promoción + diploma). */
export interface RegistroEscocismo {
  id: string;
  logia_id: string;
  miembro_id: string;
  grado: number;             // 4,9,14,18,24,28,30,31,32,33
  cuerpo_id: string | null;
  taller: string | null;     // "Lealtad N° 06"
  fecha_promocion: string | null;
  numero_diploma: string | null;
  cenit: string | null;
}

export interface CargoEscocismo {
  id: string;
  logia_id: string;
  miembro_id: string;
  gestion: string;           // "2021-2023"
  grado: number | null;
  cargo: string;
  cuerpo: string | null;     // texto libre del cuerpo donde ejerció
}

/** Balaustrada/plancha leída en el escocismo (sirve al motor de promoción). */
export interface Balaustrada {
  id: string;
  logia_id: string;
  miembro_id: string;
  fecha: string | null;      // gestión "2008-2009"
  grado: number | null;
  cuerpo: string | null;
  nombre: string;            // "El Discernimiento"
}

/** Oficialidad propia de un cuerpo (cargo editable). */
export interface CargoCuerpo {
  id: string;
  logia_id: string;
  cuerpo_id: string;
  nombre: string;            // "Tres Veces Poderoso Gran Maestro", "Inspector Litúrgico IX"…
  orden: number;
}

export type EstadoCuestionario = "pendiente" | "completado";

/** Cuestionario del Inspector Litúrgico tras cada tenida. */
export interface CuestionarioLiturgico {
  id: string;
  logia_id: string;
  tenida_id: string;
  acta_id: string | null;
  inspector_id: string | null;
  respuestas: Record<string, string>;
  observaciones: string | null;
  estado: EstadoCuestionario;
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

/**
 * Grados REAA 1..33.
 *   1–3  = simbolismo (Aprendiz / Compañero / Maestro).
 *   4–33 = escocismo (filosóficos). Nombres del Rito Escocés Antiguo y Aceptado;
 *          los nombres clave (IV, IX, XIV, XVIII, XXIV, XXVIII, XXX, XXXI, XXXII,
 *          XXXIII) siguen la nomenclatura del Supremo Consejo de Santa Cruz.
 */
export const GRADO_LABEL: Record<number, string> = {
  1: "Aprendiz",
  2: "Compañero",
  3: "Maestro",
  4: "Maestro Secreto",
  5: "Maestro Perfecto",
  6: "Secretario Íntimo",
  7: "Preboste y Juez",
  8: "Intendente de los Edificios",
  9: "Maestro Elegido de los Nueve",
  10: "Ilustre Elegido de los Quince",
  11: "Sublime Caballero Elegido",
  12: "Gran Maestro Arquitecto",
  13: "Real Arco de Salomón",
  14: "Gran Elegido Perfecto y Sublime Masón",
  15: "Caballero de Oriente o de la Espada",
  16: "Príncipe de Jerusalén",
  17: "Caballero de Oriente y Occidente",
  18: "Soberano Príncipe Rosacruz",
  19: "Gran Pontífice",
  20: "Venerable Gran Maestro de todas las Logias",
  21: "Patriarca Noaquita",
  22: "Caballero Real Hacha",
  23: "Jefe del Tabernáculo",
  24: "Príncipe del Tabernáculo",
  25: "Caballero de la Serpiente de Bronce",
  26: "Príncipe de la Merced",
  27: "Soberano Comendador del Templo",
  28: "Caballero del Sol",
  29: "Gran Escocés de San Andrés",
  30: "Caballero Kadosch",
  31: "Gran Inspector Inquisidor Comendador",
  32: "Sublime Príncipe del Real Secreto",
  33: "Soberano Gran Inspector General",
};

export const GRADO_ABREV: Record<number, string> = {
  1: "Apr∴",
  2: "Comp∴",
  3: "M∴M∴",
  4: "IV°", 5: "V°", 6: "VI°", 7: "VII°", 8: "VIII°", 9: "IX°", 10: "X°",
  11: "XI°", 12: "XII°", 13: "XIII°", 14: "XIV°", 15: "XV°", 16: "XVI°",
  17: "XVII°", 18: "XVIII°", 19: "XIX°", 20: "XX°", 21: "XXI°", 22: "XXII°",
  23: "XXIII°", 24: "XXIV°", 25: "XXV°", 26: "XXVI°", 27: "XXVII°",
  28: "XXVIII°", 29: "XXIX°", 30: "XXX°", 31: "XXXI°", 32: "XXXII°", 33: "XXXIII°",
};

/** Grados del escocismo que celebran tenidas/actas formales (del doc del cliente). */
export const GRADOS_CON_ACTA = [4, 9, 14, 18, 24, 28, 30, 31, 32, 33] as const;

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

export const NIVEL_ESTUDIO_LABEL: Record<NivelEstudio, string> = {
  primaria: "Primaria",
  secundaria: "Secundaria",
  universitario: "Universitario",
  diplomado: "Diplomado",
  maestria: "Maestría",
  doctorado: "Doctorado",
  otro: "Otro",
};

export const ESTADO_CUESTIONARIO_LABEL: Record<EstadoCuestionario, string> = {
  pendiente: "Pendiente",
  completado: "Completado",
};

/** Cuerpos del Rito York reconocidos (para selects de la Hoja de Vida). */
export const CUERPOS_YORK = [
  "Maestro Masón de la Marca",
  "Marineros del Arca Real",
  "Masones Operativos",
  "Santo Arco Real de Jerusalén",
  "Real de Escocia",
  "Orden Masónica de Athelstan",
  "Caballeros Templarios",
  "Caballeros de Malta",
  "Sacerdotes Cab. Temp. del SAR",
  "Sociedad Rosicruciana",
  "Orden Conmemorativa Santo Tomás del Acre",
  "Antigua Orden Masónica de Alfredo el Grande",
] as const;

/** Cuestionario base del Inspector Litúrgico (editable; llena tras cada tenida). */
export const PREGUNTAS_INSPECTOR = [
  "¿Se cumplió el ritual del grado correctamente?",
  "¿Hubo quórum reglamentario?",
  "¿Se respetó el orden del día?",
  "¿La decoración y las luces fueron las correctas para el grado?",
  "¿Se presentaron planchas o balaustradas? ¿Cuáles?",
  "Observaciones litúrgicas y recomendaciones",
] as const;
