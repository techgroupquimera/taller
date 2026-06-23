/**
 * Lógica PURA del módulo Certificados.
 *
 * Funciones sin dependencias de React, Next ni el repo: reciben datos por
 * parámetro y devuelven valores. Así se pueden testear en aislamiento y
 * reusar tanto desde la página (Server Component) como desde el route handler
 * del PDF.
 *
 * Cubre: cálculo de totales por tipo, ordenamientos, búsqueda/filtrado de la
 * lista, conteo por tipo, generación de códigos de verificación únicos, armado
 * de la URL pública de verificación y render de las plantillas de diploma
 * (presencia / grado / aniversario).
 */
import {
  GRADO_LABEL,
  GRADO_ABREV,
  type Certificado,
  type Miembro,
  type Tenida,
  type TipoCertificado,
} from "@/lib/types";

// ───────────────────────────── Etiquetas seguras ─────────────────────────────

/** Etiqueta legible del tipo de certificado. */
export const TIPO_CERTIFICADO_NOMBRE: Record<TipoCertificado, string> = {
  presencia: "Presencia",
  grado: "Grado",
  aniversario: "Aniversario",
};

/** Etiqueta de grado tolerante a grados fuera del mapa (4..33). */
export function gradoNombreSeguro(grado: number): string {
  return GRADO_LABEL[grado] ?? `${grado}°`;
}

/** Abreviatura de grado tolerante a grados fuera del mapa. */
export function gradoAbrevSeguro(grado: number): string {
  return GRADO_ABREV[grado] ?? `${grado}°`;
}

/** Nombre completo de un hermano. Pura: no depende de @/lib/format. */
export function nombreCompletoMiembro(
  m: Pick<Miembro, "nombres" | "apellidos">
): string {
  return `${m.nombres} ${m.apellidos}`.trim();
}

// ───────────────────────────── Códigos de verificación ───────────────────────

/** Prefijo del código por tipo de certificado. */
export const PREFIJO_TIPO: Record<TipoCertificado, string> = {
  presencia: "PRE",
  grado: "GRA",
  aniversario: "ANI",
};

/**
 * Genera un código de verificación único con formato LO7-<PREFIJO>-####.
 * Es pura: recibe los códigos ya usados por parámetro, en vez de leer del repo.
 *
 * @param tipo tipo de certificado (define el prefijo)
 * @param usados colección de códigos ya emitidos (para evitar colisiones)
 * @returns código nuevo, garantizado fuera de `usados`
 */
export function generarCodigoUnico(
  tipo: TipoCertificado,
  usados: Iterable<string>
): string {
  const prefijo = PREFIJO_TIPO[tipo];
  const set = new Set(usados);
  const delTipo = [...set].filter((c) =>
    c.startsWith(`LO7-${prefijo}-`)
  ).length;

  let n = delTipo + 1;
  let codigo = `LO7-${prefijo}-${String(n).padStart(4, "0")}`;
  while (set.has(codigo)) {
    n += 1;
    codigo = `LO7-${prefijo}-${String(n).padStart(4, "0")}`;
  }
  return codigo;
}

/** Normaliza un código tal como lo tipearía un verificador (trim + mayúsculas). */
export function normalizarCodigo(codigo: string): string {
  return codigo.trim().toUpperCase();
}

/**
 * Ruta pública de verificación para un código. Sin host: relativa a la app.
 * @example rutaVerificacion("LO7-PRE-0001") → "/verificar/LO7-PRE-0001"
 */
export function rutaVerificacion(codigo: string): string {
  return `/verificar/${encodeURIComponent(codigo)}`;
}

/**
 * URL pública absoluta de verificación. Si no se pasa `baseUrl`, devuelve la
 * ruta relativa. Útil para imprimir el enlace en el bloque de verificación del
 * PDF.
 * @param codigo código de verificación
 * @param baseUrl origen p.ej. "https://taller.example.com" (sin barra final)
 */
