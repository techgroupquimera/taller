/**
 * Repo genérico — API única de acceso a datos para TODOS los módulos.
 *
 * En MODO DEMO usa el store en memoria.
 * Con keys de Supabase usa la base real (RLS filtra por logia automáticamente).
 *
 * Uso desde Server Components / Server Actions:
 *   const lista = await repo.list("miembro", { estado: "activo" });
 *   const uno   = await repo.get("tenida", id);
 *   await repo.insert("obolo", { ... });
 *   await repo.update("obolo", id, { estado: "pagado" });
 *   await repo.remove("plancha", id);
 *
 * Los módulos NO deben hablar con Supabase directamente: usan este repo,
 * así el modo demo y el real funcionan con el mismo código.
 */
import "server-only";
import { DEMO_MODE } from "@/lib/config";
import { store, type TableName } from "@/lib/data/store";
import { currentLogiaId } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Row = Record<string, unknown> & { id: string };
type Filter = Record<string, unknown>;

function matches(row: Row, filter?: Filter): boolean {
  if (!filter) return true;
  return Object.entries(filter).every(([k, v]) => row[k] === v);
}

function genId(table: TableName): string {
  return `${table}_${Math.random().toString(36).slice(2, 10)}`;
}

export const repo = {
  async list<T = Row>(table: TableName, filter?: Filter): Promise<T[]> {
    if (DEMO_MODE) {
      const rows = store()[table] as Row[];
      return rows.filter((r) => matches(r, filter)) as T[];
    }
    const sb = await createClient();
    let q = sb.from(table).select("*");
    if (filter) for (const [k, v] of Object.entries(filter)) q = q.eq(k, v);
    const { data, error } = await q;
    if (error) throw new Error(`[repo.list ${table}] ${error.message}`);
    return (data ?? []) as T[];
  },

  async get<T = Row>(table: TableName, id: string): Promise<T | null> {
    if (DEMO_MODE) {
      const rows = store()[table] as Row[];
      return (rows.find((r) => r.id === id) as T) ?? null;
    }
    const sb = await createClient();
    const { data, error } = await sb.from(table).select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(`[repo.get ${table}] ${error.message}`);
    return (data as T) ?? null;
  },

  async insert<T = Row>(table: TableName, values: Partial<Row>): Promise<T> {
    if (DEMO_MODE) {
      const rows = store()[table] as Row[];
      const row = {
        id: (values.id as string) ?? genId(table),
        logia_id: values.logia_id ?? (await currentLogiaId()),
        created_at: new Date().toISOString(),
        ...values,
      } as Row;
      rows.unshift(row);
      return row as T;
    }
    const sb = await createClient();
    const payload = { logia_id: await currentLogiaId(), ...values };
    const { data, error } = await sb.from(table).insert(payload).select().single();
    if (error) throw new Error(`[repo.insert ${table}] ${error.message}`);
    return data as T;
  },

  async update<T = Row>(table: TableName, id: string, patch: Partial<Row>): Promise<T> {
    if (DEMO_MODE) {
      const rows = store()[table] as Row[];
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error(`[repo.update ${table}] no existe ${id}`);
      rows[idx] = { ...rows[idx], ...patch };
      return rows[idx] as T;
    }
    const sb = await createClient();
    const { data, error } = await sb.from(table).update(patch).eq("id", id).select().single();
    if (error) throw new Error(`[repo.update ${table}] ${error.message}`);
    return data as T;
  },

  async remove(table: TableName, id: string): Promise<void> {
    if (DEMO_MODE) {
      const rows = store()[table] as Row[];
      const idx = rows.findIndex((r) => r.id === id);
      if (idx !== -1) rows.splice(idx, 1);
      return;
    }
    const sb = await createClient();
    const { error } = await sb.from(table).delete().eq("id", id);
    if (error) throw new Error(`[repo.remove ${table}] ${error.message}`);
  },
};
