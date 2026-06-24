/**
 * Datos semilla (MODO DEMO) — SUPREMO CONSEJO MASÓNICO DE SANTA CRUZ (REAA),
 * escocismo grados IV–XXXIII. Estructura y miembro de ejemplo tomados del doc
 * "Información de Implementación" del cliente (ver docs/IMPLEMENTACION-CLIENTE.txt).
 *
 * Estos mismos datos están en supabase/seed.sql para la versión real.
 * El miembro de ejemplo (Oscar Antonio Franco Vaca, código SCMSC-B 1109) trae su
 * Hoja de Vida completa para demostrar la ficha.
 */
import type {
  Logia, Miembro, Oficio, Tenida, Asistencia, Obolo, Movimiento,
  Plancha, Acta, Certificado, Post, Recordatorio, Profile,
  Cuerpo, Taller, MiembroTaller, MiembroFicha, MiembroHijo, MiembroEstudio,
  RegistroSimbolismo, CargoSimbolismo, RegistroYork, CargoYork,
  RegistroEscocismo, CargoEscocismo, Balaustrada, CargoCuerpo, CuestionarioLiturgico,
} from "@/lib/types";

export const LOGIA_ID = "log_scmsc";

export const logia: Logia = {
  id: LOGIA_ID,
  nombre: "Supremo Consejo Masónico de Santa Cruz",
  numero: null,
  oriente: "Santa Cruz de la Sierra",
  valle: "Santa Cruz",
  rito: "REAA",
  potencia: "Supremo Consejo del Grado 33° para Bolivia",
  fundacion: "1929-08-24",
  lema: "Ordo Ab Chao",
  logo_url: null,
  color_primario: "#0b1437",
  slug: "supremo-consejo-scz",
  activa: true,
  created_at: "2024-01-01T00:00:00Z",
};

// ───────────────────────────── Cuerpos (8 clases) ─────────────────────────────

export const cuerpos: Cuerpo[] = [
  { id: "cu_perfeccion", logia_id: LOGIA_ID, nombre: "Respetable y Augusta Logia de Perfección", abreviatura: "Logia de Perfección", grado_tope: 14, grados_que_trabaja: [4, 9, 14], orden: 1, descripcion: "Cuerpo de los grados de perfección IV, IX y XIV.", created_at: "2024-01-01T00:00:00Z" },
  { id: "cu_rosacruz", logia_id: LOGIA_ID, nombre: "Sublime Capítulo Rosacruz", abreviatura: "Capítulo Rosacruz", grado_tope: 18, grados_que_trabaja: [18], orden: 2, descripcion: "Grado XVIII, Soberano Príncipe Rosacruz.", created_at: "2024-01-01T00:00:00Z" },
  { id: "cu_tabernaculo", logia_id: LOGIA_ID, nombre: "Ilustre Consejo Filosófico o Tribunal de Príncipes del Tabernáculo", abreviatura: "Tribunal del Tabernáculo", grado_tope: 24, grados_que_trabaja: [24], orden: 3, descripcion: "Grado XXIV, Príncipe del Tabernáculo.", created_at: "2024-01-01T00:00:00Z" },
  { id: "cu_sol", logia_id: LOGIA_ID, nombre: "Areópago o Santuario de Caballeros del Sol", abreviatura: "Caballeros del Sol", grado_tope: 28, grados_que_trabaja: [28], orden: 4, descripcion: "Grado XXVIII, Caballero del Sol.", created_at: "2024-01-01T00:00:00Z" },
  { id: "cu_kadosh", logia_id: LOGIA_ID, nombre: "Sublime Areópago de Grandes Inspectores y Grandes Elegidos Caballeros Kadosh", abreviatura: "Areópago Kadosh", grado_tope: 30, grados_que_trabaja: [30], orden: 5, descripcion: "Grado XXX, Caballero Kadosch.", created_at: "2024-01-01T00:00:00Z" },
  { id: "cu_tribunal", logia_id: LOGIA_ID, nombre: "Soberano Tribunal de Grandes Jueces Inquisidores Comendadores", abreviatura: "Soberano Tribunal", grado_tope: 31, grados_que_trabaja: [31], orden: 6, descripcion: "Grado XXXI, Gran Inspector Inquisidor Comendador.", created_at: "2024-01-01T00:00:00Z" },
  { id: "cu_consistorio", logia_id: LOGIA_ID, nombre: "Muy Poderoso Consistorio de Sublimes Príncipes del Real Secreto", abreviatura: "Consistorio", grado_tope: 32, grados_que_trabaja: [32], orden: 7, descripcion: "Grado XXXII, Sublime Príncipe del Real Secreto.", created_at: "2024-01-01T00:00:00Z" },
  { id: "cu_supremo", logia_id: LOGIA_ID, nombre: "Supremo Consejo", abreviatura: "Supremo Consejo", grado_tope: 33, grados_que_trabaja: [33], orden: 8, descripcion: "Grado XXXIII, Soberano Gran Inspector General. Maneja toda la información de los cuerpos IV–XXXIII.", created_at: "2024-01-01T00:00:00Z" },
];

