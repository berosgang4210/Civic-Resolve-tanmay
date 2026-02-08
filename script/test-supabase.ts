/**
 * Local Supabase connectivity test.
 * Run: npm run test:supabase (or npx tsx script/test-supabase.ts)
 */
import { createClient } from "@supabase/supabase-js";
import { getSupabaseUrl, getSupabaseAnonKey } from "../lib/supabase-config";

async function testSupabase() {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  console.log("Supabase URL:", url ? `${url.slice(0, 40)}...` : "(not set)");
  console.log("Anon key:", anonKey ? "set" : "(not set)");

  if (!url || !anonKey) {
    console.error("\n❌ Supabase not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY (or use defaults in lib/supabase-config.ts).");
    process.exit(1);
  }

  const supabase = createClient(url, anonKey);

  try {
    const { data, error } = await supabase.from("issues").select("id").limit(1);
    if (error) {
      console.error("\n❌ Supabase query failed:", error.message);
      console.error("   (Ensure migrations are applied: Supabase Dashboard → SQL Editor → run migrations from Supabase/migrations/)");
      process.exit(1);
    }
    console.log("\n✅ Supabase connected. Config is working.");
    process.exit(0);
  } catch (err: any) {
    console.error("\n❌ Test failed:", err?.message || err);
    process.exit(1);
  }
}

testSupabase();