export function urlVerificacion(codigo: string, baseUrl?: string | null): string {
  const ruta = rutaVerificacion(codigo);
  if (!baseUrl) return ruta;
  return `${baseUrl.replace(/\/+$/, "")}${ruta}`;
}

// ───────────────────────────── Totales / estadística ─────────────────────────

export interface EstadisticasCertificados {
  total: number;
  presencia: number;
  grado: number;
  aniversario: number;
  /** Porcentaje 0..100 de cada tipo sobre el total. */
  porcentajePresencia: number;
  porcentajeGrado: number;
  porcentajeAniversario: number;
}

/** Cuenta los certificados de un tipo dado. */
export function contarPorTipo(
  certificados: Certificado[],
  tipo: TipoCertificado
): number {
  return certificados.filter((c) => c.tipo === tipo).length;
}

/** Porcentaje entero 0..100 de `parte` sobre `total` (0 si total es 0). */
export function porcentaje(parte: number, total: number): number {
  return total === 0 ? 0 : Math.round((parte / total) * 100);
}

/** Calcula las estadísticas del tablero de certificados. */
export function calcularEstadisticasCertificados(
  certificados: Certificado[]
): EstadisticasCertificados {
  const total = certificados.length;
  const presencia = contarPorTipo(certificados, "presencia");
  const grado = contarPorTipo(certificados, "grado");
  const aniversario = contarPorTipo(certificados, "aniversario");
  return {
    total,
    presencia,
    grado,
    aniversario,
    porcentajePresencia: porcentaje(presencia, total),
    porcentajeGrado: porcentaje(grado, total),
    porcentajeAniversario: porcentaje(aniversario, total),
  };
}

// ───────────────────────────── Ordenamientos / filtros ───────────────────────

/**
 * Ordena los certificados por fecha de emisión, descendente (más reciente
 * primero). No muta el arreglo de entrada.
 */
export function ordenarCertificadosPorEmision(
  certificados: Certificado[]
): Certificado[] {
  return [...certificados].sort(
    (a, b) => new Date(b.emitido).getTime() - new Date(a.emitido).getTime()
  );
}

/**
 * Hermanos elegibles para certificar (excluye fallecidos e irradiados),
 * ordenados alfabéticamente por nombre completo. No muta la entrada.
 */
export function miembrosElegibles(miembros: Miembro[]): Miembro[] {
  return miembros
    .filter((m) => m.estado !== "fallecido" && m.estado !== "irradiado")
    .sort((a, b) =>
      nombreCompletoMiembro(a).localeCompare(nombreCompletoMiembro(b), "es")
    );
}

