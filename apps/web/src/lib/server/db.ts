import { PrismaClient } from "../../generated/local-prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { localDatabaseUrl } from "./database-url";

export function createDatabase() {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: localDatabaseUrl() }) });
}
const globalDb = globalThis as typeof globalThis & {
  prashnaDb?: ReturnType<typeof createDatabase>;
};
export const db = (globalDb.prashnaDb ??= createDatabase());
