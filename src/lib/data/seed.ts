/**
 * Datos semilla (MODO DEMO) — Resp∴ Log∴ "Luz del Oriente" N° 7,
 * Oriente de Santa Cruz de la Sierra. Datos ficticios para demostración.
 *
 * Estos mismos datos están en supabase/seed.sql para la versión real.
 */
import type {
  Logia, Miembro, Oficio, Tenida, Asistencia, Obolo, Movimiento,
  Plancha, Acta, Certificado, Post, Recordatorio, Profile,
} from "@/lib/types";

export const LOGIA_ID = "log_luz_oriente";

export const logia: Logia = {
  id: LOGIA_ID,
  nombre: "Luz del Oriente",
  numero: 7,
  oriente: "Santa Cruz de la Sierra",
  valle: "Santa Cruz",
  rito: "REAA",
  potencia: "Gran Logia de Bolivia",
  fundacion: "1998-06-24",
  lema: "Ciencia, Justicia, Trabajo",
  logo_url: null,
  color_primario: "#0b1437",
  slug: "luz-del-oriente",
  activa: true,
  created_at: "2024-01-01T00:00:00Z",
};

const M = (
  id: string, nombres: string, apellidos: string, grado: number,
  estado: Miembro["estado"], profesion: string, tel: string,
  ini: string, comp: string | null, maest: string | null,
): Miembro => ({
  id, logia_id: LOGIA_ID, nombres, apellidos,
  ci: null, fecha_nacimiento: null, email: `${id}@demo.taller.bo`,
  telefono: tel, direccion: null, profesion, foto_url: null,
  grado, estado, fecha_iniciacion: ini, fecha_companero: comp,
  fecha_maestro: maest, matricula: null, notas: null,
  created_at: "2024-01-01T00:00:00Z",
});

export const miembros: Miembro[] = [
  M("m_ramirez", "Carlos", "Ramírez Áñez", 3, "activo", "Ingeniero Civil", "+59170011001", "2008-03-15", "2009-05-20", "2010-08-12"),
  M("m_suarez", "Jorge", "Suárez Vaca", 3, "activo", "Médico Cirujano", "+59170011002", "2005-07-10", "2006-09-01", "2007-11-15"),
  M("m_paz", "Luis", "Paz Mendoza", 3, "activo", "Abogado", "+59170011003", "2010-02-20", "2011-04-10", "2012-06-25"),
  M("m_gutierrez", "Roberto", "Gutiérrez Roca", 3, "activo", "Arquitecto", "+59170011004", "2012-09-05", "2013-11-20", "2015-01-30"),
  M("m_arce", "Fernando", "Arce Bowles", 3, "activo", "Empresario", "+59170011005", "2009-06-18", "2010-08-22", "2011-10-14"),
  M("m_montero", "Andrés", "Montero Justiniano", 2, "activo", "Contador", "+59170011006", "2021-03-12", "2022-05-18", null),
  M("m_cuellar", "Pablo", "Cuéllar Saucedo", 2, "activo", "Docente", "+59170011007", "2021-08-20", "2022-10-05", null),
  M("m_vargas", "Diego", "Vargas Landívar", 1, "activo", "Estudiante de Derecho", "+59170011008", "2024-09-15", null, null),
  M("m_rojas", "Marco", "Rojas Banegas", 1, "activo", "Ingeniero de Sistemas", "+59170011009", "2025-02-10", null, null),
  M("m_durán", "Sergio", "Durán Parada", 3, "sueno", "Comerciante", "+59170011010", "2007-04-22", "2008-06-10", "2009-08-18"),
  M("m_salvatierra", "Hugo", "Salvatierra Áñez", 3, "honorario", "Notario", "+59170011011", "1999-05-01", "2000-07-12", "2001-09-20"),
  M("m_velasco", "Iván", "Velasco Camacho", 2, "activo", "Veterinario", "+59170011012", "2020-11-08", "2021-12-14", null),
];