// ───────────────────────────── Talleres (unidades) ─────────────────────────────

const T = (id: string, cuerpo_id: string, nombre: string, numero: number | null): Taller => ({
  id, logia_id: LOGIA_ID, cuerpo_id, nombre, numero, oriente: "Santa Cruz", activo: true,
  created_at: "2024-01-01T00:00:00Z",
});

export const talleres: Taller[] = [
  T("ta_lealtad", "cu_perfeccion", "Lealtad", 1),
  T("ta_libertad", "cu_perfeccion", "Libertad", 2),
  T("ta_fortaleza", "cu_perfeccion", "Fortaleza", 6),
  T("ta_unidad", "cu_perfeccion", "Unidad", 12),
  T("ta_honorvirtud", "cu_perfeccion", "Honor y Virtud Ñandereko", 13),
  T("ta_grigota", "cu_rosacruz", "Estrella de Grigota", 1),
  T("ta_union", "cu_rosacruz", "Unión y Armonía", 7),
  T("ta_arcadia", "cu_tabernaculo", "Arcadia", 1),
  T("ta_solinvictus", "cu_sol", "Sol Invictus", 1),
  T("ta_paititi", "cu_kadosh", "Paititi", 1),
  T("ta_osiris", "cu_tribunal", "Osiris", 1),
  T("ta_lucero", "cu_consistorio", "Lucero del Alba", 2),
  T("ta_santoimperio", "cu_supremo", "Santo Imperio", null),
];

// ───────────────────────────── Cargos por cuerpo ─────────────────────────────

const CC = (cuerpo_id: string, nombres: string[]): CargoCuerpo[] =>
  nombres.map((nombre, i) => ({
    id: `cc_${cuerpo_id}_${i + 1}`, logia_id: LOGIA_ID, cuerpo_id, nombre, orden: i + 1,
  }));

export const cargosCuerpo: CargoCuerpo[] = [
  ...CC("cu_perfeccion", [
    "Tres Veces Poderoso Gran Maestro", "Primer Gran Inspector", "Segundo Gran Inspector",
    "Gran Orador", "Gran Secretario", "Gran Tesorero", "Gran Hospitalario",
    "Gran Maestro de Ceremonias", "Gran Experto", "Capitán de Guardias", "Guardia del Templo",
    "Guardia de los Sellos", "Maestro de Banquete", "Maestro de Armonía",
    "Inspector Litúrgico IV", "Inspector Litúrgico IX", "Inspector Litúrgico XIV",
  ]),
  ...CC("cu_rosacruz", [
    "Muy Sabio", "Muy Excelente Cab. 1er Gran Guardián", "Muy Excelente Cab. 2do Gran Guardián",
    "Muy Excelente Cab. de la Elocuencia", "Muy Excelente Cab. Maestro de Despacho",
    "Caballero Tesorero", "Caballero Hospitalario", "Caballero Gran Maestro de Ceremonias",
    "Caballero Gran Experto", "Caballero Guardián de la Torre", "Caballero Guardia de los Sellos",
    "Caballero Porta Estandarte", "Caballero de Banquetes", "Caballero de Armonía",
    "Inspector Litúrgico XVIII",
  ]),
  ...CC("cu_tabernaculo", [
    "Muy Poderoso Maestro", "Poderoso Primer Vigilante", "Poderoso Segundo Vigilante",
    "Caballero de la Elocuencia", "Canciller del Despacho", "Tesorero", "Hospitalario",
    "Maestro de Ceremonias", "Caballero Introductor", "Guardia del Consejo",
    "Maestro de Banquete", "Maestro de Armonía", "Inspector Litúrgico XXIV",
  ]),
  ...CC("cu_sol", [
    "Primer Gran Juez (Padre Adán)", "Segundo Gran Juez (Hermano Verdad y Secretario)",
    "Introductor, Hospitalario y Guardián del Santuario",
    "Caballero o Querubín Sol (Orador)", "Caballero o Querubín Luna (Sellos)",
    "Caballero o Querubín Marte (Ceremonia)", "Caballero o Querubín Mercurio (Tesorero)",
    "Caballero o Querubín Júpiter (Armas)", "Caballero o Querubín Venus (Armonía)",
    "Caballero o Querubín Saturno (Banquete)", "Inspector Litúrgico XXVIII",
  ]),
  ...CC("cu_kadosh", [
    "Muy Eminente Comendador", "Eminente Primer Gran Juez", "Eminente Segundo Gran Juez",
    "Excelente Orador", "Excelente Canciller", "Excelente Tesorero", "Excelente Hospitalario",
    "Venerable Maestro de Ceremonias", "Valiente Ayudante de Armas", "Valiente Capitán de Guardias",
    "Ilustre Guardia de los Sellos", "Caballero de Banquete", "Caballero de Armonía",
    "Inspector Litúrgico XXX",
  ]),
  ...CC("cu_tribunal", [
    "Muy Perfecto Presidente", "Primer Gran Inspector", "Segundo Gran Inspector",
    "Gran Orador Procurador General", "Gran Canciller Secretario", "Gran Tesorero",
    "Gran Hospitalario", "Primer Maestro de Ceremonias", "Segundo Maestro de Ceremonias",
    "Gran Capitán de Guardias", "Maestro de Banquetes", "Maestro de Armonía", "Inspector Litúrgico XXXI",
  ]),
  ...CC("cu_consistorio", [
    "Ilustre Comendador", "Primer Teniente Comendador", "Segundo Teniente Comendador",
    "Ministro de Estado", "Canciller Guardia de los Sellos", "Tesorero", "Hospitalario",
    "Maestro de Ceremonias", "Primer Experto", "Segundo Experto", "Capitán de Guardias",
    "Guardia Interno", "Maestro de Banquete", "Maestro de Armonía", "Inspector Litúrgico XXXII",
  ]),
  ...CC("cu_supremo", [
    "Soberano Gran Comendador", "Teniente Gran Comendador", "Gran Ministro de Estado",
    "Gran Secretario", "Gran Canciller Guarda de los Sellos", "Gran Tesorero",
    "Gran Secretario de Relaciones Exteriores", "Gran Secretario de Asuntos Culturales",
    "Gran Maestro de Ceremonias", "Gran Hospitalario", "Gran Capitán de Guardias",
    "Gran Porta Estandarte", "Gran Arquitecto Experto", "Gran Porta Espada",
    "Gran Maestro de Armonía", "Gran Maestro de Banquete",
  ]),
];

