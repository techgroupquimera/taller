/**
 * Route Handler GET /cuadro/[id]/hoja-de-vida/pdf
 * Genera la Hoja de Vida del hermano en PDF con @react-pdf/renderer
 * (renderToBuffer → Response application/pdf inline), clonando el patrón de
 * /certificados/[id]/pdf. Documento A4 multipágina con cabecera (código
 * masónico + nombre + grado) y bloques: personales, familia, formación,
 * simbolismo y escocismo (grados + cargos + balaustradas).
 */
import { Buffer } from "node:buffer";
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import { repo } from "@/lib/data/repo";
import {
  NIVEL_ESTUDIO_LABEL,
  type Miembro,
  type MiembroFicha,
  type MiembroHijo,
  type MiembroEstudio,
  type RegistroSimbolismo,
  type CargoSimbolismo,
  type RegistroEscocismo,
  type CargoEscocismo,
  type Balaustrada,
} from "@/lib/types";
import { formatFecha, gradoAbrev, nombreCompleto } from "@/lib/format";
import { gradoCompleto } from "@/lib/grados";
import {
  edadDesde,
  lineaTiempoEscocismo,
  ordenarCargos,
  ordenarBalaustradas,
  ordenarEstudios,
} from "../logic";

export const dynamic = "force-dynamic";

const MIDNIGHT = "#0b1437";
const GOLD = "#b08d2e";
const INK = "#1a2240";
const MUTED = "#5b6480";
const LINE = "#d8dce8";

function dash(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "—";
  const s = String(v).trim();
  return s.length > 0 ? s : "—";
}

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#ffffff",
    paddingVertical: 36,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    color: INK,
    fontSize: 9,
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: GOLD,
    borderBottomStyle: "solid",
    paddingBottom: 10,
    marginBottom: 16,
  },
  potencia: {
    fontSize: 7.5,
    letterSpacing: 2,
    color: MUTED,
    textTransform: "uppercase",
  },
  codigo: {
    marginTop: 4,
    fontSize: 15,
    fontFamily: "Courier-Bold",
    color: MIDNIGHT,
    letterSpacing: 1,
  },
  nombre: {
    marginTop: 2,
    fontSize: 16,
    fontFamily: "Times-Bold",
    color: MIDNIGHT,
  },
  grado: {
    marginTop: 2,
    fontSize: 9,
    fontFamily: "Times-Italic",
    color: GOLD,
  },
  seccion: {
    marginTop: 14,
  },
  seccionTitulo: {
    fontSize: 11,
    fontFamily: "Times-Bold",
    color: MIDNIGHT,
    textTransform: "uppercase",
    letterSpacing: 1,
    borderBottomWidth: 1,
    borderBottomColor: LINE,
    borderBottomStyle: "solid",
    paddingBottom: 3,
    marginBottom: 8,
  },
  fieldGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  field: {
    width: "33.33%",
    marginBottom: 8,
    paddingRight: 8,
  },
  fieldLabel: {
    fontSize: 6.5,
    color: MUTED,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  fieldValue: {
    marginTop: 1,
    fontSize: 9,
    color: INK,
  },
  table: {
    marginTop: 2,
  },
  tr: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: LINE,
    borderBottomStyle: "solid",
    paddingVertical: 3,
  },
  thRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: MIDNIGHT,
    borderBottomStyle: "solid",
    paddingVertical: 3,
  },
  th: {
    fontSize: 7,
    color: MIDNIGHT,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingRight: 6,
  },
  td: {
    fontSize: 8.5,
    color: INK,
    paddingRight: 6,
  },
  vacio: {
    fontSize: 8.5,
    color: MUTED,
    fontFamily: "Times-Italic",
  },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: MUTED,
    borderTopWidth: 0.5,
    borderTopColor: LINE,
    borderTopStyle: "solid",
    paddingTop: 5,
  },
});

function Campo({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={styles.seccion} wrap={false}>
      <Text style={styles.seccionTitulo}>{titulo}</Text>
      {children}
    </View>
  );
}

interface DatosPDF {
  miembro: Miembro;
  ficha: MiembroFicha | null;
  hijos: MiembroHijo[];
  estudios: MiembroEstudio[];
  regSimbolismo: RegistroSimbolismo | null;
  cargosSimbolismo: CargoSimbolismo[];
  regEscocismo: RegistroEscocismo[];
  cargosEscocismo: CargoEscocismo[];
  balaustradas: Balaustrada[];
}

