"use client";

/**
 * Controles interactivos del módulo Óbolos (componentes "use client").
 * Todas las mutaciones se delegan a las Server Actions de ./actions.
 */
import * as React from "react";
import { useRouter } from "next/navigation";
import { useActionState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { CalendarRange, CircleDollarSign, FilePlus2, AlertTriangle, Check, Filter } from "lucide-react";
import {
  Button,
  Select,
  Input,
  Field,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui";
import { formatBs, formatPeriodo } from "@/lib/format";
import {
  marcarPagado,
  marcarMora,
  generarObolosPeriodo,
  type OboloActionState,
} from "./actions";
import { ESTADO_OBOLO_LABEL, type EstadoObolo } from "@/lib/types";
import type { FiltroEstado } from "./logic";

const METODOS = ["Efectivo", "Transferencia", "QR", "Tarjeta"] as const;

/* ───────────────── Selector de periodo (navega por ?periodo) ───────────────── */

export function SelectorPeriodo({
  periodo,
  periodos,
}: {
  periodo: string;
  periodos: string[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  // Garantizar que el periodo actual esté siempre disponible en la lista.
  const opciones = Array.from(new Set([periodo, ...periodos])).sort().reverse();

  return (
    <div className="inline-flex items-center gap-2">
      <CalendarRange className="size-4 text-gold" />
      <Select
        aria-label="Periodo"
        value={periodo}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.value;
          start(() => router.push(`/obolos?periodo=${v}`));
        }}
        className="w-44"
      >
        {opciones.map((p) => (
          <option key={p} value={p}>
            {formatPeriodo(p)}
          </option>
        ))}
      </Select>
    </div>
  );
}

/* ───────────────── Filtro por estado (navega por ?estado) ───────────────── */

const FILTRO_OPCIONES: { value: FiltroEstado; label: string }[] = [
  { value: "todos", label: "Todos los estados" },
  ...(["mora", "pendiente", "pagado", "exento"] as EstadoObolo[]).map((e) => ({
    value: e as FiltroEstado,
    label: ESTADO_OBOLO_LABEL[e],
  })),
];

export function FiltroEstadoControl({
  periodo,
  estado,
}: {
  periodo: string;
  estado: FiltroEstado;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <div className="inline-flex items-center gap-2">
      <Filter className="size-4 text-gold" />
      <Select
        aria-label="Filtrar por estado"
        value={estado}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.value;
          const qs = v === "todos" ? `?periodo=${periodo}` : `?periodo=${periodo}&estado=${v}`;
          start(() => router.push(`/obolos${qs}`));
        }}
        className="w-44"
      >
        {FILTRO_OPCIONES.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

/* ───────────────── Botón cobrar (con método) por fila ───────────────── */

export function BotonCobrar({ oboloId }: { oboloId: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = React.useState(false);
  const [metodo, setMetodo] = React.useState<(typeof METODOS)[number]>("Transferencia");
  const [pending, start] = useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function confirmar() {
    setError(null);
    start(async () => {
      const res = await marcarPagado(oboloId, metodo);
      if (res.ok) {
        setAbierto(false);
        router.refresh();
      } else {
        setError(res.error ?? "No se pudo cobrar el óbolo.");
      }
    });
  }

  if (!abierto) {
    return (
      <Button size="sm" variant="gold" onClick={() => setAbierto(true)}>
        <CircleDollarSign className="size-4" />
        Cobrar
      </Button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <Select
          aria-label="Método de pago"
          value={metodo}
          disabled={pending}
          onChange={(e) => setMetodo(e.target.value as (typeof METODOS)[number])}
          className="h-8 w-36 py-0 text-xs"
        >
          {METODOS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
        <Button size="sm" variant="gold" disabled={pending} onClick={confirmar}>
          <Check className="size-4" />
          {pending ? "..." : "Confirmar"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => {
            setAbierto(false);
            setError(null);
          }}
        >
          Cancelar
        </Button>
      </div>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}

/* ───────────────── Botón marcar mora ───────────────── */

export function BotonMarcarMora({ periodo }: { periodo: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = React.useState<string | null>(null);

  function ejecutar() {
    setMsg(null);
    start(async () => {
      const res = await marcarMora(periodo);
      setMsg(res.ok ? res.mensaje ?? "Listo." : res.error ?? "Error.");
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" variant="outline" disabled={pending} onClick={ejecutar}>
        <AlertTriangle className="size-4" />
        {pending ? "Procesando..." : "Marcar vencidos en mora"}
      </Button>
      {msg ? <p className="text-xs text-muted">{msg}</p> : null}
    </div>
  );
}

/* ───────────────── Panel: emitir óbolos del periodo ───────────────── */

function SubmitEmitir() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" disabled={pending}>
      <FilePlus2 className="size-4" />
      {pending ? "Emitiendo..." : "Emitir óbolos"}
    </Button>
  );
}

export function PanelGenerar({
  periodo,
  montoSugerido,
}: {
  periodo: string;
  montoSugerido: number;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState<OboloActionState | null, FormData>(
    async (prev, fd) => {
      const res = await generarObolosPeriodo(prev, fd);
      if (res.ok) router.refresh();
      return res;
    },
    null
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Emitir capitación del periodo</CardTitle>
        <CardDescription>
          Genera óbolos pendientes de {formatPeriodo(periodo)} para los HH∴ activos
          que aún no lo tengan. Vence el día 10.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="periodo" value={periodo} />
          <Field label="Monto por hermano (Bs)" className="mb-0">
            <Input
              type="number"
              name="monto"
              min={1}
              step="1"
              defaultValue={montoSugerido}
              required
              className="w-40"
            />
          </Field>
          <SubmitEmitir />
        </form>
        {state?.error ? (
          <p className="mt-2 text-sm text-danger">{state.error}</p>
        ) : state?.mensaje ? (
          <p className="mt-2 text-sm text-success">{state.mensaje}</p>
        ) : (
          <p className="mt-2 text-xs text-muted">
            Sugerencia actual: {formatBs(montoSugerido)} por hermano.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