// ───────────────────────────── Miembros ─────────────────────────────

const M = (
  id: string, nombres: string, apellidos: string, grado: number,
  estado: Miembro["estado"], profesion: string, tel: string, codigo: string,
  cuerpo_id: string, ini: string, comp: string, maest: string,
  tratamiento: string | null = null,
): Miembro => ({
  id, logia_id: LOGIA_ID, nombres, apellidos,
  ci: null, fecha_nacimiento: null, email: `${id}@demo.taller.bo`,
  telefono: tel, direccion: null, profesion, foto_url: null,
  grado, estado, fecha_iniciacion: ini, fecha_companero: comp,
  fecha_maestro: maest, matricula: null, notas: null,
  created_at: "2024-01-01T00:00:00Z",
  codigo_masonico: codigo, cuerpo_id, tratamiento,
});

export const miembros: Miembro[] = [
  {
    id: "m_franco", logia_id: LOGIA_ID, nombres: "Oscar Antonio", apellidos: "Franco Vaca",
    ci: "1527358 S.C.", fecha_nacimiento: "1962-10-25", email: "tonin@cotas.com.bo",
    telefono: "+59177200070", direccion: "Calle Cochabamba No 780 Dpto. 4A",
    profesion: "Empresario", foto_url: null, grado: 33, estado: "activo",
    fecha_iniciacion: "1995-10-25", fecha_companero: "1997-04-30", fecha_maestro: "1998-08-12",
    matricula: null, notas: null, created_at: "2024-01-01T00:00:00Z",
    codigo_masonico: "SCMSC-B 1109", cuerpo_id: "cu_supremo",
    tratamiento: "Soberano Gran Inspector General 33° (Miembro Efectivo)",
  },
  M("m_subieta", "Raúl", "Subieta Áñez", 32, "activo", "Ingeniero Industrial", "+59177200071", "SCMSC-B 1140", "cu_consistorio", "1996-05-12", "1998-06-10", "1999-08-18", "Sublime Príncipe del Real Secreto 32°"),
  M("m_pinto", "Germán", "Pinto Roca", 30, "activo", "Médico", "+59177200072", "SCMSC-B 1210", "cu_kadosh", "1999-03-15", "2000-05-20", "2001-08-12", "Caballero Kadosch 30°"),
  M("m_arce", "Mauricio", "Arce Banegas", 18, "activo", "Arquitecto", "+59177200073", "SCMSC-B 1305", "cu_rosacruz", "2004-09-05", "2005-11-20", "2007-01-30", "Soberano Príncipe Rosacruz 18°"),
  M("m_soliz", "Iván", "Solíz Mendoza", 14, "activo", "Abogado", "+59177200074", "SCMSC-B 1402", "cu_perfeccion", "2010-02-20", "2011-04-10", "2012-06-25", "Gran Elegido Perfecto y Sublime Masón 14°"),
  M("m_mendez", "Carlos", "Méndez Saucedo", 9, "activo", "Contador", "+59177200075", "SCMSC-B 1455", "cu_perfeccion", "2013-03-12", "2014-05-18", "2015-07-22", "Maestro Elegido de los Nueve 9°"),
  M("m_rojas", "Diego", "Rojas Landívar", 4, "activo", "Ingeniero de Sistemas", "+59177200076", "SCMSC-B 1501", "cu_perfeccion", "2017-09-15", "2018-11-10", "2019-12-05", "Maestro Secreto 4°"),
  M("m_vega", "Sergio", "Vega Justiniano", 4, "activo", "Docente", "+59177200077", "SCMSC-B 1502", "cu_perfeccion", "2018-08-20", "2019-10-05", "2020-11-22", "Maestro Secreto 4°"),
];

