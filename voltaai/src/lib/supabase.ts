import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
/** Só no navegador. A chave é a pública: quem protege os dados são as regras do banco (RLS). */
export function supabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || typeof window === "undefined") return null;
  // "implicit": o link do e-mail funciona em qualquer navegador, não só naquele em que foi pedido
  return (client ??= createClient(url, key, { auth: { flowType: "implicit" } }));
}
