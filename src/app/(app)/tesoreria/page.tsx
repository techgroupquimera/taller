/**
 * Tesorería — balance del periodo, resumen por categoría, movimientos de la
 * caja general con saldo acumulado y vista separada del Tronco de Beneficencia.
 * Server Component async: lee del repo y renderiza usando lógica pura (logic.ts).
 *
 * Filtros por tipo, categoría y rango de fechas vía searchParams (enlaces y un
 * formulario GET, sin JS de cliente).
 */
import {
  ArrowDownCircle,
  ArrowUpCircle,
  HandHeart,
  Receipt,
  Scale,
  Wallet,
} from "lucide-react";
import {
  PageHeader,
  Card,
  StatCard,
  Table,
  THead,
  TBody,
  TR,
  TH,
  TD,
  Badge,
  EmptyState,
  Input,
  Button,
  ButtonLink,
} from "@/components/ui";
import { repo } from "@/lib/data/repo";
import { puedeEscribir } from "@/lib/auth";
import { formatBs, formatFecha, nombreCompleto } from "@/lib/format";
import type { Movimiento, Miembro } from "@/lib/types";
import { TipoMovBadge } from "./_ui";
import { RegistrarMovimiento } from "./movimiento-form";
import { EliminarMovimiento } from "./eliminar-movimiento";
import { CATEGORIAS } from "./constants";
import {
  calcularSaldo,
  filtrarMovimientos,
  soloBeneficencia,
  categoriasDisponibles,
  resumenPorCategoria,
  conSaldoAcumulado,
  hrefConFiltros,
  normalizarTipo,
  normalizarFecha,
  type FiltrosMovimiento,
  type ResumenCategoria,
  type MovimientoConSaldo,
} from "./logic";

export const dynamic = "force-dynamic";

type Search = {
  tipo?: string;
  categoria?: string;
  desde?: string;
  hasta?: string;
};

const BASE = "/tesoreria";

function FiltroChip({
  activo,
  href,
  children,
}: {
  activo: boolean;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className={
        activo
          ? "inline-flex items-center rounded-full bg-midnight px-3 py-1 text-xs font-medium text-white"
          : "inline-flex items-center rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted hover:bg-surface-2"
      }
    >
      {children}
    </a>
  );
}