// Pertenencia a talleres (N:M)
const MT = (miembro_id: string, taller_id: string): MiembroTaller => ({
  id: `mt_${miembro_id}_${taller_id}`, logia_id: LOGIA_ID, miembro_id, taller_id,
  desde: null, activo: true,
});

export const miembroTalleres: MiembroTaller[] = [
  MT("m_franco", "ta_lealtad"), MT("m_franco", "ta_grigota"), MT("m_franco", "ta_paititi"),
  MT("m_franco", "ta_lucero"), MT("m_franco", "ta_santoimperio"),
  MT("m_subieta", "ta_lealtad"), MT("m_subieta", "ta_lucero"),
  MT("m_pinto", "ta_lealtad"), MT("m_pinto", "ta_paititi"),
  MT("m_arce", "ta_lealtad"), MT("m_arce", "ta_grigota"),
  MT("m_soliz", "ta_lealtad"),
  MT("m_mendez", "ta_libertad"),
  MT("m_rojas", "ta_lealtad"),
  MT("m_vega", "ta_lealtad"),
];

// ───────────────────────────── Oficios (oficialidad vigente) ─────────────────────────────

export const oficios: Oficio[] = [
  { id: "of_1", logia_id: LOGIA_ID, miembro_id: "m_franco", cargo: "Gran Secretario", periodo: "2024-2026", desde: "2024-06-24", hasta: "2026-06-24", activo: true, cuerpo_id: "cu_supremo", taller_id: "ta_santoimperio", grado: 33 },
  { id: "of_2", logia_id: LOGIA_ID, miembro_id: "m_subieta", cargo: "Ilustre Comendador", periodo: "2024-2026", desde: "2024-06-24", hasta: "2026-06-24", activo: true, cuerpo_id: "cu_consistorio", taller_id: "ta_lucero", grado: 32 },
  { id: "of_3", logia_id: LOGIA_ID, miembro_id: "m_pinto", cargo: "Muy Eminente Comendador", periodo: "2024-2026", desde: "2024-06-24", hasta: "2026-06-24", activo: true, cuerpo_id: "cu_kadosh", taller_id: "ta_paititi", grado: 30 },
  { id: "of_4", logia_id: LOGIA_ID, miembro_id: "m_arce", cargo: "Muy Sabio", periodo: "2024-2026", desde: "2024-06-24", hasta: "2026-06-24", activo: true, cuerpo_id: "cu_rosacruz", taller_id: "ta_grigota", grado: 18 },
  { id: "of_5", logia_id: LOGIA_ID, miembro_id: "m_soliz", cargo: "Tres Veces Poderoso Gran Maestro", periodo: "2024-2026", desde: "2024-06-24", hasta: "2026-06-24", activo: true, cuerpo_id: "cu_perfeccion", taller_id: "ta_lealtad", grado: 14 },
  { id: "of_6", logia_id: LOGIA_ID, miembro_id: "m_franco", cargo: "Inspector Litúrgico XIV", periodo: "2024-2026", desde: "2024-06-24", hasta: "2026-06-24", activo: true, cuerpo_id: "cu_perfeccion", taller_id: "ta_lealtad", grado: 14 },
];

// ───────────────────────────── Tenidas ─────────────────────────────

export const tenidas: Tenida[] = [
  { id: "ten_iv", logia_id: LOGIA_ID, fecha: "2026-06-05T20:00:00Z", tipo: "ordinaria", grado: 4, lugar: "Templo Escocés", orden_del_dia: "Instrucción del grado IV · Lectura de balaustrada · Cuestionario del Inspector Litúrgico", estado: "realizada", created_at: "2026-05-20T00:00:00Z", cuerpo_id: "cu_perfeccion", taller_id: "ta_lealtad" },
  { id: "ten_ix", logia_id: LOGIA_ID, fecha: "2026-06-12T20:00:00Z", tipo: "ordinaria", grado: 9, lugar: "Templo Escocés", orden_del_dia: "Cámara del grado IX · Trabajo del Q∴H∴ Méndez", estado: "realizada", created_at: "2026-05-25T00:00:00Z", cuerpo_id: "cu_perfeccion", taller_id: "ta_libertad" },
  { id: "ten_xiv", logia_id: LOGIA_ID, fecha: "2026-06-26T20:00:00Z", tipo: "ordinaria", grado: 14, lugar: "Templo Escocés", orden_del_dia: "Tenida de Perfección grado XIV · Balaustrada", estado: "programada", created_at: "2026-06-05T00:00:00Z", cuerpo_id: "cu_perfeccion", taller_id: "ta_lealtad" },
  { id: "ten_xviii", logia_id: LOGIA_ID, fecha: "2026-06-20T20:00:00Z", tipo: "magna", grado: 18, lugar: "Templo Rosacruz", orden_del_dia: "Tenida del Capítulo Rosacruz · Exaltación al grado XVIII", estado: "realizada", created_at: "2026-06-01T00:00:00Z", cuerpo_id: "cu_rosacruz", taller_id: "ta_grigota" },
  { id: "ten_xxx", logia_id: LOGIA_ID, fecha: "2026-07-03T20:00:00Z", tipo: "ordinaria", grado: 30, lugar: "Areópago", orden_del_dia: "Tenida del Areópago Kadosh", estado: "programada", created_at: "2026-06-10T00:00:00Z", cuerpo_id: "cu_kadosh", taller_id: "ta_paititi" },
];