export const oficios: Oficio[] = [
  { id: "of_1", logia_id: LOGIA_ID, miembro_id: "m_ramirez", cargo: "Venerable Maestro", periodo: "2025-2026", desde: "2025-06-24", hasta: "2026-06-24", activo: true },
  { id: "of_2", logia_id: LOGIA_ID, miembro_id: "m_suarez", cargo: "Primer Vigilante", periodo: "2025-2026", desde: "2025-06-24", hasta: "2026-06-24", activo: true },
  { id: "of_3", logia_id: LOGIA_ID, miembro_id: "m_paz", cargo: "Segundo Vigilante", periodo: "2025-2026", desde: "2025-06-24", hasta: "2026-06-24", activo: true },
  { id: "of_4", logia_id: LOGIA_ID, miembro_id: "m_arce", cargo: "Orador", periodo: "2025-2026", desde: "2025-06-24", hasta: "2026-06-24", activo: true },
  { id: "of_5", logia_id: LOGIA_ID, miembro_id: "m_gutierrez", cargo: "Secretario", periodo: "2025-2026", desde: "2025-06-24", hasta: "2026-06-24", activo: true },
  { id: "of_6", logia_id: LOGIA_ID, miembro_id: "m_paz", cargo: "Tesorero", periodo: "2025-2026", desde: "2025-06-24", hasta: "2026-06-24", activo: true },
];

export const tenidas: Tenida[] = [
  { id: "ten_1", logia_id: LOGIA_ID, fecha: "2026-06-04T20:00:00Z", tipo: "ordinaria", grado: 1, lugar: "Templo Principal", orden_del_dia: "Lectura de plancha de arquitectura · Instrucción de Aprendices · Tronco de beneficencia", estado: "realizada", created_at: "2026-05-20T00:00:00Z" },
  { id: "ten_2", logia_id: LOGIA_ID, fecha: "2026-06-18T20:00:00Z", tipo: "ordinaria", grado: 1, lugar: "Templo Principal", orden_del_dia: "Balance semestral de Tesorería · Trabajo del Q∴H∴ Arce", estado: "programada", created_at: "2026-06-01T00:00:00Z" },
  { id: "ten_3", logia_id: LOGIA_ID, fecha: "2026-05-21T20:00:00Z", tipo: "ordinaria", grado: 2, lugar: "Templo Principal", orden_del_dia: "Aumento de salario · Cámara de Compañeros", estado: "realizada", created_at: "2026-05-05T00:00:00Z" },
  { id: "ten_4", logia_id: LOGIA_ID, fecha: "2026-06-24T20:00:00Z", tipo: "magna", grado: 3, lugar: "Templo Principal", orden_del_dia: "Tenida magna de San Juan · Instalación de oficiales", estado: "programada", created_at: "2026-06-01T00:00:00Z" },
];

const asis = (tenida: string, miembro: string, estado: Asistencia["estado"]): Asistencia => ({
  id: `as_${tenida}_${miembro}`, tenida_id: tenida, miembro_id: miembro,
  visitante_nombre: null, visitante_logia: null, estado, es_visitante: false,
});

export const asistencias: Asistencia[] = [
  asis("ten_1", "m_ramirez", "presente"),
  asis("ten_1", "m_suarez", "presente"),
  asis("ten_1", "m_paz", "presente"),
  asis("ten_1", "m_gutierrez", "presente"),
  asis("ten_1", "m_arce", "justificado"),
  asis("ten_1", "m_montero", "presente"),
  asis("ten_1", "m_cuellar", "presente"),
  asis("ten_1", "m_vargas", "presente"),
  asis("ten_1", "m_rojas", "ausente"),
  asis("ten_1", "m_velasco", "presente"),
  {
    id: "as_ten_1_vis1", tenida_id: "ten_1", miembro_id: null,
    visitante_nombre: "Q∴H∴ Mario Áñez", visitante_logia: "Estrella del Sur N° 12",
    estado: "presente", es_visitante: true,
  },
];

const obolo = (
  id: string, miembro: string, periodo: string, estado: Obolo["estado"],
  venc: string, pago: string | null,
): Obolo => ({
  id, logia_id: LOGIA_ID, miembro_id: miembro, periodo, concepto: "Capitación",
  monto: 150, moneda: "BOB", estado, fecha_vencimiento: venc, fecha_pago: pago,
  metodo: pago ? "Transferencia" : null, created_at: "2026-06-01T00:00:00Z",
});

