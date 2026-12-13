import { neon, NeonDbError } from "@neondatabase/serverless";
import { Pool, type QueryResultRow } from "pg";

/**
 * Server-side database access. Do not import this from a client component.
 * Neon hosts use @neondatabase/serverless. A localhost URL uses node-postgres
 * so the same SQL can run against a throwaway database.
 */
export type DbQuery = <T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: readonly unknown[],
) => Promise<T[]>;

let cached: { url: string; query: DbQuery } | null = null;
let pool: Pool | null = null;

export function getDb(): DbQuery {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  if (cached?.url === url) return cached.query;
  const query = isLocalPostgres(url) ? createPgQuery(url) : createNeonQuery(url);
  cached = { url, query };
  return query;
}

function isLocalPostgres(connectionString: string): boolean {
  const url = new URL(connectionString);
  return url.hostname === "localhost" || url.hostname === "127.0.0.1";
}

function createNeonQuery(connectionString: string): DbQuery {
  const sql = neon(connectionString);
  return async <T extends QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ) => {
    const rows = await sql.query(text, params ? [...params] : []);
    if (!Array.isArray(rows)) {
      throw new Error("Unexpected database response.");
    }
    return rows as T[];
  };
}

function createPgQuery(connectionString: string): DbQuery {
  pool ??= new Pool({ connectionString, max: 4 });
  const active = pool;
  return async <T extends QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ) => {
    const result = await active.query<T>(text, params ? [...params] : []);
    return result.rows;
  };
}

export function isDuplicateSchemaError(error: unknown): boolean {
  const code = errorCode(error);
  return code === "42P07" || code === "42710";
}

function errorCode(error: unknown): string | undefined {
  if (error instanceof NeonDbError) return error.code;
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = error.code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}
