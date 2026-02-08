import { defineConfig } from "drizzle-kit";

// Support both DATABASE_URL and Supabase connection string
// For Supabase: postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

if (!databaseUrl) {
  console.warn("DATABASE_URL or SUPABASE_DB_URL not set. Drizzle migrations may not work.");
  console.warn("Set DATABASE_URL to your Supabase PostgreSQL connection string for migrations.");
}

export default defineConfig({
  out: "./Supabase/migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl || "",
  },
});
