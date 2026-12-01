import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { ArrowLeft, CalendarDays, ClipboardList, Printer, Send, Save, RefreshCw } from "lucide-react";
import { database } from "../lib/database";
import EvidenciasManutencao from "./EvidenciasManutencao";

type Props = { session: Session; companyId: string; tecnico: { id: string; name: string; company_id: string }; visitaId: string; onBack: () => void };
type Row = { id: string; [key: string]: any };
type Item = { id: string; category: string; description: string; frequency: string | null; display_order: number };
type Result = { id: string; plan_item_id: string; checklist_item_id: string; result: string; justification: string | null; observations: string | null };
const theme = { bg: "#071321", panel: "#0d2034", panel2: "#091a2b", border: "#29445f", text: "#e8f3ff", muted: "#91a9c1", cyan: "#65d7ff" };
const panel = { padding: 16, border: "1px solid " + theme.border, borderRadius: 13, background: theme.panel };
const btn = { display: "inline-flex", alignItems: "center", gap: 7, padding: "9px 12px", border: "1px solid " + theme.border, borderRadius: 8, background: "#102a43", color: theme.text, fontSize: 11, fontWeight: 700, cursor: "pointer" };
const input = { display: "block", boxSizing: "border-box" as const, width: "100%", marginTop: 5, padding: 10, border: "1px solid " + theme.border, borderRadius: 8, background: theme.panel2, color: theme.text };
function fmt(v: string | null | undefined) { if (!v) return "Não informado"; const d = new Date(v.length === 10 ? v + "T12:00:00" : v); return Number.isNaN(d.getTime()) ? v : d.toLocaleString("pt-BR"); }
function labelResult(v: string | undefined) { return v === "performed" ? "Conforme" : v === "not_performed" ? "Não conforme" : v === "not_applicable" ? "Não se aplica" : "Não preenchido"; }
function Info({ label, value }: { label: string; value: string }) { return <div style={{ padding: 10, borderRadius: 8, background: theme.panel2 }}><small style={{ color: theme.muted }}>{label}</small><strong style={{ display: "block", fontSize: 12, marginTop: 4 }}>{value}</strong></div>; }

