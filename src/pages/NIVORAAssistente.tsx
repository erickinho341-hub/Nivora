import { useState } from "react";
import { Bot, Send, Plus, AlertCircle } from "lucide-react";
import { database } from "../lib/database";

type Message = { role: "user" | "assistant"; content: string };

export default function NIVORAAssistente({ audience = "management" }: { audience?: "management" | "technician" | "client" }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function enviar() {
    const pergunta = prompt.trim();
    if (!pergunta || loading) return;
    if (!database) { setError("Banco de dados não conectado."); return; }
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
      if (!data?.answer) throw new Error("Não foi possível obter uma resposta.");
      setMessages(current => [...current, { role: "assistant", content: String(data.answer) }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao consultar a IA.");
      setMessages(current => current.slice(0, -1));
      setPrompt(pergunta);
    } finally {
      setLoading(false);
    }
  }

  return <section style={{ maxWidth: 900, minHeight: "calc(100vh - 155px)", margin: "0 auto", display: "flex", flexDirection: "column", background: "#0b1b2c", border: "1px solid rgba(117,163,204,.16)", borderRadius: 16, overflow: "hidden" }}>
    <header style={{ display: "flex", alignItems: "center", gap: 11, padding: "15px 18px", borderBottom: "1px solid rgba(117,163,204,.14)" }}>
      <span style={{ width: 36, height: 36, display: "grid", placeItems: "center", borderRadius: 11, color: "#061626", background: "linear-gradient(145deg,#56d9ff,#168bdb)" }}><Bot size={21}/></span>
      <div><strong style={{ display: "block", color: "#eff8ff", fontSize: 14 }}>NIVORA AI</strong><small style={{ color: "#7f9ab5", fontSize: 10 }}>{audience === "technician" ? "Apoio à rotina técnica" : audience === "client" ? "Ajuda e informações sobre seus serviços" : "Assistente inteligente"}</small></div>
      <button type="button" onClick={() => { setMessages([]); setError(""); setPrompt(""); }} title="Nova conversa" aria-label="Nova conversa" style={{ marginLeft: "auto", display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: 9, border: "1px solid rgba(117,163,204,.2)", background: "transparent", color: "#9eb9d1", cursor: "pointer" }}><Plus size={17}/></button>
    </header>

    <div aria-live="polite" style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14, padding: "22px clamp(14px,4vw,30px)", overflowY: "auto" }}>
      {messages.length === 0 ? <div style={{ flex: 1, minHeight: 260, display: "grid", placeContent: "center", justifyItems: "center", textAlign: "center", gap: 10 }}>
        <span style={{ width: 54, height: 54, display: "grid", placeItems: "center", borderRadius: 17, background: "rgba(43,159,224,.13)", color: "#65d7ff" }}><Bot size={30}/></span>
        <strong style={{ color: "#eaf5ff", fontSize: 19 }}>Como posso ajudar?</strong>
        <span style={{ color: "#829bb5", fontSize: 12 }}>{audience === "client" ? "Tire dúvidas sobre seus serviços, chamados e acompanhamento de manutenção." : audience === "technician" ? "Peça ajuda para organizar registros, relatórios e dúvidas técnicas gerais." : "Pergunte sobre manutenções, relatórios ou sua operação."}</span>
      </div> : messages.map((m, i) => <article key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "stretch", maxWidth: m.role === "user" ? "85%" : "100%", padding: "12px 15px", borderRadius: 14, background: m.role === "user" ? "#123b59" : "#10243a", border: "1px solid rgba(117,163,204,.13)", whiteSpace: "pre-wrap", color: "#e5f2ff", fontSize: 13, lineHeight: 1.7 }}>
        {m.role === "assistant" && <small style={{ display: "block", color: "#65d7ff", fontWeight: 800, marginBottom: 5 }}>NIVORA AI</small>}
        {m.content}
      </article>)}
      {loading && <div style={{ color: "#83bcd8", fontSize: 12 }}>NIVORA AI está digitando...</div>}
    </div>

    <div style={{ padding: "12px clamp(12px,3vw,22px) 14px", borderTop: "1px solid rgba(117,163,204,.14)", background: "#091827" }}>
      {error && <div style={{ color: "#ffb2b2", fontSize: 11, marginBottom: 8 }}><AlertCircle size={13} style={{ verticalAlign: "middle", marginRight: 5 }}/>{error}</div>}
      <form onSubmit={e => { e.preventDefault(); void enviar(); }} style={{ display: "flex", alignItems: "end", gap: 9, padding: 7, border: "1px solid rgba(117,163,204,.25)", borderRadius: 13, background: "#071321" }}>
        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void enviar(); } }} maxLength={6000} rows={2} placeholder="Envie uma mensagem..." style={{ flex: 1, minWidth: 0, resize: "none", padding: "8px 9px", border: 0, outline: "none", background: "transparent", color: "#e8f4ff", font: "13px 'DM Sans',sans-serif" }}/>
        <button type="submit" disabled={loading || !prompt.trim()} aria-label="Enviar mensagem" style={{ width: 39, height: 39, flex: "0 0 39px", display: "grid", placeItems: "center", border: 0, borderRadius: 10, background: loading || !prompt.trim() ? "#254258" : "linear-gradient(135deg,#56d9ff,#168bdb)", color: "#061626", cursor: loading || !prompt.trim() ? "not-allowed" : "pointer" }}><Send size={17}/></button>
      </form>
      <p style={{ margin: "7px 3px 0", textAlign: "center", color: "#637e98", fontSize: 9 }}>A IA pode cometer erros. Confirme informações técnicas antes de tomar decisões.</p>
    </div>
  </section>;
}
