import { config } from "dotenv";
import { resolve } from "node:path";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  config();
  if (!process.env.DATABASE_URL) {
    config({ path: resolve(process.cwd(), "../../.env") });
    config({ path: resolve(__dirname, "../../../.env") });
  }
}

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://orbit_admin:orbit@localhost:5432/orbit";

export const pool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

export const db = drizzle(pool, {
  schema,
  logger: process.env.NODE_ENV === "development",
});