export default function DetalheManutencao({ session, companyId, tecnico, visitaId, onBack }: Props) {
 const [visita, setVisita] = useState<Row | null>(null);
 const [elevador, setElevador] = useState<Row | null>(null);
 const [cliente, setCliente] = useState<Row | null>(null);
 const [itens, setItens] = useState<Item[]>([]);
 const [resultados, setResultados] = useState<Result[]>([]);
 const [responsavel, setResponsavel] = useState(tecnico.name);
 const [situacaoChegada, setSituacaoChegada] = useState("");
 const [situacaoSaida, setSituacaoSaida] = useState("");
 const [motivos, setMotivos] = useState<Record<string, string>>({});
 const [salvando, setSalvando] = useState(false);
 const [carregando, setCarregando] = useState(true);
 const [erro, setErro] = useState("");
 const [mensagem, setMensagem] = useState("");

 const carregar = useCallback(async () => {
  if (!database) return;
  setCarregando(true); setErro("");
  try {
   const { data: v, error: ev } = await database.from("maintenance_plan_items").select("*").eq("id", visitaId).eq("company_id", companyId).maybeSingle();
   if (ev) throw ev;
   if (!v) throw new Error("Manutenção não encontrada ou sem permissão.");
   setVisita(v as Row); setResponsavel(v.responsible_name || tecnico.name); setSituacaoChegada(v.elevator_condition_arrival || ""); setSituacaoSaida(v.elevator_condition_departure || "");
   const [e, c, r] = await Promise.all([
    database.from("elevators").select("*").eq("id", v.elevator_id).eq("company_id", companyId).maybeSingle(),
    database.from("maintenance_checklist_items").select("id,category,description,frequency,display_order").eq("active", true).order("display_order"),
    database.from("maintenance_checklist_results").select("*").eq("company_id", companyId).eq("plan_item_id", visitaId)
   ]);
   if (e.error) throw e.error; if (c.error) throw c.error; if (r.error) throw r.error;
   setElevador(e.data as Row | null); setItens((c.data || []) as Item[]); setResultados((r.data || []) as Result[]);
   if (e.data?.client_id) {
    const { data, error } = await database.from("clients").select("name,phone,email,address").eq("id", e.data.client_id).eq("company_id", companyId).maybeSingle();
    if (error) throw error; setCliente(data as Row | null);
   } else setCliente(null);
  } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível carregar a manutenção."); }
  finally { setCarregando(false); }
 }, [visitaId, companyId, tecnico.name]);
 useEffect(() => { void carregar(); }, [carregar]);

 async function salvarResponsavel() {
  if (!database || !visita) return; setSalvando(true); setErro("");
  try {
   const { error } = await database.from("maintenance_plan_items").update({ responsible_name: responsavel.trim() || null }).eq("id", visitaId).eq("company_id", companyId);
   if (error) throw error; setVisita({ ...visita, responsible_name: responsavel.trim() }); setMensagem("Responsável atualizado.");
  } catch (e) { setErro(e instanceof Error ? e.message : "Falha ao salvar responsável."); }
  finally { setSalvando(false); }
 }
 async function marcar(item: Item, result: string) {
  if (!database || !visita) return;
  const motivo = (motivos[item.id] || resultados.find(r => r.checklist_item_id === item.id)?.justification || "").trim();
  if (result === "not_performed" && !motivo) { setErro("Informe o motivo da não conformidade antes de salvar este item."); return; }
  if (visita.status !== "in_progress") { setErro("Inicie a manutenção antes de alterar o checklist."); return; }
  setSalvando(true); setErro("");
  try {
   const old = resultados.find(r => r.checklist_item_id === item.id);
   if (old) {
    const { error } = await database.rpc("nivora_corrigir_resultado_checklist", { p_resultado_id: old.id, p_result: result, p_justification: result === "not_performed" ? motivo : null, p_observations: null });
    if (error) throw error; setResultados(rs => rs.map(r => r.id === old.id ? { ...r, result, justification: result === "not_performed" ? motivo : null } : r));
   } else {
    const { data, error } = await database.from("maintenance_checklist_results").insert({ company_id: companyId, plan_item_id: visitaId, checklist_item_id: item.id, result, justification: result === "not_performed" ? motivo : null, observations: null, completed_by: session.user.id, completed_at: new Date().toISOString() }).select("*").single();
    if (error) throw error; setResultados(rs => [...rs, data as Result]);
   }
  } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar a marcação."); }
  finally { setSalvando(false); }
 }
 async function salvarSituacaoElevador() {
  if (!database || !visita) return;
  setSalvando(true); setErro(""); setMensagem("");
  try {
   const { error } = await database.from("maintenance_plan_items").update({ elevator_condition_arrival: situacaoChegada.trim() || null, elevator_condition_departure: situacaoSaida.trim() || null }).eq("id", visitaId).eq("company_id", companyId);
   if (error) throw error;
   setVisita({ ...visita, elevator_condition_arrival: situacaoChegada.trim(), elevator_condition_departure: situacaoSaida.trim() });
   setMensagem("Situação do elevador na chegada e na saída salva.");
  } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar a situação do elevador."); }
  finally { setSalvando(false); }
 }

 async function alterarStatus(acao: "iniciar" | "enviar") {
  if (!database) return; setSalvando(true); setErro("");
  try {
   const { error } = await database.rpc("nivora_atualizar_status_visita", { p_plan_item_id: visitaId, p_acao: acao, p_comentarios: null });
   if (error) throw error; setMensagem(acao === "iniciar" ? "Manutenção iniciada." : "Manutenção enviada para aprovação."); await carregar();
  } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível atualizar o status."); }
  finally { setSalvando(false); }
 }
 function enviarWhatsApp() {
  const tel = String(cliente?.phone || "").replace(/\D/g, "");
  if (!tel) { setErro("O cliente não possui WhatsApp cadastrado."); return; }
  const texto = encodeURIComponent("Olá, " + (cliente?.name || "cliente") + ". Segue o relatório da manutenção do elevador " + (elevador?.identification || "") + ". O PDF foi preparado pelo NIVORA; anexe o arquivo salvo nesta página.");
  window.open("https://wa.me/" + (tel.startsWith("55") ? tel : "55" + tel) + "?text=" + texto, "_blank", "noopener,noreferrer");
 }
 const status = visita?.status === "in_progress" ? "Em andamento" : visita?.status === "submitted" ? "Enviada para análise" : visita?.status === "approved" ? "Aprovada" : visita?.status === "returned" ? "Devolvida" : visita?.status === "scheduled" ? "Pendente" : visita?.status || "Não informado";
 const categorias = [...new Set(itens.map(i => i.category))];

 return <main style={{ minHeight: "100vh", background: theme.bg, color: theme.text, padding: 16 }}>
 <style>{'@page{size:A4 landscape;margin:6mm}@media print{html,body,#root{background:white!important;margin:0!important;padding:0!important;width:100%!important}.nv-detail-actions,.nv-detail-noprint{display:none!important}.nv-detail-page{background:white!important;color:#111!important;max-width:none!important;width:100%!important;margin:0!important;padding:0!important;gap:4px!important;font-size:8px!important}.nv-detail-page section{background:white!important;color:#111!important;border:1px solid #bbb!important;border-radius:4px!important;padding:6px!important;margin:0!important;break-inside:avoid}.nv-detail-page p{margin:2px 0!important;font-size:8px!important;line-height:1.15!important;color:#222!important}.nv-detail-page small{font-size:7px!important;color:#333!important}.nv-detail-page h1{font-size:14px!important;margin:2px 0!important;color:#111!important}.nv-detail-page h2{font-size:10px!important;margin:0 0 4px!important;color:#111!important}.nv-detail-page h3{font-size:8px!important;margin:3px 0 1px!important;color:#111!important}.nv-detail-page strong{color:#111!important}.nv-detail-page section:first-of-type>div{gap:3px!important;margin-top:5px!important}.nv-detail-page section:first-of-type>div>div{padding:4px!important}.nv-detail-page section:nth-of-type(2)>div:last-child{margin-top:4px!important;padding-top:4px!important}.nv-detail-page section:nth-of-type(2)>div:last-child p{display:inline-block;margin-right:14px!important}.nv-detail-page section:nth-of-type(3){display:block!important}.nv-detail-page section:nth-of-type(3)>div>h3{margin-top:3px!important}.nv-print-check{display:inline-block!important;vertical-align:top!important;width:49%!important;box-sizing:border-box!important;padding:3px 5px!important;margin:0!important;border-top:1px solid #ddd!important;break-inside:avoid!important}.nv-print-check strong{font-size:7.5px!important}.nv-print-check small{font-size:7px!important}.nv-print-check p{font-size:7px!important}.nv-evidence-controls,.nv-evidence-actions{display:none!important}.nv-evidence-grid{display:flex!important;flex-wrap:wrap!important;gap:3px!important;margin:3px 0!important}.nv-evidence-card{border:0!important;padding:2px!important;max-width:32%!important}.nv-evidence-card img,.nv-evidence-card video,.nv-evidence-card a{display:none!important}.nv-evidence-card p{font-size:7px!important}.nv-detail-page>p:last-child{font-size:6px!important;margin-top:2px!important}}'}</style>
 <div className="nv-detail-page" style={{ maxWidth: 980, margin: "0 auto", display: "grid", gap: 13 }}>
  <header className="nv-detail-actions" style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
   <button onClick={onBack} style={btn}><ArrowLeft size={15}/> Voltar ao painel</button>
   <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}><button onClick={() => window.print()} style={btn}><Printer size={15}/> Gerar / salvar PDF</button><button onClick={enviarWhatsApp} style={{ ...btn, background: "#0d735b" }}><Send size={15}/> Enviar ao cliente</button></div>
  </header>
  {erro && <div style={{ padding: 10, borderRadius: 8, background: "#3b1c2a", color: "#ffc1c9" }}>{erro}</div>}
  {mensagem && <div style={{ padding: 10, borderRadius: 8, background: "#103b35", color: "#a7f0d5" }}>{mensagem}</div>}
  {carregando ? <p>Carregando documento completo...</p> : visita && <>
   <section style={panel}>
    <small style={{ color: theme.cyan, letterSpacing: 1 }}>RELATÓRIO TÉCNICO DE MANUTENÇÃO</small>
    <h1 style={{ fontSize: 22, margin: "7px 0" }}>{elevador?.identification || "Manutenção preventiva"}</h1>
    <p style={{ color: theme.muted, margin: 0 }}>{cliente?.name || "Cliente não identificado"} · {status}</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 9, marginTop: 16 }}>
     <Info label="Data programada" value={fmt(visita.scheduled_date)}/><Info label="Frequência" value={visita.frequency || "Não informada"}/><Info label="Técnico" value={tecnico.name}/><Info label="Responsável" value={responsavel}/><Info label="Situação" value={status}/><Info label="Endereço" value={cliente?.address || elevador?.address || "Não informado"}/>
    </div>
    {visita.instructions && <p style={{ marginTop: 13, color: theme.muted }}><b>Orientações:</b> {visita.instructions}</p>}
    <div className="nv-detail-noprint" style={{ marginTop: 12, display: "flex", alignItems: "end", gap: 8, flexWrap: "wrap" }}><label style={{ flex: 1, minWidth: 210, fontSize: 11, color: theme.muted }}>Nome do responsável<input value={responsavel} onChange={e => setResponsavel(e.target.value)} style={input}/></label><button onClick={() => void salvarResponsavel()} disabled={salvando} style={btn}><Save size={14}/> Salvar responsável</button></div>
   </section>
   <section style={panel}><h2 style={{ fontSize: 16, marginTop: 0 }}>Situação do elevador</h2><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 12 }}><label style={{ fontSize: 12, color: theme.muted }}>Condição encontrada na chegada<textarea value={situacaoChegada} onChange={e => setSituacaoChegada(e.target.value)} rows={4} placeholder="Descreva a situação do elevador quando o técnico chegou..." style={input}/></label><label style={{ fontSize: 12, color: theme.muted }}>Condição do elevador ao sair<textarea value={situacaoSaida} onChange={e => setSituacaoSaida(e.target.value)} rows={4} placeholder="Registre como o elevador ficou ao término da visita..." style={input}/></label></div><button className="nv-detail-noprint" disabled={salvando} onClick={() => void salvarSituacaoElevador()} style={{ ...btn, marginTop: 10 }}><Save size={14}/> Salvar situação</button><div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid " + theme.border }}><p><strong>Condição na chegada:</strong> {situacaoChegada.trim() || "Não registrada"}</p><p><strong>Condição ao sair:</strong> {situacaoSaida.trim() || "Não registrada"}</p></div></section>
   <section className="nv-checklist" style={panel}><h2 style={{ fontSize: 16, marginTop: 0 }}><ClipboardList size={17} style={{ verticalAlign: "middle", marginRight: 7 }}/>Checklist completo</h2>
    {itens.length === 0 ? <p style={{ color: theme.muted }}>Nenhuma atividade cadastrada.</p> : categorias.map(cat => <div key={cat}><h3 style={{ color: theme.cyan, fontSize: 13 }}>{cat}</h3>{itens.filter(i => i.category === cat).map(item => { const r = resultados.find(x => x.checklist_item_id === item.id); return <article className="nv-print-check" key={item.id} style={{ padding: "11px 0", borderTop: "1px solid " + theme.border }}><strong style={{ fontSize: 12 }}>{item.description}</strong><small style={{ display: "block", color: theme.muted, marginTop: 4 }}>Frequência: {item.frequency || "Não informada"}</small><div className="nv-detail-noprint" style={{ display: "flex", gap: 7, flexWrap: "wrap", marginTop: 8 }}>{[["performed","Conforme"],["not_performed","Não conforme"],["not_applicable","Não se aplica"]].map(([v,label]) => <button key={v} disabled={salvando || visita.status !== "in_progress"} onClick={() => void marcar(item,v)} style={{ ...btn, background: r?.result === v ? "#164a62" : "#10243a", opacity: visita.status !== "in_progress" ? .65 : 1 }}>{label}</button>)}</div><label className="nv-detail-noprint" style={{ display: "block", marginTop: 9, fontSize: 11, color: theme.muted }}>Motivo da não conformidade (obrigatório quando marcar “Não conforme”)<textarea value={motivos[item.id] ?? r?.justification ?? ""} onChange={e => setMotivos(m => ({ ...m, [item.id]: e.target.value }))} rows={2} placeholder="Descreva o problema encontrado neste item..." style={input}/></label><small style={{ display: "block", marginTop: 6, color: theme.cyan }}>Resultado: {labelResult(r?.result)}</small>{r?.justification && <p style={{ color: theme.muted, fontSize: 11 }}>Motivo da não conformidade: {r.justification}</p>}{r?.observations && <p style={{ color: theme.muted, fontSize: 11 }}>Observações: {r.observations}</p>}</article>; })}</div>)}
   </section>
   <section className="nv-evidence-section" style={panel}><h2 style={{ fontSize: 16, marginTop: 0 }}>Evidências e fotografias</h2><EvidenciasManutencao companyId={companyId} visitaId={visitaId}/></section>
   <section className="nv-detail-noprint" style={panel}><h2 style={{ fontSize: 15, marginTop: 0 }}>Ações da manutenção</h2>{(visita.status === "scheduled" || visita.status === "returned") && <button disabled={salvando} onClick={() => void alterarStatus("iniciar")} style={btn}><CalendarDays size={15}/> Iniciar manutenção</button>}{visita.status === "in_progress" && <button disabled={salvando} onClick={() => void alterarStatus("enviar")} style={btn}><Send size={15}/> Enviar para aprovação</button>}<button onClick={() => void carregar()} style={{ ...btn, marginLeft: 8 }}><RefreshCw size={14}/> Atualizar dados</button></section>
   <p style={{ fontSize: 10, color: theme.muted, textAlign: "center" }}>Documento gerado pelo NIVORA. Salve como PDF e anexe no WhatsApp aberto pelo botão Enviar ao cliente.</p>
  </>}
 </div></main>;
}
