import { defineConfig } from "prisma/config";
import { localDatabaseUrl } from "./src/lib/server/database-url";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: localDatabaseUrl() },
});
