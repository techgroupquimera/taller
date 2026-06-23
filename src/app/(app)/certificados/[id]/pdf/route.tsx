/**
 * Route Handler GET /certificados/[id]/pdf
 * Renderiza un diploma digno en PDF con @react-pdf/renderer (renderToBuffer).
 * Marco, escudo ⟁ (Svg), nombre del hermano, grado, texto del certificado,
 * código de verificación y "Oriente de Santa Cruz".
 *
 * Devuelve una Response con content-type application/pdf (inline).
 */
import { Buffer } from "node:buffer";
import {
  Document,
  Page,
  View,
  Text,
  Svg,
  Path,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import { repo } from "@/lib/data/repo";
import type { Certificado, Logia, Miembro, Tenida, TipoCertificado } from "@/lib/types";
import {
  construirContenidoDiploma,
  type ContenidoDiploma,
} from "../../logic";

export const dynamic = "force-dynamic";

const MIDNIGHT = "#0b1437";
const GOLD = "#b08d2e";
const INK = "#1a2240";
const MUTED = "#5b6480";
const SUCCESS = "#1f7a4d";

/** Color de acento del marco/sello según el tipo de certificado. */
const ACENTO_TIPO: Record<TipoCertificado, string> = {
  presencia: MIDNIGHT,
  grado: GOLD,
  aniversario: SUCCESS,
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#ffffff",
    paddingVertical: 36,
    paddingHorizontal: 36,
    fontFamily: "Helvetica",
    color: INK,
  },
  frameOuter: {
    flexGrow: 1,
    borderWidth: 2,
    borderColor: MIDNIGHT,
    borderStyle: "solid",
    padding: 6,
  },
  frameInner: {
    flexGrow: 1,
    borderWidth: 1,
    borderColor: GOLD,
    borderStyle: "solid",
    paddingVertical: 34,
    paddingHorizontal: 44,
    alignItems: "center",
  },
  potencia: {
    fontSize: 9,
    letterSpacing: 2,
    color: MUTED,
    textTransform: "uppercase",
    textAlign: "center",
  },
  logia: {
    marginTop: 6,
    fontSize: 17,
    fontFamily: "Times-Bold",
    color: MIDNIGHT,
    textAlign: "center",
  },
  lema: {
    marginTop: 3,
    fontSize: 9,
    fontFamily: "Times-Italic",
    color: GOLD,
    letterSpacing: 1,
    textAlign: "center",
  },
  rule: {
    marginTop: 14,
    marginBottom: 14,
    width: 90,
    height: 1,
    backgroundColor: GOLD,
  },
  titulo: {
    fontSize: 22,
    fontFamily: "Times-Bold",
    color: MIDNIGHT,
    letterSpacing: 1,
    textAlign: "center",
  },
  subtitulo: {
    marginTop: 4,
    fontSize: 10,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 2,
    textAlign: "center",
  },
  cuerpoHeading: {
    marginTop: 18,
    fontSize: 11,
    fontFamily: "Times-Italic",
    textAlign: "center",
    letterSpacing: 0.5,
  },
  leyenda: {
    marginTop: 22,
    fontSize: 11,
    color: INK,
    textAlign: "center",
    lineHeight: 1.5,
    maxWidth: 420,
  },
  nombre: {
    marginTop: 16,
    fontSize: 26,
    fontFamily: "Times-Bold",
    color: MIDNIGHT,
    textAlign: "center",
  },
  grado: {
    marginTop: 6,
    fontSize: 11,
    color: GOLD,
    fontFamily: "Times-Italic",
    textAlign: "center",
  },
  descripcion: {
    marginTop: 18,
    fontSize: 11,
    color: INK,
    textAlign: "center",
    lineHeight: 1.6,
    maxWidth: 440,
  },
  oriente: {
    marginTop: 22,
    fontSize: 11,
    color: INK,
    textAlign: "center",
    lineHeight: 1.5,
  },
  footerRow: {
    marginTop: 30,
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  firmaBlock: {
    alignItems: "center",
    width: 180,
  },
  firmaLinea: {
    width: 150,
    height: 1,
    backgroundColor: MIDNIGHT,
    marginBottom: 4,
  },
  firmaTexto: {
    fontSize: 8,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 1,
    textAlign: "center",
  },
  codigoBox: {
    marginTop: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: GOLD,
    borderStyle: "solid",
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  codigoLabel: {
    fontSize: 7,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  codigo: {
    marginTop: 3,
    fontSize: 13,
    fontFamily: "Courier-Bold",
    color: MIDNIGHT,
    letterSpacing: 1,
  },
  verificar: {
    marginTop: 4,
    fontSize: 7,
    color: MUTED,
    textAlign: "center",
  },
  verificarUrl: {
    marginTop: 1,
    fontSize: 7.5,
    fontFamily: "Courier",
    color: INK,
    textAlign: "center",
  },
});

/** Escudo ⟁ — escuadra y compás estilizados sobre delta luminoso. */
function Escudo({ acento = MIDNIGHT }: { acento?: string }) {
  return (
    <Svg width={64} height={64} viewBox="0 0 64 64">
      {/* Delta (triángulo) exterior */}
      <Path
        d="M32 4 L60 56 L4 56 Z"
        stroke={acento}
        strokeWidth={2}
        fill="none"
      />
      {/* Compás (V invertida) */}
      <Path
        d="M32 18 L20 46 M32 18 L44 46"
        stroke={GOLD}
        strokeWidth={2}
        fill="none"
      />
      {/* Escuadra (V abierta hacia arriba) */}
      <Path
        d="M16 38 L32 50 L48 38"
        stroke={MIDNIGHT}
        strokeWidth={2}
        fill="none"
      />
      {/* Punto de luz central */}
      <Path
        d="M32 30 L35 35 L29 35 Z"
        fill={GOLD}
        stroke={GOLD}
        strokeWidth={1}
      />
    </Svg>
  );
}

function Diploma({
  contenido,
  tipo,
  baseUrl,
}: {
  contenido: ContenidoDiploma;
  tipo: TipoCertificado;
  baseUrl: string | null;
}) {
  const acento = ACENTO_TIPO[tipo];

  // El bloque de verificación muestra la URL pública absoluta si se conoce el
  // host; si no, la ruta relativa /verificar/CODIGO.
  const urlMostrada = baseUrl ? contenido.urlVerificacion : contenido.rutaVerificacion;

  return (
    <Document
      title={`${contenido.titulo} — ${contenido.nombre}`}
      author={contenido.encabezadoLogia}
    >
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={[styles.frameOuter, { borderColor: acento }]}>
          <View style={styles.frameInner}>
            <Escudo acento={acento} />
            <Text style={styles.potencia}>{contenido.potencia}</Text>
            <Text style={styles.logia}>{contenido.encabezadoLogia}</Text>
            <Text style={styles.lema}>{contenido.lema}</Text>

            <View style={[styles.rule, { backgroundColor: acento }]} />

            <Text style={styles.titulo}>{contenido.titulo}</Text>
            <Text style={styles.subtitulo}>{contenido.subtitulo}</Text>

            {/* Encabezado de cuerpo distinto por tipo (presencia/grado/aniversario) */}
            <Text style={[styles.cuerpoHeading, { color: acento }]}>
              {contenido.encabezadoCuerpo}
            </Text>

            <Text style={styles.leyenda}>{contenido.leyendaCompleta}</Text>

            <Text style={styles.nombre}>{contenido.nombre}</Text>
            {contenido.gradoTexto ? (
              <Text style={styles.grado}>{contenido.gradoTexto}</Text>
            ) : null}

            {contenido.descripcion ? (
              <Text style={styles.descripcion}>{contenido.descripcion}</Text>
            ) : null}

            <Text style={styles.oriente}>{contenido.orienteTexto}</Text>

            <View style={styles.footerRow}>
              <View style={styles.firmaBlock}>
                <View style={styles.firmaLinea} />
                <Text style={styles.firmaTexto}>Venerable Maestro</Text>
              </View>
              <View style={styles.firmaBlock}>
                <View style={styles.firmaLinea} />
                <Text style={styles.firmaTexto}>Secretario</Text>
              </View>
            </View>

            {/* Bloque de verificación con la URL pública /verificar/CODIGO */}
            <View style={styles.codigoBox}>
              <Text style={styles.codigoLabel}>Código de verificación</Text>
              <Text style={styles.codigo}>{contenido.codigo}</Text>
              <Text style={styles.verificar}>
                Verifique su autenticidad en:
              </Text>
              <Text style={styles.verificarUrl}>{urlMostrada}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Origen público para construir la URL absoluta del bloque de verificación.
  let baseUrl: string | null = null;
  try {
    baseUrl = new URL(request.url).origin;
  } catch {
    baseUrl = null;
  }

  const certificado = await repo.get<Certificado>("certificado", id);
  if (!certificado) {
    return new Response("Certificado no encontrado.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const [miembro, logia, tenida] = await Promise.all([
    repo.get<Miembro>("miembro", certificado.miembro_id),
    repo.get<Logia>("logia", certificado.logia_id),
    certificado.tenida_id
      ? repo.get<Tenida>("tenida", certificado.tenida_id)
      : Promise.resolve(null),
  ]);

  const contenido = construirContenidoDiploma({
    certificado,
    miembro,
    logiaNombre: logia?.nombre,
    logiaNumero: logia?.numero,
    oriente: logia?.oriente,
    potencia: logia?.potencia,
    lema: logia?.lema,
    tenidaFecha: tenida?.fecha ?? null,
    baseUrl,
  });

  const buffer = await renderToBuffer(
    <Diploma contenido={contenido} tipo={certificado.tipo} baseUrl={baseUrl} />
  );

  const bytes = new Uint8Array(buffer);
  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${certificado.codigo}.pdf"`,
      "cache-control": "no-store",
    },
  });
}