// ───────────────────────────── Asistencias ─────────────────────────────

const asis = (tenida: string, miembro: string, estado: Asistencia["estado"]): Asistencia => ({
  id: `as_${tenida}_${miembro}`, tenida_id: tenida, miembro_id: miembro,
  visitante_nombre: null, visitante_logia: null, estado, es_visitante: false,
});

export const asistencias: Asistencia[] = [
  // Tenida grado IV: pueden asistir IV..XXXIII
  asis("ten_iv", "m_franco", "presente"), asis("ten_iv", "m_subieta", "presente"),
  asis("ten_iv", "m_pinto", "justificado"), asis("ten_iv", "m_arce", "presente"),
  asis("ten_iv", "m_soliz", "presente"), asis("ten_iv", "m_mendez", "presente"),
  asis("ten_iv", "m_rojas", "presente"), asis("ten_iv", "m_vega", "ausente"),
  // Tenida grado IX
  asis("ten_ix", "m_franco", "presente"), asis("ten_ix", "m_soliz", "presente"),
  asis("ten_ix", "m_mendez", "presente"), asis("ten_ix", "m_arce", "presente"),
  // Tenida grado XVIII
  asis("ten_xviii", "m_franco", "presente"), asis("ten_xviii", "m_subieta", "presente"),
  asis("ten_xviii", "m_pinto", "presente"), asis("ten_xviii", "m_arce", "presente"),
];

// ───────────────────────────── Óbolos / Tesorería ─────────────────────────────

const obolo = (id: string, miembro: string, estado: Obolo["estado"], pago: string | null): Obolo => ({
  id, logia_id: LOGIA_ID, miembro_id: miembro, periodo: "2026-06", concepto: "Capitación",
  monto: 200, moneda: "BOB", estado, fecha_vencimiento: "2026-06-10", fecha_pago: pago,
  metodo: pago ? "Transferencia" : null, created_at: "2026-06-01T00:00:00Z",
});

export const obolos: Obolo[] = [
  obolo("ob_1", "m_franco", "pagado", "2026-06-03"),
  obolo("ob_2", "m_subieta", "pagado", "2026-06-05"),
  obolo("ob_3", "m_pinto", "pendiente", null),
  obolo("ob_4", "m_arce", "mora", null),
  obolo("ob_5", "m_soliz", "pagado", "2026-06-06"),
  obolo("ob_6", "m_mendez", "pendiente", null),
  obolo("ob_7", "m_rojas", "pagado", "2026-06-04"),
  obolo("ob_8", "m_vega", "pendiente", null),
];

export const movimientos: Movimiento[] = [
  { id: "mv_1", logia_id: LOGIA_ID, tipo: "ingreso", categoria: "Capitación", descripcion: "Capitaciones junio", monto: 800, moneda: "BOB", fecha: "2026-06-06", miembro_id: null, obolo_id: null, registrado_por: "m_franco", es_beneficencia: false, created_at: "2026-06-06T00:00:00Z" },
  { id: "mv_2", logia_id: LOGIA_ID, tipo: "ingreso", categoria: "Tronco de Beneficencia", descripcion: "Recolección tenida XVIII", monto: 450, moneda: "BOB", fecha: "2026-06-20", miembro_id: null, obolo_id: null, registrado_por: "m_franco", es_beneficencia: true, created_at: "2026-06-20T00:00:00Z" },
  { id: "mv_3", logia_id: LOGIA_ID, tipo: "egreso", categoria: "Alquiler", descripcion: "Alquiler del Templo Escocés - junio", monto: 1500, moneda: "BOB", fecha: "2026-06-01", miembro_id: null, obolo_id: null, registrado_por: "m_franco", es_beneficencia: false, created_at: "2026-06-01T00:00:00Z" },
];

// ───────────────────────────── Planchas / Balaustradas (escocismo) ─────────────────────────────

