import { Settings, ShieldAlert } from "lucide-react";
import { repo } from "@/lib/data/repo";
import { getProfile, puedeEscribir } from "@/lib/auth";
import { PageHeader, Card } from "@/components/ui";
import {
  ROL_LABEL,
  type CargoCuerpo,
  type Cuerpo,
  type Logia,
  type Miembro,
  type Obolo,
  type Oficio,
  type Profile,
  type Taller,
} from "@/lib/types";
import { LOGIA_ID } from "@/lib/data/seed";
import { ConfigTabs } from "./config-tabs";
import { LogiaForm } from "./logia-form";
import { MiembrosRoles } from "./miembros-roles";
import { CapitacionForm } from "./capitacion-form";
import { CuerposForm } from "./cuerpos-form";
import { CargosForm } from "./cargos-form";
import {
  COLOR_POR_DEFECTO,
  conteoPorRol,
  montoCapitacionPorDefecto,
  nombreLogiaCompleto,
  ordenarMiembros,
  rolesPorMiembro as construirRolesPorMiembro,
} from "./logic";

export default async function ConfigPage() {
  const [logia, miembros, obolos, oficios, cuerpos, talleres, cargosCuerpo, profile, puede] =
    await Promise.all([
      repo.get<Logia>("logia", LOGIA_ID),
      repo.list<Miembro>("miembro"),
      repo.list<Obolo>("obolo"),
      repo.list<Oficio>("oficio"),
      repo.list<Cuerpo>("cuerpo"),
      repo.list<Taller>("taller"),
      repo.list<CargoCuerpo>("cargo_cuerpo"),
      getProfile(),
      puedeEscribir("config"),
    ]);

  const logiaActual: Logia = logia ?? {
    id: LOGIA_ID,
    nombre: "—",
    numero: null,
    oriente: "",
    valle: null,
    rito: "REAA",
    potencia: null,
    fundacion: null,
    lema: null,
    logo_url: null,
    color_primario: COLOR_POR_DEFECTO,
    slug: "",
    activa: true,
    created_at: new Date().toISOString(),
  };

  const ordenados = ordenarMiembros(miembros);

  const p = profile as Profile | null;
  // Roles por hermano: el perfil con sesión manda; el resto se deriva del oficio.
  const rolesPorMiembro = construirRolesPorMiembro(oficios, p);
  const conteoRoles = conteoPorRol(ordenados, rolesPorMiembro);

  // Óbolo por defecto: el más frecuente entre la capitación vigente.
  const montoCapitacion = montoCapitacionPorDefecto(obolos);

  const seccionLogia = <LogiaForm logia={logiaActual} puede={puede} />;
  const seccionRoles = (
    <MiembrosRoles
      miembros={ordenados}
      rolesPorMiembro={rolesPorMiembro}
      conteoRoles={conteoRoles}
      puede={puede}
    />
  );
  const seccionCapitacion = (
    <CapitacionForm montoActual={montoCapitacion} miembros={ordenados} puede={puede} />
  );
  const seccionCuerpos = (
    <CuerposForm cuerpos={cuerpos} talleres={talleres} puede={puede} />
  );
  const seccionCargos = (
    <CargosForm cuerpos={cuerpos} cargos={cargosCuerpo} puede={puede} />
  );

  return (
    <>
      <PageHeader
        title="Configuración"
        subtitle={`Administración de la Resp∴ Log∴ ${nombreLogiaCompleto(logiaActual)}`}
      />

      {!puede ? (
        <Card className="mb-5 flex items-start gap-3 border-warning/40 bg-warning/10 p-4">
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-warning" />
          <div className="text-sm">
            <p className="font-semibold text-midnight">Solo lectura</p>
            <p className="mt-0.5 text-muted">
              La configuración de la Logia está reservada al Administrador y al Venerable Maestro
              {p ? ` (su rol actual es ${ROL_LABEL[p.rol]})` : ""}. Puede consultar los datos, pero
              no modificarlos.
            </p>
          </div>
        </Card>
      ) : (
        <Card className="mb-5 flex items-center gap-3 p-4">
          <Settings size={20} className="shrink-0 text-gold" />
          <p className="text-sm text-muted">
            Ajustes generales del Taller. Los cambios se reflejan en certificados, planchas y el
            portal público.
          </p>
        </Card>
      )}

      <ConfigTabs
        logia={seccionLogia}
        roles={seccionRoles}
        capitacion={seccionCapitacion}
        cuerpos={seccionCuerpos}
        cargos={seccionCargos}
      />
    </>
  );
}