function HojaVidaDoc({ d }: { d: DatosPDF }) {
  const { miembro: m, ficha: f } = d;
  const nombre = nombreCompleto(m);
  const edad = edadDesde(m.fecha_nacimiento);
  const hitos = lineaTiempoEscocismo(d.regEscocismo);
  const cargosEsc = ordenarCargos(d.cargosEscocismo);
  const bal = ordenarBalaustradas(d.balaustradas);
  const estudios = ordenarEstudios(d.estudios);
  const cargosSimb = [...d.cargosSimbolismo].sort((a, b) =>
    a.gestion.localeCompare(b.gestion),
  );

  return (
    <Document title={`Hoja de Vida — ${nombre}`} author="Supremo Consejo Masónico de Santa Cruz">
      <Page size="A4" style={styles.page}>
        {/* Cabecera */}
        <View style={styles.header} fixed>
          <Text style={styles.potencia}>Supremo Consejo Masónico de Santa Cruz · R∴E∴A∴A∴ · Hoja de Vida</Text>
          <Text style={styles.codigo}>{dash(m.codigo_masonico)}</Text>
          <Text style={styles.nombre}>{nombre}</Text>
          <Text style={styles.grado}>{gradoCompleto(m.grado)}{m.tratamiento ? ` · ${m.tratamiento}` : ""}</Text>
        </View>

        {/* Personales */}
        <Seccion titulo="Datos personales">
          <View style={styles.fieldGrid}>
            <Campo label="Código masónico" value={dash(m.codigo_masonico)} />
            <Campo label="Tratamiento" value={dash(m.tratamiento)} />
            <Campo label="Grado" value={gradoAbrev(m.grado)} />
            <Campo label="Apellido paterno" value={dash(f?.apellido_paterno)} />
            <Campo label="Apellido materno" value={dash(f?.apellido_materno)} />
            <Campo label="Nombres" value={dash(m.nombres)} />
            <Campo label="Cédula de identidad" value={dash(m.ci)} />
            <Campo label="Fecha de nacimiento" value={formatFecha(m.fecha_nacimiento)} />
            <Campo label="Edad" value={edad === null ? "—" : `${edad} años`} />
            <Campo label="Lugar de nacimiento" value={dash(f?.lugar_nacimiento)} />
            <Campo label="Grupo sanguíneo" value={dash(f?.grupo_sanguineo)} />
            <Campo label="Nacionalidad" value={dash(f?.nacionalidad)} />
            <Campo label="Estado civil" value={dash(f?.estado_civil)} />
            <Campo label="Donador de sangre" value={f?.donador_sangre ? "Sí" : "No"} />
            <Campo label="Donador de órganos" value={f?.donador_organos ? "Sí" : "No"} />
          </View>
        </Seccion>

        {/* Contacto y trabajo */}
        <Seccion titulo="Contacto y trabajo">
          <View style={styles.fieldGrid}>
            <Campo label="Dirección de domicilio" value={dash(m.direccion)} />
            <Campo label="Ciudad" value={dash(f?.ciudad)} />
            <Campo label="Celular" value={dash(m.telefono)} />
            <Campo label="Teléfono de domicilio" value={dash(f?.telefono_domicilio)} />
            <Campo label="Correo electrónico" value={dash(m.email)} />
            <Campo label="Situación laboral" value={dash(f?.situacion_laboral)} />
            <Campo label="Lugar de trabajo" value={dash(f?.trabajo_lugar)} />
            <Campo label="Cargo" value={dash(f?.trabajo_cargo)} />
            <Campo label="Ciudad de trabajo" value={dash(f?.trabajo_ciudad)} />
          </View>
        </Seccion>

        {/* Familia */}
        <Seccion titulo="Familia">
          <View style={styles.fieldGrid}>
            <Campo label="Nombre del padre" value={dash(f?.padre_nombre)} />
            <Campo label="Nombre de la madre" value={dash(f?.madre_nombre)} />
            <Campo label="Esposa / pareja" value={dash(f?.pareja_nombre)} />
          </View>
          {d.hijos.length > 0 ? (
            <View style={styles.table}>
              <View style={styles.thRow}>
                <Text style={[styles.th, { width: "30%" }]}>Apellidos</Text>
                <Text style={[styles.th, { width: "30%" }]}>Nombres</Text>
                <Text style={[styles.th, { width: "25%" }]}>Nacimiento</Text>
                <Text style={[styles.th, { width: "15%" }]}>Sexo</Text>
              </View>
              {d.hijos.map((h) => (
                <View style={styles.tr} key={h.id}>
                  <Text style={[styles.td, { width: "30%" }]}>{dash(h.apellidos)}</Text>
                  <Text style={[styles.td, { width: "30%" }]}>{dash(h.nombres)}</Text>
                  <Text style={[styles.td, { width: "25%" }]}>{formatFecha(h.fecha_nacimiento)}</Text>
                  <Text style={[styles.td, { width: "15%" }]}>{dash(h.sexo)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.vacio}>Sin hijos registrados.</Text>
          )}
        </Seccion>

        {/* Formación */}
        <Seccion titulo="Formación académica">
          {estudios.length > 0 ? (
            <View style={styles.table}>
              <View style={styles.thRow}>
                <Text style={[styles.th, { width: "18%" }]}>Nivel</Text>
                <Text style={[styles.th, { width: "32%" }]}>Institución</Text>
                <Text style={[styles.th, { width: "28%" }]}>Título</Text>
                <Text style={[styles.th, { width: "14%" }]}>Ciudad/país</Text>
                <Text style={[styles.th, { width: "8%" }]}>Año</Text>
              </View>
              {estudios.map((e) => (
                <View style={styles.tr} key={e.id}>
                  <Text style={[styles.td, { width: "18%" }]}>{NIVEL_ESTUDIO_LABEL[e.nivel] ?? e.nivel}</Text>
                  <Text style={[styles.td, { width: "32%" }]}>{dash(e.institucion)}</Text>
                  <Text style={[styles.td, { width: "28%" }]}>{dash(e.titulo)}</Text>
                  <Text style={[styles.td, { width: "14%" }]}>{dash(e.ciudad_pais)}</Text>
                  <Text style={[styles.td, { width: "8%" }]}>{dash(e.anio)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.vacio}>Sin estudios registrados.</Text>
          )}
        </Seccion>

        {/* Simbolismo */}
        <Seccion titulo="Registro en el simbolismo">
          {d.regSimbolismo ? (
            <View style={styles.fieldGrid}>
              <Campo label="Logia de iniciación" value={dash(d.regSimbolismo.logia_iniciacion)} />
              <Campo label="Valle" value={dash(d.regSimbolismo.valle)} />
              <Campo label="Fecha de iniciación" value={formatFecha(d.regSimbolismo.fecha_iniciacion)} />
              <Campo label="Fecha de exaltación" value={formatFecha(d.regSimbolismo.fecha_exaltacion)} />
              <Campo label="Afiliado a la R∴L∴S∴" value={dash(d.regSimbolismo.afiliacion_rls)} />
              <Campo label="Fecha de afiliación" value={formatFecha(d.regSimbolismo.fecha_afiliacion)} />
            </View>
          ) : (
            <Text style={styles.vacio}>Sin registro de simbolismo.</Text>
          )}
        </Seccion>

        <Seccion titulo="Cargos en el simbolismo">
          {cargosSimb.length > 0 ? (
            <View style={styles.table}>
              <View style={styles.thRow}>
                <Text style={[styles.th, { width: "20%" }]}>Gestión</Text>
                <Text style={[styles.th, { width: "45%" }]}>Cargo</Text>
                <Text style={[styles.th, { width: "35%" }]}>R∴L∴S∴</Text>
              </View>
              {cargosSimb.map((c) => (
                <View style={styles.tr} key={c.id}>
                  <Text style={[styles.td, { width: "20%" }]}>{dash(c.gestion)}</Text>
                  <Text style={[styles.td, { width: "45%" }]}>{dash(c.cargo)}</Text>
                  <Text style={[styles.td, { width: "35%" }]}>{dash(c.logia)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.vacio}>Sin cargos en el simbolismo.</Text>
          )}
        </Seccion>

        {/* Escocismo — grados */}
        <Seccion titulo="Escocismo · grados alcanzados">
          <View style={styles.table}>
            <View style={styles.thRow}>
              <Text style={[styles.th, { width: "12%" }]}>Grado</Text>
              <Text style={[styles.th, { width: "38%" }]}>Denominación</Text>
              <Text style={[styles.th, { width: "22%" }]}>Promoción</Text>
              <Text style={[styles.th, { width: "28%" }]}>Cuerpo / diploma</Text>
            </View>
            {hitos.map((h) => (
              <View style={styles.tr} key={h.grado}>
                <Text style={[styles.td, { width: "12%" }]}>{gradoAbrev(h.grado)}</Text>
                <Text style={[styles.td, { width: "38%" }]}>{gradoCompleto(h.grado)}</Text>
                <Text style={[styles.td, { width: "22%" }]}>
                  {h.alcanzado ? formatFecha(h.registro?.fecha_promocion) : "No alcanzado"}
                </Text>
                <Text style={[styles.td, { width: "28%" }]}>
                  {h.alcanzado
                    ? [h.registro?.taller, h.registro?.numero_diploma].filter(Boolean).join(" · ") || "—"
                    : "—"}
                </Text>
              </View>
            ))}
          </View>
        </Seccion>

        {/* Escocismo — cargos */}
        <Seccion titulo="Escocismo · cargos desempeñados">
          {cargosEsc.length > 0 ? (
            <View style={styles.table}>
              <View style={styles.thRow}>
                <Text style={[styles.th, { width: "16%" }]}>Gestión</Text>
                <Text style={[styles.th, { width: "12%" }]}>Grado</Text>
                <Text style={[styles.th, { width: "40%" }]}>Cargo</Text>
                <Text style={[styles.th, { width: "32%" }]}>Cuerpo</Text>
              </View>
              {cargosEsc.map((c) => (
                <View style={styles.tr} key={c.id}>
                  <Text style={[styles.td, { width: "16%" }]}>{dash(c.gestion)}</Text>
                  <Text style={[styles.td, { width: "12%" }]}>{c.grado ? gradoAbrev(c.grado) : "—"}</Text>
                  <Text style={[styles.td, { width: "40%" }]}>{dash(c.cargo)}</Text>
                  <Text style={[styles.td, { width: "32%" }]}>{dash(c.cuerpo)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.vacio}>Sin cargos en el escocismo.</Text>
          )}
        </Seccion>

        {/* Escocismo — balaustradas */}
        <Seccion titulo="Escocismo · balaustradas">
          {bal.length > 0 ? (
            <View style={styles.table}>
              <View style={styles.thRow}>
                <Text style={[styles.th, { width: "16%" }]}>Fecha</Text>
                <Text style={[styles.th, { width: "12%" }]}>Grado</Text>
                <Text style={[styles.th, { width: "28%" }]}>Cuerpo</Text>
                <Text style={[styles.th, { width: "44%" }]}>Balaustrada</Text>
              </View>
              {bal.map((b) => (
                <View style={styles.tr} key={b.id}>
                  <Text style={[styles.td, { width: "16%" }]}>{dash(b.fecha)}</Text>
                  <Text style={[styles.td, { width: "12%" }]}>{b.grado ? gradoAbrev(b.grado) : "—"}</Text>
                  <Text style={[styles.td, { width: "28%" }]}>{dash(b.cuerpo)}</Text>
                  <Text style={[styles.td, { width: "44%" }]}>{dash(b.nombre)}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.vacio}>Sin balaustradas registradas.</Text>
          )}
        </Seccion>

        <View style={styles.footer} fixed>
          <Text>{dash(m.codigo_masonico)} · {nombre}</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const miembro = await repo.get<Miembro>("miembro", id);
  if (!miembro) {
    return new Response("Miembro no encontrado.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const filtro = { miembro_id: id };
  const [
    fichas,
    hijos,
    estudios,
    regSimbolismoList,
    cargosSimbolismo,
    regEscocismo,
    cargosEscocismo,
    balaustradas,
  ] = await Promise.all([
    repo.list<MiembroFicha>("miembro_ficha", filtro),
    repo.list<MiembroHijo>("miembro_hijo", filtro),
    repo.list<MiembroEstudio>("miembro_estudio", filtro),
    repo.list<RegistroSimbolismo>("registro_simbolismo", filtro),
    repo.list<CargoSimbolismo>("cargo_simbolismo", filtro),
    repo.list<RegistroEscocismo>("registro_escocismo", filtro),
    repo.list<CargoEscocismo>("cargo_escocismo", filtro),
    repo.list<Balaustrada>("balaustrada", filtro),
  ]);

  const datos: DatosPDF = {
    miembro,
    ficha: fichas[0] ?? null,
    hijos,
    estudios,
    regSimbolismo: regSimbolismoList[0] ?? null,
    cargosSimbolismo,
    regEscocismo,
    cargosEscocismo,
    balaustradas,
  };

  const buffer = await renderToBuffer(<HojaVidaDoc d={datos} />);
  const bytes = new Uint8Array(buffer);

  const slug = (miembro.codigo_masonico ?? id).replace(/\s+/g, "_");
  return new Response(bytes, {
    status: 200,
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="hoja-de-vida-${slug}.pdf"`,
      "cache-control": "no-store",
    },
  });
}