export const planchas: Plancha[] = [
  { id: "pl_1", logia_id: LOGIA_ID, titulo: "El Discernimiento", autor_id: "m_rojas", grado: 4, tema: "Filosofía del grado IV", resumen: "El deber del silencio y la reflexión del Maestro Secreto.", archivo_url: null, tenida_id: "ten_iv", estado: "presentada", fecha: "2026-06-05", created_at: "2026-06-05T00:00:00Z", cuerpo_id: "cu_perfeccion", taller_id: "ta_lealtad" },
  { id: "pl_2", logia_id: LOGIA_ID, titulo: "Deberes y Obligaciones del Maestro Elegido", autor_id: "m_mendez", grado: 9, tema: "Grado IX", resumen: "La justicia y la responsabilidad en el grado IX.", archivo_url: null, tenida_id: "ten_ix", estado: "aprobada", fecha: "2026-06-12", created_at: "2026-06-12T00:00:00Z", cuerpo_id: "cu_perfeccion", taller_id: "ta_libertad" },
  { id: "pl_3", logia_id: LOGIA_ID, titulo: "El Simbolismo del Pan y del Vino", autor_id: "m_arce", grado: 18, tema: "Grado XVIII", resumen: "La cena mística y el ágora rosacruz.", archivo_url: null, tenida_id: "ten_xviii", estado: "aprobada", fecha: "2026-06-20", created_at: "2026-06-20T00:00:00Z", cuerpo_id: "cu_rosacruz", taller_id: "ta_grigota" },
];

// ───────────────────────────── Actas ─────────────────────────────

export const actas: Acta[] = [
  { id: "ac_iv", logia_id: LOGIA_ID, tenida_id: "ten_iv", contenido: "Siendo las 20:00 horas se abren los trabajos en el grado IV...\n\nSe dio lectura a la balaustrada del Q∴H∴ Rojas «El Discernimiento».\n\nEl Inspector Litúrgico completó su cuestionario reglamentario.\n\nSe cerraron los trabajos a las 22:00.", audio_url: null, transcripcion: null, estado: "aprobada", aprobada_por: "m_franco", created_at: "2026-06-06T00:00:00Z", grado: 4, cuerpo_id: "cu_perfeccion", taller_id: "ta_lealtad", pdf_url: null, cuestionario_id: "ql_iv" },
  { id: "ac_xviii", logia_id: LOGIA_ID, tenida_id: "ten_xviii", contenido: "Tenida magna del Sublime Capítulo Rosacruz. Se procedió a la exaltación al grado XVIII...", audio_url: null, transcripcion: null, estado: "revision", aprobada_por: null, created_at: "2026-06-21T00:00:00Z", grado: 18, cuerpo_id: "cu_rosacruz", taller_id: "ta_grigota", pdf_url: null, cuestionario_id: null },
];

export const cuestionarios: CuestionarioLiturgico[] = [
  { id: "ql_iv", logia_id: LOGIA_ID, tenida_id: "ten_iv", acta_id: "ac_iv", inspector_id: "m_franco", respuestas: { "¿Se cumplió el ritual del grado correctamente?": "Sí", "¿Hubo quórum reglamentario?": "Sí", "¿Se respetó el orden del día?": "Sí" }, observaciones: "Tenida desarrollada con corrección litúrgica.", estado: "completado", created_at: "2026-06-05T22:30:00Z" },
];

// ───────────────────────────── Certificados / Diplomas ─────────────────────────────

export const certificados: Certificado[] = [
  { id: "ce_1", logia_id: LOGIA_ID, miembro_id: "m_rojas", tipo: "grado", tenida_id: "ten_iv", titulo: "Diploma de grado IV", descripcion: "Maestro Secreto", pdf_url: null, codigo: "SCMSC-IV-0001", emitido: "2026-06-06", created_at: "2026-06-06T00:00:00Z" },
];

// ───────────────────────────── Blog / Portal público ─────────────────────────────

export const posts: Post[] = [
  { id: "po_1", logia_id: LOGIA_ID, titulo: "El Rito Escocés Antiguo y Aceptado", slug: "rito-escoces-antiguo-aceptado", extracto: "Los grados filosóficos del IV al XXXIII.", contenido: "El Rito Escocés Antiguo y Aceptado (REAA) es un sistema de grados que profundiza la enseñanza simbólica...", portada_url: null, publicado: true, publico: true, autor_id: "m_franco", fecha: "2026-05-01", created_at: "2026-05-01T00:00:00Z" },
  { id: "po_2", logia_id: LOGIA_ID, titulo: "El Supremo Consejo de Santa Cruz", slug: "supremo-consejo-santa-cruz", extracto: "Estructura y cuerpos del escocismo en el Oriente de Santa Cruz.", contenido: "El Supremo Consejo Masónico de Santa Cruz administra los cuerpos del grado IV al XXXIII...", portada_url: null, publicado: true, publico: true, autor_id: "m_franco", fecha: "2026-04-15", created_at: "2026-04-15T00:00:00Z" },
];

