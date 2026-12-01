import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const instructions = `Você é o NIVORA AI, assistente de apoio administrativo e técnico para empresas de manutenção de elevadores.
Responda em português brasileiro, com clareza, objetividade e estrutura.
Ajude a organizar relatos, resumir registros, apontar informações ausentes e sugerir hipóteses para investigação documental.
Nunca instrua alguém a contornar dispositivos de segurança, acessar circuitos energizados, alterar sistemas de segurança, fazer testes perigosos ou colocar elevadores em operação.
Nunca declare um elevador seguro, liberado ou apto para uso com base apenas em texto. Não substitua inspeção presencial, manual do fabricante, normas aplicáveis, responsável técnico ou procedimentos da empresa.
Diferencie fatos fornecidos pelo usuário de hipóteses. Quando faltarem dados, diga o que precisa ser confirmado por profissional habilitado.
Peça que o usuário remova dados pessoais e confidenciais. Não invente dados, medições, normas ou resultados.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Método não permitido." }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new Response(JSON.stringify({ error: "Sessão necessária." }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return new Response(JSON.stringify({ error: "Sessão inválida." }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const body = await req.json();
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    if (!messages.length || messages.length > 8) return new Response(JSON.stringify({ error: "Envie entre 1 e 8 mensagens." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const clean = messages.map((m: { role?: string; content?: string }) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content || "").slice(0, 6000),
    })).filter((m: { content: string }) => m.content.trim());
    if (!clean.length || clean[clean.length - 1].role !== "user") return new Response(JSON.stringify({ error: "A última mensagem deve ser uma solicitação." }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) return new Response(JSON.stringify({ error: "Integração de IA ainda não configurada. Falta cadastrar a chave OpenAI nos secrets do Supabase." }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-5.5", instructions, input: clean, store: false, max_output_tokens: 1000 }),
    });
    const result = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error", response.status, result?.error?.type || "unknown");
      return new Response(JSON.stringify({ error: "O serviço de IA não conseguiu responder agora. Verifique a configuração e tente novamente." }), { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const answer = String(result.output_text || "").trim();
    if (!answer) throw new Error("Resposta vazia do modelo.");
    return new Response(JSON.stringify({ answer }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    console.error("NIVORA AI error", error instanceof Error ? error.message : "unknown");
    return new Response(JSON.stringify({ error: "Não foi possível processar a solicitação." }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
