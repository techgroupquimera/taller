import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { repo } from "@/lib/data/repo";
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  ButtonLink,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  EmptyState,
} from "@/components/ui";
import {
  NIVEL_ESTUDIO_LABEL,
  type Miembro,
  type MiembroFicha,
  type MiembroHijo,
  type MiembroEstudio,
  type RegistroSimbolismo,
  type CargoSimbolismo,
  type RegistroYork,
  type CargoYork,
  type RegistroEscocismo,
  type CargoEscocismo,
  type Balaustrada,
} from "@/lib/types";
import { formatFecha, gradoAbrev, nombreCompleto } from "@/lib/format";
import { gradoCompleto } from "@/lib/grados";
import { HojaVidaTabs } from "./hoja-vida-tabs";
import {
  edadDesde,
  lineaTiempoEscocismo,
  ordenarCargos,
  ordenarBalaustradas,
  ordenarEstudios,
  type SeccionHV,
} from "./logic";

/** Valor o em-dash para campos nulos en modo lectura. */
function val(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "—";
  const s = String(v).trim();
  return s.length > 0 ? s : "—";
}

function siNo(v: boolean | null | undefined): string {
  return v ? "Sí" : "No";
}

/** Campo etiqueta/valor en modo lectura (sobrio, azul medianoche). */
function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs uppercase tracking-wide text-muted">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