export const recordatorios: Recordatorio[] = [
  { id: "re_1", logia_id: LOGIA_ID, miembro_id: "m_arce", tipo: "obolo", canal: "whatsapp", mensaje: "Q∴H∴ Mauricio, le recordamos fraternalmente su capitación pendiente (Bs 200). T∴A∴F∴", estado: "pendiente", programado_para: "2026-06-22T14:00:00Z", enviado_at: null, created_at: "2026-06-21T00:00:00Z" },
  { id: "re_2", logia_id: LOGIA_ID, miembro_id: null, tipo: "citacion", canal: "whatsapp", mensaje: "Se cita a Tenida de Perfección grado XIV el 26/06 a horas 20:00.", estado: "pendiente", programado_para: "2026-06-24T14:00:00Z", enviado_at: null, created_at: "2026-06-21T00:00:00Z" },
];

// ───────────────────────────── Hoja de Vida (m_franco) ─────────────────────────────

export const fichas: MiembroFicha[] = [
  {
    id: "fi_franco", logia_id: LOGIA_ID, miembro_id: "m_franco",
    apellido_paterno: "Franco", apellido_materno: "Vaca", grupo_sanguineo: "A+",
    lugar_nacimiento: "Santa Cruz", nacionalidad: "Boliviana", idioma: "Español",
    estado_civil: "Divorciado", donador_sangre: true, donador_medula: false, donador_organos: true,
    padre_nombre: "Antonio Vicente Franco Monasterio", madre_nombre: "Mercedes Yolanda Vaca El Hage",
    ciudad: "Santa Cruz de la Sierra", telefono_domicilio: "(3) 3520780",
    situacion_laboral: "Independiente", areas_especializacion: "Gestión empresarial",
    trabajo_lugar: null, trabajo_cargo: null, trabajo_telefono: null,
    trabajo_direccion: null, trabajo_ciudad: "Santa Cruz de la Sierra",
    pareja_nombre: null, pareja_contacto: null, created_at: "2024-01-01T00:00:00Z",
  },
];

export const hijos: MiembroHijo[] = [
  { id: "hi_1", logia_id: LOGIA_ID, miembro_id: "m_franco", apellidos: "Franco Amelunge", nombres: "Oscar Antonio", fecha_nacimiento: "1986-12-26", sexo: "Masculino" },
  { id: "hi_2", logia_id: LOGIA_ID, miembro_id: "m_franco", apellidos: "Franco Amelunge", nombres: "María Laura", fecha_nacimiento: "1989-04-03", sexo: "Femenino" },
  { id: "hi_3", logia_id: LOGIA_ID, miembro_id: "m_franco", apellidos: "Franco Ortiz", nombres: "Ezequiel", fecha_nacimiento: "2002-01-18", sexo: "Masculino" },
  { id: "hi_4", logia_id: LOGIA_ID, miembro_id: "m_franco", apellidos: "Franco Ortiz", nombres: "Isabella", fecha_nacimiento: "2004-05-07", sexo: "Femenino" },
];

export const estudios: MiembroEstudio[] = [
  { id: "es_1", logia_id: LOGIA_ID, miembro_id: "m_franco", nivel: "universitario", institucion: "Universidad Autónoma Gabriel René Moreno", titulo: "Administración de Empresas", ciudad_pais: "Santa Cruz, Bolivia", anio: 1985 },
];

export const registrosSimbolismo: RegistroSimbolismo[] = [
  {
    id: "rs_franco", logia_id: LOGIA_ID, miembro_id: "m_franco",
    logia_iniciacion: "Llanos de Grigota N° 26", valle: "Santa Cruz", rito: "REAA",
    fecha_iniciacion: "1995-10-25", fecha_aumento_salario: "1997-04-30", fecha_exaltacion: "1998-08-12",
    logia_aumento: "Llanos de Grigota N° 26", logia_exaltacion: "Llanos de Grigota N° 26",
    afiliacion_rls: "Nikola Tesla 3,6,9 N° 121", cenit: "Santa Cruz",
    fecha_afiliacion: "2025-07-13", ritual: null,
  },
];

const CS = (id: string, gestion: string, cargo: string, logia: string): CargoSimbolismo => ({
  id, logia_id: LOGIA_ID, miembro_id: "m_franco", gestion, cargo, logia,
});

export const cargosSimbolismo: CargoSimbolismo[] = [
  CS("cs_1", "1999", "Guarda Templo", "Llanos de Grigota N° 26"),
  CS("cs_2", "2000", "Hospitalario", "Llanos de Grigota N° 26"),
  CS("cs_3", "2001", "Orador", "Llanos de Grigota N° 26"),
  CS("cs_4", "2003", "Segundo Vigilante", "Llanos de Grigota N° 26"),
  CS("cs_5", "2004", "Primer Vigilante", "Llanos de Grigota N° 26"),
  CS("cs_6", "2005", "Venerable Maestro", "Llanos de Grigota N° 26"),
  CS("cs_7", "2021", "Inmediato Past Master", "Nikola Tesla 3,6,9 N° 121"),
  CS("cs_8", "2023", "Primer Vigilante", "Nikola Tesla 3,6,9 N° 121"),
];