export const obolos: Obolo[] = [
  obolo("ob_1", "m_ramirez", "2026-06", "pagado", "2026-06-10", "2026-06-03"),
  obolo("ob_2", "m_suarez", "2026-06", "pagado", "2026-06-10", "2026-06-05"),
  obolo("ob_3", "m_paz", "2026-06", "pagado", "2026-06-10", "2026-06-02"),
  obolo("ob_4", "m_gutierrez", "2026-06", "pendiente", "2026-06-10", null),
  obolo("ob_5", "m_arce", "2026-06", "mora", "2026-05-10", null),
  obolo("ob_6", "m_montero", "2026-06", "pendiente", "2026-06-10", null),
  obolo("ob_7", "m_cuellar", "2026-06", "pagado", "2026-06-10", "2026-06-06"),
  obolo("ob_8", "m_vargas", "2026-06", "pendiente", "2026-06-10", null),
  obolo("ob_9", "m_rojas", "2026-06", "mora", "2026-05-10", null),
  obolo("ob_10", "m_velasco", "2026-06", "pagado", "2026-06-10", "2026-06-04"),
  obolo("ob_11", "m_salvatierra", "2026-06", "exento", "2026-06-10", null),
];

export const movimientos: Movimiento[] = [
  { id: "mv_1", logia_id: LOGIA_ID, tipo: "ingreso", categoria: "Capitación", descripcion: "Capitaciones junio (6 HH∴)", monto: 900, moneda: "BOB", fecha: "2026-06-06", miembro_id: null, obolo_id: null, registrado_por: "m_paz", es_beneficencia: false, created_at: "2026-06-06T00:00:00Z" },
  { id: "mv_2", logia_id: LOGIA_ID, tipo: "ingreso", categoria: "Tronco de Beneficencia", descripcion: "Recolección tenida 04/06", monto: 320, moneda: "BOB", fecha: "2026-06-04", miembro_id: null, obolo_id: null, registrado_por: "m_paz", es_beneficencia: true, created_at: "2026-06-04T00:00:00Z" },
  { id: "mv_3", logia_id: LOGIA_ID, tipo: "egreso", categoria: "Alquiler", descripcion: "Alquiler del templo - junio", monto: 1200, moneda: "BOB", fecha: "2026-06-01", miembro_id: null, obolo_id: null, registrado_por: "m_paz", es_beneficencia: false, created_at: "2026-06-01T00:00:00Z" },
  { id: "mv_4", logia_id: LOGIA_ID, tipo: "egreso", categoria: "Beneficencia", descripcion: "Ayuda a familia del Q∴H∴ Durán", monto: 500, moneda: "BOB", fecha: "2026-06-05", miembro_id: "m_duran", obolo_id: null, registrado_por: "m_ramirez", es_beneficencia: true, created_at: "2026-06-05T00:00:00Z" },
  { id: "mv_5", logia_id: LOGIA_ID, tipo: "egreso", categoria: "Ágape", descripcion: "Ágape fraternal tenida 04/06", monto: 450, moneda: "BOB", fecha: "2026-06-04", miembro_id: null, obolo_id: null, registrado_por: "m_paz", es_beneficencia: false, created_at: "2026-06-04T00:00:00Z" },
];

export const planchas: Plancha[] = [
  { id: "pl_1", logia_id: LOGIA_ID, titulo: "La Escuadra y el Compás como símbolos del equilibrio", autor_id: "m_arce", grado: 1, tema: "Simbolismo", resumen: "Análisis del simbolismo de las herramientas en el primer grado.", archivo_url: null, tenida_id: "ten_1", estado: "presentada", fecha: "2026-06-04", created_at: "2026-06-04T00:00:00Z" },
  { id: "pl_2", logia_id: LOGIA_ID, titulo: "El sentido del trabajo en la Masonería operativa", autor_id: "m_gutierrez", grado: 2, tema: "Historia", resumen: "Del gremio operativo a la especulación filosófica.", archivo_url: null, tenida_id: "ten_3", estado: "aprobada", fecha: "2026-05-21", created_at: "2026-05-21T00:00:00Z" },
  { id: "pl_3", logia_id: LOGIA_ID, titulo: "La piedra bruta y el perfeccionamiento interior", autor_id: "m_montero", grado: 1, tema: "Desarrollo", resumen: "El trabajo del Aprendiz sobre sí mismo.", archivo_url: null, tenida_id: null, estado: "borrador", fecha: "2026-06-18", created_at: "2026-06-10T00:00:00Z" },
];