/** Resumen por categoría con barras simples proporcionales al total movido. */
function ResumenCategorias({ filas }: { filas: ResumenCategoria[] }) {
  if (!filas.length) return null;
  const max = Math.max(...filas.map((f) => f.total), 1);
  return (
    <Card className="p-5">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">
        Resumen por categoría
      </h2>
      <p className="mb-4 text-xs text-muted/80">
        Total movido (ingresos + egresos) por categoría en el rango visible.
      </p>
      <ul className="space-y-3">
        {filas.map((f) => (
          <li key={f.categoria}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium text-foreground">
                {f.categoria}
                <span className="ml-2 text-xs text-muted">
                  {f.cantidad} mov.
                </span>
              </span>
              <span className="text-right text-sm tabular-nums text-foreground">
                {formatBs(f.total)}
                <span className="ml-2 text-xs text-muted">
                  {f.porcentaje.toFixed(0)}%
                </span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-gold"
                style={{ width: `${(f.total / max) * 100}%` }}
              />
            </div>
            <div className="mt-1 flex gap-4 text-xs text-muted">
              <span className="text-success">+{formatBs(f.ingresos)}</span>
              <span className="text-danger">−{formatBs(f.egresos)}</span>
              <span className={f.neto >= 0 ? "text-success" : "text-danger"}>
                Neto {formatBs(f.neto)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function TablaMovimientos({
  filas,
  miembros,
  escribir,
  mostrarAcumulado = true,
}: {
  filas: MovimientoConSaldo[];
  miembros: Map<string, Miembro>;
  escribir: boolean;
  mostrarAcumulado?: boolean;
}) {
  return (
    <Table>
      <THead>
        <TR>
          <TH>Fecha</TH>
          <TH>Tipo</TH>
          <TH>Categoría</TH>
          <TH>Descripción</TH>
          <TH className="text-right">Monto</TH>
          {mostrarAcumulado ? (
            <TH className="text-right">Saldo acum.</TH>
          ) : null}
          {escribir ? <TH className="w-10 text-right">Acción</TH> : null}
        </TR>
      </THead>
      <TBody>
        {filas.map(({ movimiento: m, acumulado }) => {
          const hh = m.miembro_id ? miembros.get(m.miembro_id) : null;
          return (
            <TR key={m.id}>
              <TD className="whitespace-nowrap text-muted">{formatFecha(m.fecha)}</TD>
              <TD>
                <TipoMovBadge tipo={m.tipo} />
              </TD>
              <TD>
                <span className="inline-flex items-center gap-1.5">
                  {m.categoria}
                  {m.es_beneficencia ? (
                    <Badge tone="gold" className="gap-1">
                      <HandHeart className="size-3" />
                      Beneficencia
                    </Badge>
                  ) : null}
                </span>
              </TD>
              <TD className="text-muted">
                {m.descripcion ?? "—"}
                {hh ? (
                  <span className="mt-0.5 block text-xs text-muted/80">
                    {nombreCompleto(hh)}
                  </span>
                ) : null}
              </TD>
              <TD
                className={
                  m.tipo === "ingreso"
                    ? "text-right font-medium tabular-nums text-success"
                    : "text-right font-medium tabular-nums text-danger"
                }
              >
                {m.tipo === "ingreso" ? "+" : "−"}
                {formatBs(m.monto)}
              </TD>
              {mostrarAcumulado ? (
                <TD
                  className={
                    acumulado >= 0
                      ? "text-right tabular-nums text-muted"
                      : "text-right tabular-nums font-medium text-danger"
                  }
                >
                  {formatBs(acumulado)}
                </TD>
              ) : null}
              {escribir ? (
                <TD className="text-right">
                  <EliminarMovimiento
                    id={m.id}
                    descripcion={m.descripcion ?? m.categoria}
                  />
                </TD>
              ) : null}
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}

export default async function TesoreriaPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const filtros: FiltrosMovimiento = {
    tipo: normalizarTipo(sp.tipo),
    categoria: sp.categoria || undefined,
    desde: normalizarFecha(sp.desde),
    hasta: normalizarFecha(sp.hasta),
  };

  const [movimientos, miembrosArr, escribir] = await Promise.all([
    repo.list<Movimiento>("movimiento"),
    repo.list<Miembro>("miembro"),
    puedeEscribir("tesoreria"),
  ]);

  const miembros = new Map(miembrosArr.map((m) => [m.id, m]));
  const categorias = categoriasDisponibles(CATEGORIAS, movimientos);

  // Caja general (todo el Taller) y su balance total acumulado.
  const balanceGeneral = calcularSaldo(movimientos);
  const beneficencia = soloBeneficencia(movimientos);
  const balanceBeneficencia = calcularSaldo(beneficencia);

  // Movimientos de la caja general visibles, con filtros y saldo acumulado.
  const visibles = filtrarMovimientos(movimientos, filtros);
  const visiblesConSaldo = conSaldoAcumulado(visibles, "desc");
  const resumenVisible = resumenPorCategoria(visibles);
  const balanceVisible = calcularSaldo(visibles);
  const hayFiltros = Boolean(
    filtros.tipo || filtros.categoria || filtros.desde || filtros.hasta
  );

  // Tronco de Beneficencia (separado), con su propio saldo acumulado.
  const beneficenciaConSaldo = conSaldoAcumulado(beneficencia, "desc");

  return (
    <>
      <PageHeader
        title="Tesorería"
        subtitle="Movimientos de la caja del Taller y Tronco de Beneficencia · montos en Bs"
      >
        {escribir ? <RegistrarMovimiento /> : null}
      </PageHeader>

      {/* Balance total del Taller */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Ingresos"
          value={formatBs(balanceGeneral.ingresos)}
          tone="success"
          hint="Capitaciones, donaciones y recaudaciones"
          icon={<ArrowUpCircle className="size-5" />}
        />
        <StatCard
          label="Egresos"
          value={formatBs(balanceGeneral.egresos)}
          tone="danger"
          hint="Alquiler, ágapes, ayudas y útiles"
          icon={<ArrowDownCircle className="size-5" />}
        />
        <StatCard
          label="Saldo en caja"
          value={formatBs(balanceGeneral.saldo)}
          tone={balanceGeneral.saldo >= 0 ? "gold" : "danger"}
          hint="Disponible total del Taller"
          icon={<Scale className="size-5" />}
        />
      </div>

      {/* Movimientos de la caja general */}
      <section className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Movimientos
          </h2>
        </div>

        {/* Filtros */}
        <div className="mb-4 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted">Tipo:</span>
            <FiltroChip
              activo={!filtros.tipo}
              href={hrefConFiltros(BASE, filtros, { tipo: undefined })}
            >
              Todos
            </FiltroChip>
            <FiltroChip
              activo={filtros.tipo === "ingreso"}
              href={hrefConFiltros(BASE, filtros, { tipo: "ingreso" })}
            >
              Ingresos
            </FiltroChip>
            <FiltroChip
              activo={filtros.tipo === "egreso"}
              href={hrefConFiltros(BASE, filtros, { tipo: "egreso" })}
            >
              Egresos
            </FiltroChip>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted">Categoría:</span>
            <FiltroChip
              activo={!filtros.categoria}
              href={hrefConFiltros(BASE, filtros, { categoria: undefined })}
            >
              Todas
            </FiltroChip>
            {categorias.map((c) => (
              <FiltroChip
                key={c}
                activo={filtros.categoria === c}
                href={hrefConFiltros(BASE, filtros, { categoria: c })}
              >
                {c}
              </FiltroChip>
            ))}
          </div>

          {/* Rango de fechas (formulario GET, sin JS de cliente) */}
          <form
            method="get"
            action={BASE}
            className="flex flex-wrap items-end gap-2"
          >
            {filtros.tipo ? (
              <input type="hidden" name="tipo" value={filtros.tipo} />
            ) : null}
            {filtros.categoria ? (
              <input type="hidden" name="categoria" value={filtros.categoria} />
            ) : null}
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Desde
              </label>
              <Input
                type="date"
                name="desde"
                defaultValue={filtros.desde ?? ""}
                className="h-9 w-auto"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">
                Hasta
              </label>
              <Input
                type="date"
                name="hasta"
                defaultValue={filtros.hasta ?? ""}
                className="h-9 w-auto"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Aplicar
            </Button>
            {hayFiltros ? (
              <ButtonLink href={BASE} variant="ghost" size="sm">
                Limpiar
              </ButtonLink>
            ) : null}
          </form>
        </div>

        {/* Saldo del rango visible (cuando hay filtros activos) */}
        {hayFiltros ? (
          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Ingresos (rango)"
              value={formatBs(balanceVisible.ingresos)}
              tone="success"
            />
            <StatCard
              label="Egresos (rango)"
              value={formatBs(balanceVisible.egresos)}
              tone="danger"
            />
            <StatCard
              label="Saldo del rango"
              value={formatBs(balanceVisible.saldo)}
              tone={balanceVisible.saldo >= 0 ? "gold" : "danger"}
            />
          </div>
        ) : null}

        {/* Resumen por categoría del rango visible */}
        {resumenVisible.length ? (
          <div className="mb-6">
            <ResumenCategorias filas={resumenVisible} />
          </div>
        ) : null}

        <Card>
          {visiblesConSaldo.length ? (
            <TablaMovimientos
              filas={visiblesConSaldo}
              miembros={miembros}
              escribir={escribir}
            />
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<Receipt className="size-8" />}
                title={
                  hayFiltros
                    ? "No hay movimientos con esos filtros"
                    : "Aún no hay movimientos registrados"
                }
                description={
                  hayFiltros
                    ? "Pruebe con otro tipo, categoría o rango de fechas, o quite los filtros."
                    : "Registre el primer ingreso o egreso de la caja del Taller."
                }
                action={
                  escribir && !hayFiltros ? <RegistrarMovimiento /> : undefined
                }
              />
            </div>
          )}
        </Card>
      </section>

      {/* Tronco de Beneficencia */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <HandHeart className="size-5 text-gold" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Tronco de Beneficencia
          </h2>
        </div>
        <p className="mb-4 max-w-2xl text-sm text-muted">
          Recaudaciones del Tronco de la Viuda y ayudas fraternales a los HH∴ y
          sus familias. Su saldo se administra de forma separada de la caja
          general del Taller.
        </p>

        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="Recaudado"
            value={formatBs(balanceBeneficencia.ingresos)}
            tone="success"
            hint="Troncos y donaciones"
            icon={<HandHeart className="size-5" />}
          />
          <StatCard
            label="Entregado en ayudas"
            value={formatBs(balanceBeneficencia.egresos)}
            tone="warning"
            hint="Auxilios a HH∴ y familias"
          />
          <StatCard
            label="Saldo del Tronco"
            value={formatBs(balanceBeneficencia.saldo)}
            tone={balanceBeneficencia.saldo >= 0 ? "gold" : "danger"}
            hint="Disponible para beneficencia"
            icon={<Wallet className="size-5" />}
          />
        </div>

        <Card>
          {beneficenciaConSaldo.length ? (
            <TablaMovimientos
              filas={beneficenciaConSaldo}
              miembros={miembros}
              escribir={escribir}
            />
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<HandHeart className="size-8" />}
                title="El Tronco de Beneficencia aún no tiene movimientos"
                description="Las recaudaciones del Tronco de la Viuda y las ayudas a los HH∴ aparecerán aquí."
              />
            </div>
          )}
        </Card>
      </section>
    </>
  );
}