export const registrosYork: RegistroYork[] = [];
export const cargosYork: CargoYork[] = [];

const RE = (id: string, grado: number, cuerpo_id: string | null, taller: string, fecha: string, diploma: string): RegistroEscocismo => ({
  id, logia_id: LOGIA_ID, miembro_id: "m_franco", grado, cuerpo_id, taller,
  fecha_promocion: fecha, numero_diploma: diploma, cenit: "Santa Cruz",
});

export const registrosEscocismo: RegistroEscocismo[] = [
  RE("re_iv", 4, "cu_perfeccion", "Lealtad N° 06", "2000-04-24", "—"),
  RE("re_ix", 9, "cu_perfeccion", "Lealtad N° 06", "2002-03-25", "—"),
  RE("re_xiv", 14, "cu_perfeccion", "Lealtad N° 06", "2007-02-26", "—"),
  RE("re_xviii", 18, "cu_rosacruz", "Estrella de Grigota N° 04", "2010-10-18", "—"),
  RE("re_xxiv", 24, "cu_tabernaculo", "Arcadia N° 01", "2012-06-29", "238"),
  RE("re_xxviii", 28, "cu_sol", "Sol Invictus N° 01", "2012-06-29", "238"),
  RE("re_xxx", 30, "cu_kadosh", "Paititi N° 01", "2013-06-03", "535"),
  RE("re_xxxi", 31, "cu_tribunal", "Lucero del Alba N° 01", "2014-11-07", "923"),
  RE("re_xxxii", 32, "cu_consistorio", "Lucero del Alba N° 01", "2015-04-14", "992"),
  RE("re_xxxiii", 33, "cu_supremo", "Supremo Consejo", "2020-11-05", "Decreto-12-2020"),
];

const CE = (id: string, gestion: string, grado: number | null, cargo: string, cuerpo: string): CargoEscocismo => ({
  id, logia_id: LOGIA_ID, miembro_id: "m_franco", gestion, grado, cargo, cuerpo,
});

export const cargosEscocismo: CargoEscocismo[] = [
  CE("ce_e1", "2008-2009", 14, "Experto", "Lealtad N° 6"),
  CE("ce_e2", "2010-2011", 18, "Orador", "Lealtad N° 6"),
  CE("ce_e3", "2012", 18, "Primer Vigilante", "Lealtad N° 01"),
  CE("ce_e4", "2013", 30, "Tres Veces Poderoso Gran Maestro", "Lealtad N° 01"),
  CE("ce_e5", "2015", 31, "Eminente Segundo Gran Juez", "Paitití N° 01"),
  CE("ce_e6", "2017", 33, "Gran Inspector Litúrgico Grado IX", "Libertad N° 02"),
  CE("ce_e7", "2021", 33, "Gran Maestro de Ceremonia", "Supremo Consejo"),
  CE("ce_e8", "2023-2026", 33, "Gran Secretario", "Supremo Consejo"),
];

const BA = (id: string, fecha: string, grado: number, cuerpo: string, nombre: string): Balaustrada => ({
  id, logia_id: LOGIA_ID, miembro_id: "m_franco", fecha, grado, cuerpo, nombre,
});

export const balaustradas: Balaustrada[] = [
  BA("ba_1", "1999-2000", 4, "Lealtad N° 6", "El Discernimiento"),
  BA("ba_2", "2000-2001", 4, "Lealtad N° 6", "El Poder del Silencio"),
  BA("ba_3", "2001-2002", 9, "Lealtad N° 6", "Deberes y Obligaciones del Maestro Secreto"),
  BA("ba_4", "2008-2009", 14, "Lealtad N° 6", "La Medida del Hombre"),
  BA("ba_5", "2010-2011", 18, "Estrella de Grigota N° 01", "La Exaltación al Grado XVIII"),
  BA("ba_6", "2014", 30, "Paititi N° 01", "La Relación entre Templarios y Cristianos"),
  BA("ba_7", "2016", 32, "Lucero del Alba N° 01", "La Armonía Interior"),
  BA("ba_8", "2022", 33, "Supremo Consejo", "Reflexión sobre mi Compromiso y Responsabilidad como Masón"),
];

/** Perfil demo: Gran Secretario 33° (admin) con sesión iniciada. */
export const profileDemo: Profile = {
  id: "prof_demo",
  logia_id: LOGIA_ID,
  miembro_id: "m_franco",
  rol: "admin",
  email: "tonin@cotas.com.bo",
  created_at: "2024-01-01T00:00:00Z",
};