export const actas: Acta[] = [
  {
    id: "ac_1", logia_id: LOGIA_ID, tenida_id: "ten_1",
    contenido: "Siendo las 20:00 horas, el V∴M∴ abre los trabajos en el primer grado...\n\nSe dio lectura a la plancha del Q∴H∴ Arce sobre el simbolismo de la escuadra y el compás, recibida con beneplácito.\n\nEl Tronco de Beneficencia recolectó Bs 320.\n\nNo habiendo más asuntos, se cerraron los trabajos a las 22:15.",
    audio_url: null,
    transcripcion: null,
    estado: "aprobada", aprobada_por: "m_ramirez", created_at: "2026-06-05T00:00:00Z",
  },
];

export const certificados: Certificado[] = [
  { id: "ce_1", logia_id: LOGIA_ID, miembro_id: "m_vargas", tipo: "presencia", tenida_id: "ten_1", titulo: "Certificado de presencia", descripcion: "Tenida ordinaria del 04/06/2026", pdf_url: null, codigo: "LO7-PRE-0001", emitido: "2026-06-05", created_at: "2026-06-05T00:00:00Z" },
];

export const posts: Post[] = [
  { id: "po_1", logia_id: LOGIA_ID, titulo: "¿Qué es la Masonería?", slug: "que-es-la-masoneria", extracto: "Una institución filosófica, filantrópica y progresista.", contenido: "La Masonería es una institución esencialmente filosófica, filantrópica y progresista, que tiene por objeto la búsqueda de la verdad y el perfeccionamiento del ser humano...", portada_url: null, publicado: true, publico: true, autor_id: "m_arce", fecha: "2026-05-01", created_at: "2026-05-01T00:00:00Z" },
  { id: "po_2", logia_id: LOGIA_ID, titulo: "Historia de nuestra Respetable Logia", slug: "historia-luz-del-oriente", extracto: "Fundada en el Oriente de Santa Cruz en 1998.", contenido: "La Resp∴ Log∴ Luz del Oriente N° 7 fue fundada el 24 de junio de 1998...", portada_url: null, publicado: true, publico: true, autor_id: "m_gutierrez", fecha: "2026-04-15", created_at: "2026-04-15T00:00:00Z" },
];

export const recordatorios: Recordatorio[] = [
  { id: "re_1", logia_id: LOGIA_ID, miembro_id: "m_arce", tipo: "obolo", canal: "whatsapp", mensaje: "Q∴H∴ Fernando, le recordamos fraternalmente su capitación de mayo (Bs 150) pendiente. T∴A∴F∴", estado: "pendiente", programado_para: "2026-06-08T14:00:00Z", enviado_at: null, created_at: "2026-06-07T00:00:00Z" },
  { id: "re_2", logia_id: LOGIA_ID, miembro_id: null, tipo: "citacion", canal: "whatsapp", mensaje: "Se cita a tenida magna de San Juan el 24/06 a horas 20:00 en el Templo Principal.", estado: "pendiente", programado_para: "2026-06-22T14:00:00Z", enviado_at: null, created_at: "2026-06-07T00:00:00Z" },
];

/** Perfil demo: administrador / venerable con sesión iniciada. */
export const profileDemo: Profile = {
  id: "prof_demo",
  logia_id: LOGIA_ID,
  miembro_id: "m_ramirez",
  rol: "admin",
  email: "vm@demo.taller.bo",
  created_at: "2024-01-01T00:00:00Z",
};
