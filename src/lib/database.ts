
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const database = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export function isDatabaseConfigured(): boolean {
  return database !== null;
}

export async function testarConexao() {
  if (!database) {
    return {
      conectado: false,
      mensagem: "Configurações do Supabase não encontradas."
    };
  }

  const { error } = await database
    .from("companies")
    .select("id")
    .limit(1);

  if (error) {
    return {
      conectado: false,
      mensagem: error.message
    };
  }

  return {
    conectado: true,
    mensagem: "Conexão com Supabase funcionando."
  };
}
