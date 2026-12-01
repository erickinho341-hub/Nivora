import { useState } from "react";
import { BrainCircuit, Send, Sparkles, AlertTriangle, RotateCcw } from "lucide-react";
import { database } from "../lib/database";

type Message = { role: "user" | "assistant"; content: string };

const suggestions = [
  "Analise este relato de falha e organize hipóteses para investigação segura.",
  "Resuma este relatório de manutenção para o administrador.",
  "Identifique informações que estão faltando neste registro técnico.",
  "Monte um resumo gerencial a partir destas ocorrências."
];

export default function NIVORAAssistente() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function enviar(texto?: string) {
    const pergunta = (texto ?? prompt).trim();
    if (!pergunta || loading) return;
    if (!database) { setError("A conexão com o banco não está configurada."); return; }
    setError("");
    setPrompt("");
    const next = [...messages, { role: "user" as const, content: pergunta }];
    setMessages(next);
    setLoading(true);
    try {
      const { data, error: invokeError } = await database.functions.invoke("nivora-ai", {
        body: { messages: next.slice(-8) }
      });
      if (invokeError) throw invokeError;
      if (!data?.answer) throw new Error("A IA não retornou uma resposta. Tente novamente.");
      setMessages(current => [...current, { role: "assistant", content: String(data.answer) }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível consultar o NIVORA AI.");
      setMessages(current => current.slice(0, -1));
      setPrompt(pergunta);
    } finally {
      setLoading(false);
    }
  }

  return <div style={{ display: "grid", gap: 16 }}>
    <section className="nv-welcome" style={{ marginBottom: 0 }}>
      <span className="nv-welcome-label"><Sparkles size={13} style={{ verticalAlign: "middle" }} /> INTELIGÊNCIA ARTIFICIAL · NIVORA AI</span>
      <h1>Assistente inteligente para a operação.</h1>
      <p>Organize informações, resuma relatórios e analise padrões a partir dos dados que você fornecer. A IA apoia a equipe; não substitui inspeções, procedimentos ou decisões técnicas.</p>
    </section>

    <section className="nv-panel" style={{ display: "grid", gap: 13 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span className="nv-quick-icon"><BrainCircuit size={20}/></span>
        <div><strong style={{ color: "#e8f4ff", fontSize: 13 }}>Conversa com NIVORA AI</strong><small style={{ display: "block", color: "#829bb5", marginTop: 3 }}>Não inclua nomes, telefones, endereços ou outros dados pessoais de clientes.</small></div>
        <button type="button" className="nv-logout" style={{ marginLeft: "auto" }} onClick={() => { setMessages([]); setError(""); }}><RotateCcw size={14}/> Limpar</button>
      </div>

      {messages.length === 0 ? <div style={{ padding: "18px 12px", border: "1px dashed rgba(117,163,204,.22)", borderRadius: 12 }}>
        <strong style={{ color: "#d9ebfa", fontSize: 13 }}>Como posso ajudar?</strong>
        <p style={{ color: "#829bb5", fontSize: 11, margin: "6px 0 13px" }}>Escolha um exemplo ou escreva sua solicitação.</p>
        <div style={{ display: "grid", gap: 8 }}>
          {suggestions.map(s => <button key={s} type="button" className="nv-tab" style={{ textAlign: "left", justifyContent: "flex-start" }} onClick={() => void enviar(s)}>{s}</button>)}
        </div>
      </div> : <div aria-live="polite" style={{ display: "grid", gap: 12, maxHeight: 480, overflowY: "auto" }}>
        {messages.map((m, i) => <article key={i} style={{ justifySelf: m.role === "user" ? "end" : "stretch", maxWidth: m.role === "user" ? "88%" : "100%", padding: 13, borderRadius: 12, background: m.role === "user" ? "#123b59" : "#10243a", border: "1px solid rgba(117,163,204,.15)", whiteSpace: "pre-wrap", color: "#e5f2ff", fontSize: 12, lineHeight: 1.65 }}>
          <small style={{ display: "block", color: "#67d4fa", fontWeight: 800, marginBottom: 6 }}>{m.role === "user" ? "VOCÊ" : "NIVORA AI"}</small>{m.content}
        </article>)}
        {loading && <p style={{ color: "#83bcd8", fontSize: 12 }}>NIVORA AI está analisando...</p>}
      </div>}

      {error && <div className="nv-metrics-error"><AlertTriangle size={14} style={{ verticalAlign: "middle", marginRight: 6 }}/>{error}</div>}
      <form onSubmit={e => { e.preventDefault(); void enviar(); }} style={{ display: "flex", gap: 8, alignItems: "end" }}>
        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={6000} rows={3} placeholder="Descreva a situação ou cole um trecho do relatório (sem dados pessoais)..." style={{ flex: 1, resize: "vertical", minWidth: 0, padding: 12, borderRadius: 10, border: "1px solid rgba(117,163,204,.25)", background: "#071827", color: "#e8f4ff", font: "12px 'DM Sans',sans-serif" }}/>
        <button type="submit" disabled={loading || !prompt.trim()} className="nv-test-button" style={{ marginTop: 0, minHeight: 42 }}><Send size={15}/> Enviar</button>
      </form>
      <p style={{ margin: 0, color: "#6f8ca8", fontSize: 10, lineHeight: 1.5 }}>As respostas podem conter erros. Confirme informações técnicas em manuais oficiais e procedimentos da empresa. Esta primeira versão analisa apenas o texto enviado nesta conversa; ainda não consulta automaticamente o banco de dados do NIVORA.</p>
    </section>
  </div>;
}