/** Tenidas ordenadas por fecha descendente. No muta la entrada. */
export function tenidasOrdenadas(tenidas: Tenida[]): Tenida[] {
  return [...tenidas].sort(
    (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
  );
}

// ───────────────────────────── Búsqueda ──────────────────────────────────────

/** Normaliza para búsqueda: minúsculas y sin tildes/diacríticos. */
export function normalizarBusqueda(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}

/**
 * Filtra certificados por término de búsqueda libre. Coincide contra el código,
 * el título, la descripción, el tipo (etiqueta) y el nombre del hermano. Sin
 * término (vacío/espacios) devuelve la lista tal cual. No muta la entrada.
 *
 * @param certificados lista a filtrar
 * @param termino texto buscado (libre, insensible a mayúsculas y tildes)
 * @param miembrosPorId mapa id→miembro para buscar por nombre del hermano
 */
export function buscarCertificados(
  certificados: Certificado[],
  termino: string,
  miembrosPorId?: Map<string, Miembro>
): Certificado[] {
  const q = normalizarBusqueda(termino ?? "");
  if (q === "") return [...certificados];

  return certificados.filter((c) => {
    const m = miembrosPorId?.get(c.miembro_id) ?? null;
    const partes = [
      c.codigo,
      c.titulo,
      c.descripcion ?? "",
      TIPO_CERTIFICADO_NOMBRE[c.tipo] ?? c.tipo,
      m ? nombreCompletoMiembro(m) : "",
    ];
    return partes.some((p) => normalizarBusqueda(p).includes(q));
  });
}

// ───────────────────────────── Generación de CSV ─────────────────────────────

/** Escapa un campo para CSV (comillas, comas, saltos de línea). */
export function escaparCsv(valor: string): string {
  if (/[",\n\r]/.test(valor)) {
    return `"${valor.replace(/"/g, '""')}"`;
  }
  return valor;
}

/**
 * Serializa el listado de certificados a CSV (separador coma). Encabezado fijo:
 * Código, Hermano, Tipo, Título, Emitido. Determinista y pura.
 * @param certificados lista (se exporta en el orden recibido)
 * @param miembrosPorId mapa id→miembro para resolver el nombre del hermano
 */
export function certificadosACsv(
  certificados: Certificado[],
  miembrosPorId?: Map<string, Miembro>
): string {
  const cabecera = ["Código", "Hermano", "Tipo", "Título", "Emitido"];
  const filas = certificados.map((c) => {
    const m = miembrosPorId?.get(c.miembro_id) ?? null;
    return [
      c.codigo,
      m ? nombreCompletoMiembro(m) : "",
      TIPO_CERTIFICADO_NOMBRE[c.tipo] ?? c.tipo,
      c.titulo,
      c.emitido,
    ]
      .map((v) => escaparCsv(String(v)))
      .join(",");
  });
  return [cabecera.map(escaparCsv).join(","), ...filas].join("\r\n");
}

// ───────────────────────────── Plantillas de diploma ─────────────────────────

/**
 * Bloques de texto ceremonial que distinguen la plantilla del diploma según
 * el tipo de certificado. Cada tipo tiene su subtítulo, su leyenda de cuerpo
 * y su descripción por defecto cuando el emisor no escribe una propia.
 */
export interface PlantillaDiploma {
  /** Tipo al que pertenece esta plantilla. */
  tipo: TipoCertificado;
  /** Subtítulo bajo el título (p.ej. "Certificado de grado"). */
  subtitulo: string;
  /** Leyenda ceremonial que introduce el nombre del hermano. */
  leyenda: string;
  /** Encabezado del bloque del cuerpo (varía por tipo). */
  encabezadoCuerpo: string;
}

/** Subtítulo según tipo. */
export const TIPO_CERTIFICADO_SUBTITULO: Record<TipoCertificado, string> = {
  presencia: "Certificado de Presencia",
  grado: "Certificado de Grado",
  aniversario: "Certificado de Aniversario",
};

/** Texto ceremonial que encabeza el cuerpo del diploma según el tipo. */
export const TIPO_CERTIFICADO_LEYENDA_TXT: Record<TipoCertificado, string> = {
  presencia:
    "deja constancia de la presencia del Q∴H∴ abajo nombrado en los trabajos del Taller",
  grado:
    "reconoce y proclama la regularidad del grado conferido al Q∴H∴ abajo nombrado",
  aniversario:
    "honra al Q∴H∴ abajo nombrado con ocasión de su aniversario masónico",
};

/** Encabezado del bloque de cuerpo, distinto por tipo de certificado. */
export const TIPO_CERTIFICADO_ENCABEZADO_CUERPO: Record<
  TipoCertificado,
  string
> = {
  presencia: "Por su asidua presencia en los trabajos del Taller",
  grado: "En reconocimiento del grado regularmente conferido",
  aniversario: "En memoria y honor de su aniversario masónico",
};

/**
 * Construye la plantilla (subtítulo + leyenda + encabezado de cuerpo) para un
 * tipo de certificado. Pura y determinista: mismo tipo → misma plantilla.
 * Distingue presencia / grado / aniversario.
 */
export function plantillaDiplomaPorTipo(tipo: TipoCertificado): PlantillaDiploma {
  return {
    tipo,
    subtitulo: TIPO_CERTIFICADO_SUBTITULO[tipo],
    leyenda: TIPO_CERTIFICADO_LEYENDA_TXT[tipo],
    encabezadoCuerpo: TIPO_CERTIFICADO_ENCABEZADO_CUERPO[tipo],
  };
}

/** Fecha larga es-BO. Pura: no depende de @/lib/format. */
export function fechaLargaCertificado(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-BO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface DatosDiploma {
  certificado: Certificado;
  miembro?: Pick<Miembro, "nombres" | "apellidos" | "grado"> | null;
  /** Nombre de la logia (p.ej. "Luz del Oriente"). */
  logiaNombre?: string | null;
  /** Número de la logia. */
  logiaNumero?: number | null;
  /** Oriente (p.ej. "Santa Cruz de la Sierra"). */
  oriente?: string | null;
  /** Potencia (p.ej. "Gran Logia de Bolivia"). */
  potencia?: string | null;
  /** Lema de la logia. */
  lema?: string | null;
  /** Fecha (ISO) de la tenida vinculada, si la hay. */
  tenidaFecha?: string | null;
  /** Origen público para construir la URL de verificación absoluta. */
  baseUrl?: string | null;
}

/** Campos ya resueltos y listos para pintar en el PDF/HTML del diploma. */
export interface ContenidoDiploma {
  potencia: string;
  encabezadoLogia: string;
  lema: string;
  titulo: string;
  subtitulo: string;
  leyendaCompleta: string;
  encabezadoCuerpo: string;
  nombre: string;
  gradoTexto: string | null;
  descripcion: string | null;
  orienteTexto: string;
  codigo: string;
  /** URL pública de verificación (absoluta si hay baseUrl, si no relativa). */
  urlVerificacion: string;
  rutaVerificacion: string;
}

/**
 * Resuelve TODO el contenido textual del diploma a partir de los datos crudos,
 * aplicando la plantilla del tipo (presencia / grado / aniversario) y el bloque
 * de verificación con la URL pública. Pura y determinista.
 *
 * El route handler del PDF y la verificación pueden consumir este mismo objeto,
 * garantizando que la plantilla por tipo y el código de verificación coincidan.
 */
export function construirContenidoDiploma(datos: DatosDiploma): ContenidoDiploma {
  const { certificado } = datos;
  const nombre = datos.miembro
    ? nombreCompletoMiembro(datos.miembro)
    : "Hermano del Taller";
  const gradoTexto = datos.miembro
    ? `${gradoAbrevSeguro(datos.miembro.grado)} · ${gradoNombreSeguro(datos.miembro.grado)}`
    : null;

  const nombreLogia = datos.logiaNombre?.trim() || "Luz del Oriente";
  const numero = datos.logiaNumero ?? 7;
  const oriente = datos.oriente?.trim() || "Santa Cruz de la Sierra";
  const potencia = datos.potencia?.trim() || "Gran Logia de Bolivia";
  const lema = datos.lema?.trim() || "Ciencia, Justicia, Trabajo";

  const plantilla = plantillaDiplomaPorTipo(certificado.tipo);

  const descripcion =
    certificado.descripcion?.trim() ||
    (datos.tenidaFecha
      ? `Otorgado con ocasión de la tenida del ${fechaLargaCertificado(datos.tenidaFecha)}.`
      : null);

  const leyendaCompleta = `La Resp∴ Log∴ ${nombreLogia} N° ${numero}, ${plantilla.leyenda}:`;

  const orienteTexto =
    `Dado en el valle y Oriente de ${oriente}, a los ` +
    `${fechaLargaCertificado(certificado.emitido)} (e∴v∴).`;

  return {
    potencia,
    encabezadoLogia: `Resp∴ Log∴ ${nombreLogia} N° ${numero}`,
    lema,
    titulo: certificado.titulo,
    subtitulo: plantilla.subtitulo,
    leyendaCompleta,
    encabezadoCuerpo: plantilla.encabezadoCuerpo,
    nombre,
    gradoTexto,
    descripcion,
    orienteTexto,
    codigo: certificado.codigo,
    urlVerificacion: urlVerificacion(certificado.codigo, datos.baseUrl),
    rutaVerificacion: rutaVerificacion(certificado.codigo),
  };
}
