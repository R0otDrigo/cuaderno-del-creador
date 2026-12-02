import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

// Local: archivo SQLite. Vercel: Turso (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN).
export const db = drizzle(
  createClient({
    url: process.env.TURSO_DATABASE_URL || "file:local.db",
    authToken: process.env.TURSO_AUTH_TOKEN,
  }),
  { schema },
);
export { schema };
