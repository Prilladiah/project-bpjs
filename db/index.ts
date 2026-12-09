import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// no-store: hasil query tidak pernah disimpan di cache Next.js
const sql = neon(process.env.DATABASE_URL!, {
  fetchOptions: { cache: "no-store" },
});

export const db = drizzle(sql, { schema });
export { schema };