export default async function HojaDeVidaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const miembro = await repo.get<Miembro>("miembro", id);
  if (!miembro) notFound();

  const filtro = { miembro_id: id };
  const [
    fichas,
    hijos,
    estudios,
    regSimbolismoList,
    cargosSimbolismo,
    regYork,
    cargosYork,
    regEscocismo,
    cargosEscocismo,
    balaustradas,
  ] = await Promise.all([
    repo.list<MiembroFicha>("miembro_ficha", filtro),
    repo.list<MiembroHijo>("miembro_hijo", filtro),
    repo.list<MiembroEstudio>("miembro_estudio", filtro),
    repo.list<RegistroSimbolismo>("registro_simbolismo", filtro),
    repo.list<CargoSimbolismo>("cargo_simbolismo", filtro),
    repo.list<RegistroYork>("registro_york", filtro),
    repo.list<CargoYork>("cargo_york", filtro),
    repo.list<RegistroEscocismo>("registro_escocismo", filtro),
    repo.list<CargoEscocismo>("cargo_escocismo", filtro),
    repo.list<Balaustrada>("balaustrada", filtro),
  ]);

  const ficha = fichas[0] ?? null;
  const regSimbolismo = regSimbolismoList[0] ?? null;
  const nombre = nombreCompleto(miembro);
  const edad = edadDesde(miembro.fecha_nacimiento);

  // ── Sección 1: Personales ──
  const personales: ReactNode = (
    <Card>
      <CardHeader>
        <CardTitle>Datos personales</CardTitle>
      </CardHeader>
      <CardContent>
        <Grid>
          <Field label="Código masónico" value={<span className="font-mono font-semibold text-midnight">{val(miembro.codigo_masonico)}</span>} />
          <Field label="Tratamiento" value={val(miembro.tratamiento)} />
          <Field label="Grado" value={gradoCompleto(miembro.grado)} />
          <Field label="Apellido paterno" value={val(ficha?.apellido_paterno)} />
          <Field label="Apellido materno" value={val(ficha?.apellido_materno)} />
          <Field label="Nombres" value={val(miembro.nombres)} />
          <Field label="Cédula de identidad" value={val(miembro.ci)} />
          <Field label="Fecha de nacimiento" value={formatFecha(miembro.fecha_nacimiento)} />
          <Field label="Edad" value={edad === null ? "—" : `${edad} años`} />
          <Field label="Lugar de nacimiento" value={val(ficha?.lugar_nacimiento)} />
          <Field label="Grupo sanguíneo" value={val(ficha?.grupo_sanguineo)} />
          <Field label="Nacionalidad" value={val(ficha?.nacionalidad)} />
          <Field label="Idioma" value={val(ficha?.idioma)} />
          <Field label="Estado civil" value={val(ficha?.estado_civil)} />
          <Field label="Donador de sangre" value={siNo(ficha?.donador_sangre)} />
          <Field label="Donador de médula" value={siNo(ficha?.donador_medula)} />
          <Field label="Donador de órganos" value={siNo(ficha?.donador_organos)} />
        </Grid>
      </CardContent>
    </Card>
  );

  // ── Sección 2: Familia ──
  const familia: ReactNode = (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Progenitores y pareja</CardTitle>
        </CardHeader>
        <CardContent>
          <Grid>
            <Field label="Nombre del padre" value={val(ficha?.padre_nombre)} />
            <Field label="Nombre de la madre" value={val(ficha?.madre_nombre)} />
            <Field label="Esposa / pareja" value={val(ficha?.pareja_nombre)} />
            <Field label="Contacto de la pareja" value={val(ficha?.pareja_contacto)} />
          </Grid>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Hijos</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {hijos.length === 0 ? (
            <EmptyState title="Sin hijos registrados" description="No hay hijos cargados en la ficha." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Apellidos</TH>
                  <TH>Nombres</TH>
                  <TH>Nacimiento</TH>
                  <TH>Sexo</TH>
                </TR>
              </THead>
              <TBody>
                {hijos.map((h) => (
                  <TR key={h.id}>
                    <TD>{val(h.apellidos)}</TD>
                    <TD className="font-medium text-midnight">{val(h.nombres)}</TD>
                    <TD>{formatFecha(h.fecha_nacimiento)}</TD>
                    <TD>{val(h.sexo)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );

  // ── Sección 3: Contacto y Trabajo ──
  const contacto: ReactNode = (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Contacto</CardTitle>
        </CardHeader>
        <CardContent>
          <Grid>
            <Field label="Dirección de domicilio" value={val(miembro.direccion)} />
            <Field label="Ciudad de domicilio" value={val(ficha?.ciudad)} />
            <Field label="Celular" value={val(miembro.telefono)} />
            <Field label="Teléfono de domicilio" value={val(ficha?.telefono_domicilio)} />
            <Field label="Correo electrónico" value={val(miembro.email)} />
          </Grid>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Trabajo</CardTitle>
        </CardHeader>
        <CardContent>
          <Grid>
            <Field label="Situación laboral" value={val(ficha?.situacion_laboral)} />
            <Field label="Áreas de especialización" value={val(ficha?.areas_especializacion)} />
            <Field label="Lugar de trabajo" value={val(ficha?.trabajo_lugar)} />
            <Field label="Cargo" value={val(ficha?.trabajo_cargo)} />
            <Field label="Teléfono de trabajo" value={val(ficha?.trabajo_telefono)} />
            <Field label="Dirección de trabajo" value={val(ficha?.trabajo_direccion)} />
            <Field label="Ciudad de trabajo" value={val(ficha?.trabajo_ciudad)} />
          </Grid>
        </CardContent>
      </Card>
    </div>
  );

  // ── Sección 4: Formación ──
  const estudiosOrden = ordenarEstudios(estudios);
  const formacion: ReactNode = (
    <Card>
      <CardHeader>
        <CardTitle>Formación académica</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {estudiosOrden.length === 0 ? (
          <EmptyState title="Sin estudios registrados" description="No hay formación cargada en la ficha." />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Nivel</TH>
                <TH>Institución</TH>
                <TH>Título</TH>
                <TH>Ciudad / país</TH>
                <TH>Año</TH>
              </TR>
            </THead>
            <TBody>
              {estudiosOrden.map((e) => (
                <TR key={e.id}>
                  <TD><Badge tone="neutral">{NIVEL_ESTUDIO_LABEL[e.nivel] ?? e.nivel}</Badge></TD>
                  <TD className="font-medium text-midnight">{val(e.institucion)}</TD>
                  <TD>{val(e.titulo)}</TD>
                  <TD>{val(e.ciudad_pais)}</TD>
                  <TD>{val(e.anio)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );

  // ── Sección 5: Simbolismo ──
  const cargosSimbOrden = [...cargosSimbolismo].sort((a, b) =>
    a.gestion.localeCompare(b.gestion),
  );
  const simbolismo: ReactNode = (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Registro en el simbolismo</CardTitle>
        </CardHeader>
        <CardContent>
          {regSimbolismo ? (
            <Grid>
              <Field label="Logia de iniciación" value={val(regSimbolismo.logia_iniciacion)} />
              <Field label="Valle" value={val(regSimbolismo.valle)} />
              <Field label="Rito" value={val(regSimbolismo.rito)} />
              <Field label="Fecha de iniciación" value={formatFecha(regSimbolismo.fecha_iniciacion)} />
              <Field label="Aumento de salario" value={formatFecha(regSimbolismo.fecha_aumento_salario)} />
              <Field label="Logia de aumento" value={val(regSimbolismo.logia_aumento)} />
              <Field label="Fecha de exaltación" value={formatFecha(regSimbolismo.fecha_exaltacion)} />
              <Field label="Logia de exaltación" value={val(regSimbolismo.logia_exaltacion)} />
              <Field label="Afiliado a la R∴L∴S∴" value={val(regSimbolismo.afiliacion_rls)} />
              <Field label="Cénit" value={val(regSimbolismo.cenit)} />
              <Field label="Fecha de afiliación" value={formatFecha(regSimbolismo.fecha_afiliacion)} />
              <Field label="Ritual" value={val(regSimbolismo.ritual)} />
            </Grid>
          ) : (
            <EmptyState title="Sin registro de simbolismo" description="No hay datos de iniciación cargados." />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Cargos desempeñados en el simbolismo</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {cargosSimbOrden.length === 0 ? (
            <EmptyState title="Sin cargos registrados" description="No ha desempeñado cargos en el simbolismo." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Gestión</TH>
                  <TH>Cargo</TH>
                  <TH>R∴L∴S∴</TH>
                </TR>
              </THead>
              <TBody>
                {cargosSimbOrden.map((c) => (
                  <TR key={c.id}>
                    <TD className="font-medium text-midnight">{val(c.gestion)}</TD>
                    <TD>{val(c.cargo)}</TD>
                    <TD>{val(c.logia)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );

  // ── Sección 6: Rito York ──
  const cargosYorkOrden = [...cargosYork].sort((a, b) =>
    a.gestion.localeCompare(b.gestion),
  );
  const vacioYork = regYork.length === 0 && cargosYork.length === 0;
  const york: ReactNode = vacioYork ? (
    <Card>
      <CardContent className="pt-6">
        <EmptyState
          title="Sin registro en el Rito York"
          description="Este hermano no tiene cuerpos ni cargos del Rito York registrados."
        />
      </CardContent>
    </Card>
  ) : (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Cuerpos del Rito York</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {regYork.length === 0 ? (
            <EmptyState title="Sin cuerpos registrados" description="No hay cuerpos del Rito York cargados." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Cuerpo</TH>
                  <TH>Capítulo</TH>
                  <TH>Iniciación</TH>
                  <TH>N° membresía</TH>
                  <TH>Valle</TH>
                </TR>
              </THead>
              <TBody>
                {regYork.map((r) => (
                  <TR key={r.id}>
                    <TD className="font-medium text-midnight">{val(r.cuerpo_york)}</TD>
                    <TD>{val(r.capitulo)}</TD>
                    <TD>{formatFecha(r.fecha_iniciacion)}</TD>
                    <TD>{val(r.membership_number)}</TD>
                    <TD>{val(r.valle)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Cargos desempeñados en el Rito York</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {cargosYorkOrden.length === 0 ? (
            <EmptyState title="Sin cargos registrados" description="No ha desempeñado cargos en el Rito York." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Gestión</TH>
                  <TH>Cargo</TH>
                  <TH>Cuerpo</TH>
                </TR>
              </THead>
              <TBody>
                {cargosYorkOrden.map((c) => (
                  <TR key={c.id}>
                    <TD className="font-medium text-midnight">{val(c.gestion)}</TD>
                    <TD>{val(c.cargo)}</TD>
                    <TD>{val(c.cuerpo_york)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );

  // ── Sección 7: Escocismo ──
  const hitos = lineaTiempoEscocismo(regEscocismo);
  const cargosEscOrden = ordenarCargos(cargosEscocismo);
  const balOrden = ordenarBalaustradas(balaustradas);
  const escocismo: ReactNode = (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Línea de tiempo de grados (IV → XXXIII)</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="relative space-y-4 border-l border-border pl-6">
            {hitos.map((h) => (
              <li key={h.grado} className="relative">
                <span
                  className={
                    "absolute -left-[1.65rem] mt-1 h-3 w-3 rounded-full border-2 " +
                    (h.alcanzado
                      ? "border-gold bg-gold"
                      : "border-border bg-surface-2")
                  }
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={h.alcanzado ? "gold" : "neutral"}>{gradoAbrev(h.grado)}</Badge>
                  <span className={"text-sm " + (h.alcanzado ? "font-medium text-midnight" : "text-muted")}>
                    {gradoCompleto(h.grado)}
                  </span>
                </div>
                {h.alcanzado && h.registro ? (
                  <p className="mt-1 text-xs text-muted">
                    {formatFecha(h.registro.fecha_promocion)}
                    {h.registro.taller ? ` · ${h.registro.taller}` : ""}
                    {h.registro.numero_diploma ? ` · Diploma ${h.registro.numero_diploma}` : ""}
                    {h.registro.cenit ? ` · Cénit ${h.registro.cenit}` : ""}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-muted">Grado no alcanzado</p>
                )}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cargos desempeñados en el escocismo</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {cargosEscOrden.length === 0 ? (
            <EmptyState title="Sin cargos registrados" description="No ha desempeñado cargos en el escocismo." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Gestión</TH>
                  <TH>Grado</TH>
                  <TH>Cargo</TH>
                  <TH>Cuerpo</TH>
                </TR>
              </THead>
              <TBody>
                {cargosEscOrden.map((c) => (
                  <TR key={c.id}>
                    <TD className="font-medium text-midnight">{val(c.gestion)}</TD>
                    <TD>{c.grado ? <Badge tone="gold">{gradoAbrev(c.grado)}</Badge> : "—"}</TD>
                    <TD>{val(c.cargo)}</TD>
                    <TD>{val(c.cuerpo)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Balaustradas leídas y de promoción</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {balOrden.length === 0 ? (
            <EmptyState title="Sin balaustradas registradas" description="No hay balaustradas cargadas." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Fecha</TH>
                  <TH>Grado</TH>
                  <TH>Cuerpo</TH>
                  <TH>Nombre de la balaustrada</TH>
                </TR>
              </THead>
              <TBody>
                {balOrden.map((b) => (
                  <TR key={b.id}>
                    <TD className="font-medium text-midnight">{val(b.fecha)}</TD>
                    <TD>{b.grado ? <Badge tone="gold">{gradoAbrev(b.grado)}</Badge> : "—"}</TD>
                    <TD>{val(b.cuerpo)}</TD>
                    <TD>{val(b.nombre)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const secciones: Record<SeccionHV, ReactNode> = {
    personales,
    familia,
    contacto,
    formacion,
    simbolismo,
    york,
    escocismo,
  };

  return (
    <>
      <PageHeader title="Hoja de Vida" subtitle="Ficha extensa del hermano">
        <ButtonLink href={`/cuadro/${id}`} variant="ghost">
          <ArrowLeft size={16} />
          Volver
        </ButtonLink>
        <ButtonLink href="./hoja-de-vida/pdf" variant="secondary">
          <Download size={16} />
          Descargar PDF
        </ButtonLink>
      </PageHeader>

      {/* Identidad: el código masónico es el identificador principal */}
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-2 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-lg font-bold tracking-wide text-midnight">
              {val(miembro.codigo_masonico)}
            </p>
            <h2 className="mt-1 text-xl font-bold text-midnight">{nombre}</h2>
            {miembro.tratamiento ? (
              <p className="mt-0.5 text-sm text-muted">{miembro.tratamiento}</p>
            ) : null}
          </div>
          <Badge tone="gold">{gradoAbrev(miembro.grado)}</Badge>
        </CardContent>
      </Card>

      <HojaVidaTabs secciones={secciones} />
    </>
  );
}
