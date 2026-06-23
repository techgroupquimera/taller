"use client";

/**
 * Miembros y roles del sistema. Por cada hermano un selector de Rol que dispara
 * `asignarRol`; y un botón "Invitar hermano" que abre un diálogo (email + rol).
 */
import { useActionState, useState } from "react";
import { Mail, UserCog, CheckCircle2, ShieldCheck } from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Avatar,
  Badge,
  Select,
  Input,
  Field,
  Dialog,
  EmptyState,
} from "@/components/ui";
import { ROL_LABEL, type Miembro, type Rol } from "@/lib/types";
import { gradoAbrev, nombreCompleto } from "@/lib/format";
import { asignarRol, invitarHermano, type FormState } from "./actions";
import { ROLES, rolDeMiembro, validarInvitacion } from "./logic";

/** Fila con selector de rol por hermano. */
function FilaMiembro({
  miembro,
  rolActual,
  puede,
}: {
  miembro: Miembro;
  rolActual: Rol;
  puede: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(asignarRol, { ok: false });
  const nombre = nombreCompleto(miembro);

  return (
    <TR>
      <TD className="pl-4">
        <div className="flex items-center gap-3">
          <Avatar nombre={nombre} src={miembro.foto_url} size={36} />
          <div>
            <p className="font-medium text-midnight">{nombre}</p>
            <p className="text-xs text-muted">{miembro.email ?? "Sin correo"}</p>
          </div>
        </div>
      </TD>
      <TD>
        <span className="font-medium text-midnight">{gradoAbrev(miembro.grado)}</span>
      </TD>
      <TD>
        {puede ? (
          <form action={action} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="miembro_id" value={miembro.id} />
            <Badge tone={rolActual === "hermano" ? "neutral" : "gold"} className="shrink-0">
              {ROL_LABEL[rolActual]}
            </Badge>
            <Select
              name="rol"
              defaultValue={rolActual}
              className="h-9 w-44 py-1"
              disabled={pending}
              aria-label={`Rol de ${nombre}`}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROL_LABEL[r]}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="secondary" size="sm" disabled={pending}>
              {pending ? "…" : "Asignar"}
            </Button>
          </form>
        ) : (
          <Badge tone="info">{ROL_LABEL[rolActual]}</Badge>
        )}
        {state.error ? <p className="mt-1 text-xs text-danger">{state.error}</p> : null}
        {state.ok && state.mensaje ? (
          <p className="mt-1 flex items-center gap-1 text-xs text-success">
            <CheckCircle2 size={12} />
            {state.mensaje}
          </p>
        ) : null}
      </TD>
    </TR>
  );
}

/** Diálogo para invitar a un hermano por correo. */
function InvitarDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(invitarHermano, {
    ok: false,
  });
  const [email, setEmail] = useState("");
  const [rol, setRol] = useState<Rol>("hermano");

  const valid = validarInvitacion({ email, rol });

  return (
    <Dialog open={open} onClose={onClose} title="Invitar hermano">
      <p className="mb-4 text-sm text-muted">
        Envíe una invitación por correo para que un hermano acceda al sistema con el rol indicado.
      </p>
      <form action={action}>
        <Field label="Correo electrónico">
          <Input
            name="email"
            type="email"
            placeholder="hermano@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label="Rol asignado">
          <Select
            name="rol"
            value={rol}
            onChange={(e) => setRol(e.target.value as Rol)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROL_LABEL[r]}
              </option>
            ))}
          </Select>
        </Field>

        {email.trim() && !valid.ok ? (
          <p className="mb-3 text-sm text-warning">{valid.error}</p>
        ) : null}
        {state.error ? <p className="mb-3 text-sm text-danger">{state.error}</p> : null}
        {state.ok && state.mensaje ? (
          <p className="mb-3 flex items-center gap-1.5 text-sm text-success">
            <CheckCircle2 size={15} />
            {state.mensaje}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            Cerrar
          </Button>
          <Button type="submit" variant="gold" disabled={pending || !valid.ok}>
            <Mail size={16} />
            {pending ? "Enviando…" : "Enviar invitación"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function MiembrosRoles({
  miembros,
  rolesPorMiembro,
  conteoRoles,
  puede,
}: {
  miembros: Miembro[];
  rolesPorMiembro: Record<string, Rol>;
  conteoRoles: Record<Rol, number>;
  puede: boolean;
}) {
  const [invitarAbierto, setInvitarAbierto] = useState(false);
  const [filtro, setFiltro] = useState("");

  const term = filtro.trim().toLowerCase();
  const visibles = term
    ? miembros.filter((m) => nombreCompleto(m).toLowerCase().includes(term))
    : miembros;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Miembros y roles</CardTitle>
            <CardDescription>
              Atribuciones de cada hermano dentro del sistema. La lectura es de toda la Logia; la
              escritura, según el rol.
            </CardDescription>
          </div>
          {puede ? (
            <Button type="button" variant="gold" size="sm" onClick={() => setInvitarAbierto(true)}>
              <Mail size={16} />
              Invitar hermano
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        {/* Resumen por rol */}
        {miembros.length > 0 ? (
          <div className="mb-4 flex flex-wrap gap-2">
            {ROLES.filter((r) => conteoRoles[r] > 0).map((r) => (
              <Badge key={r} tone={r === "hermano" ? "neutral" : "gold"}>
                {ROL_LABEL[r]}: {conteoRoles[r]}
              </Badge>
            ))}
          </div>
        ) : null}

        {miembros.length > 0 ? (
          <Field className="mb-4 max-w-xs">
            <Input
              placeholder="Buscar hermano…"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              aria-label="Buscar hermano"
            />
          </Field>
        ) : null}

        {miembros.length === 0 ? (
          <EmptyState
            icon={<UserCog size={28} />}
            title="No hay hermanos en el cuadro"
            description="Registre hermanos en el Cuadro lógico para administrar sus roles aquí."
          />
        ) : visibles.length === 0 ? (
          <EmptyState
            icon={<UserCog size={28} />}
            title="Sin coincidencias"
            description="Ningún hermano coincide con la búsqueda."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH className="pl-4">Hermano</TH>
                <TH>Grado</TH>
                <TH>Rol en el sistema</TH>
              </TR>
            </THead>
            <TBody>
              {visibles.map((m) => (
                <FilaMiembro
                  key={m.id}
                  miembro={m}
                  rolActual={rolDeMiembro(rolesPorMiembro, m.id)}
                  puede={puede}
                />
              ))}
            </TBody>
          </Table>
        )}

        <p className="mt-4 flex items-start gap-1.5 text-xs text-muted">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-gold" />
          El Administrador y el V∴M∴ administran roles. Tesorero, Secretario, Orador y Hospitalario
          tienen escritura en sus respectivas secciones.
        </p>
      </CardContent>

      <InvitarDialog open={invitarAbierto} onClose={() => setInvitarAbierto(false)} />
    </Card>
  );
}
