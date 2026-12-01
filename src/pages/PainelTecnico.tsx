
import { useCallback, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Bell, BookOpen, CalendarDays, CircleCheck, Clock, RefreshCw, UserRound,
  Wrench, ClipboardList, Play, Send, LogOut, Activity,
  CheckCircle2, AlertCircle, ChevronRight, Wifi
} from "lucide-react";
import { database } from "../lib/database";
import EvidenciasManutencao from "./EvidenciasManutencao";
import BibliotecaTecnica from "./BibliotecaTecnica";
import PerfilUsuario from "./PerfilUsuario";

type Availability = "available" | "unavailable" | "busy";

type TechnicianProfile = {
  id: string;
  name: string;
  company_id: string;
  photo_path: string | null;
};

type Presence = {
  id: string;
  company_id: string;
  technician_id: string;
  is_online: boolean;
  availability: Availability;
  last_seen_at: string | null;
  availability_updated_at: string | null;
  active_order_id: string | null;
  location_permission: boolean;
};

type Registro = {
  id: string;
  [key: string]: any;
};

type ChecklistItem = {
  id: string;
  category: string;
  description: string;
  frequency: string | null;
  display_order: number;
};

type ChecklistResult = {
  id: string;
  company_id: string;
  plan_item_id: string;
  checklist_item_id: string;
  result: string;
  justification: string | null;
  observations: string | null;
  completed_by: string;
};

type Resultado = "performed" | "not_performed" | "not_applicable";

function mensagemErro(error: unknown): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  if (error instanceof Error) return error.message;
  return String(error || "Erro desconhecido.");
}

function formatarData(valor: string | null) {
  if (!valor) return "Data não definida";
  const data = new Date(valor.length === 10 ? `${valor}T12:00:00` : valor);
  return Number.isNaN(data.getTime()) ? valor : data.toLocaleString("pt-BR");
}

function statusVisita(status: string) {
  const mapa: Record<string, string> = {
    scheduled: "Pendente",
    in_progress: "Em andamento",
    submitted: "Enviada pelo técnico",
    under_review: "Aguardando aprovação",
    approved: "Aprovada",
    returned: "Devolvida para correção",
    cancelled: "Cancelada"
  };
  return mapa[status] || status || "Sem status";
}

function corStatus(status: string) {
  const mapa: Record<string, string> = {
    scheduled: "#94a3b8",
    in_progress: "#38bdf8",
    submitted: "#a78bfa",
    under_review: "#fbbf24",
    approved: "#4ade80",
    returned: "#fb7185",
    cancelled: "#94a3b8"
  };
  return mapa[status] || "#94a3b8";
}

function textoResultado(resultado: string) {
  const mapa: Record<string, string> = {
    performed: "Realizado",
    not_performed: "Não realizado",
    not_applicable: "Não se aplica"
  };
  return mapa[resultado] || resultado;
}

const tema = {
  fundo: "#071426",
  painel: "#0d2038",
  painelClaro: "#112945",
  borda: "rgba(148, 180, 215, 0.16)",
  texto: "#f1f7ff",
  secundario: "#9bb0c8",
  azul: "#1688f8",
  ciano: "#35d5e8"
};

const card: CSSProperties = {
  background: tema.painel,
  border: `1px solid ${tema.borda}`,
  borderRadius: 18,
  padding: 18,
  color: tema.texto,
  boxShadow: "0 12px 30px rgba(0,0,0,0.12)"
};

const botaoPrimario: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  border: 0,
  borderRadius: 11,
  padding: "11px 15px",
  background: "linear-gradient(135deg, #0879ee, #16a6e8)",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
  fontSize: 13
};

const botaoSecundario: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 7,
  border: `1px solid ${tema.borda}`,
  borderRadius: 10,
  padding: "10px 13px",
  background: tema.painelClaro,
  color: tema.texto,
  fontWeight: 600,
  cursor: "pointer",
  fontSize: 12
};

const tituloSecao: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 9,
  color: tema.texto,
  fontSize: 17,
  fontWeight: 750,
  margin: "28px 0 13px"
};

const textoSecundario: CSSProperties = {
  color: tema.secundario,
  fontSize: 12,
  lineHeight: 1.6
};

const gradeResumo: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
  gap: 12,
  margin: "20px 0"
};

const listaCartoes: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 12,
  maxHeight: 900,
  overflowY: "auto",
  overscrollBehavior: "contain",
  padding: 2
};

const cartaoManutencao: CSSProperties = {
  border: `1px solid ${tema.borda}`,
  borderRadius: 14,
  background: tema.painelClaro,
  overflow: "hidden"
};

const resumoCartao: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: 15,
  cursor: "pointer",
  listStyle: "none"
};

const conteudoCartao: CSSProperties = {
  borderTop: `1px solid ${tema.borda}`,
  padding: 15,
  color: tema.texto
};

const areaChecklist: CSSProperties = {
  maxHeight: 680,
  overflowY: "auto",
  overscrollBehavior: "contain",
  padding: "0 5px 8px 0",
  scrollbarWidth: "thin"
};

const categoriaBloco: CSSProperties = {
  marginTop: 14,
  padding: 12,
  border: `1px solid ${tema.borda}`,
  borderRadius: 11,
  background: "#0a1b30"
};

const atividadeBloco: CSSProperties = {
  padding: "12px 0",
  borderTop: `1px solid ${tema.borda}`
};

const opcoesMarcacao: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 6,
  marginTop: 10,
  width: "100%"
};

const avisoEnviado: CSSProperties = {
  marginTop: 15,
  padding: 12,
  borderRadius: 10,
  background: "rgba(167,139,250,0.13)",
  color: "#c4b5fd",
  fontWeight: 600
};

const avisoAprovado: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginTop: 15,
  padding: 12,
  borderRadius: 10,
  background: "rgba(74,222,128,0.12)",
  color: "#86efac",
  fontWeight: 600
};

export default function PainelTecnico({
  session,
  tecnico,
  onSair
}: {
  session: Session;
  tecnico: TechnicianProfile;
  onSair: () => Promise<void>;
}) {
  const [presenca, setPresenca] = useState<Presence | null>(null);
  const [visitas, setVisitas] = useState<Registro[]>([]);
  const [ordens, setOrdens] = useState<Registro[]>([]);
  const [notificacoes, setNotificacoes] = useState<Registro[]>([]);
  const [elevadores, setElevadores] = useState<Record<string, string>>({});
  const [checklistItens, setChecklistItens] = useState<ChecklistItem[]>([]);
  const [resultados, setResultados] = useState<ChecklistResult[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [salvandoItem, setSalvandoItem] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [mostrarPerfil, setMostrarPerfil] = useState(false);

  const primeiroNome = tecnico.name.trim().split(/\s+/)[0] || "Técnico";

  const carregarDados = useCallback(async () => {
    const db = database;

    if (!db) {
      setErro("Supabase não configurado.");
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const [
        presencaResult,
        visitasResult,
        ordensResult,
        notificacoesResult,
        checklistResult
      ] = await Promise.all([
        db.from("technician_presence")
          .select("*")
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .maybeSingle(),

        db.from("maintenance_plan_items")
          .select("*")
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .order("scheduled_date", { ascending: true }),

        db.from("maintenance_orders")
          .select("*")
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .eq("type", "corrective")
          .order("created_at", { ascending: false }),

        db.from("maintenance_notifications")
          .select("*")
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .is("read_at", null)
          .order("created_at", { ascending: false }),

        db.from("maintenance_checklist_items")
          .select("id, category, description, frequency, display_order")
          .eq("active", true)
          .order("display_order", { ascending: true })
      ]);

      if (presencaResult.error) {
        throw new Error("Erro ao consultar presença: " + mensagemErro(presencaResult.error));
      }
      if (visitasResult.error) {
        throw new Error("Erro ao consultar agenda: " + mensagemErro(visitasResult.error));
      }
      if (ordensResult.error) {
        throw new Error("Erro ao consultar ordens: " + mensagemErro(ordensResult.error));
      }
      if (notificacoesResult.error) {
        throw new Error("Erro ao consultar notificações: " + mensagemErro(notificacoesResult.error));
      }
      if (checklistResult.error) {
        throw new Error("Erro ao consultar checklist: " + mensagemErro(checklistResult.error));
      }

      const visitasCarregadas = visitasResult.data || [];
      const ordensCarregadas = ordensResult.data || [];

      setPresenca(presencaResult.data as Presence | null);
      setVisitas(visitasCarregadas);
      setOrdens(ordensCarregadas);
      setNotificacoes(notificacoesResult.data || []);
      setChecklistItens((checklistResult.data || []) as ChecklistItem[]);

      const idsElevadores = [
        ...new Set([
          ...visitasCarregadas.map((item: Registro) => item.elevator_id),
          ...ordensCarregadas.map((item: Registro) => item.elevator_id)
        ].filter(Boolean))
      ];

      if (idsElevadores.length > 0) {
        const { data, error } = await db
          .from("elevators")
          .select("id, identification")
          .eq("company_id", tecnico.company_id)
          .in("id", idsElevadores);

        if (error) {
          throw new Error("Erro ao consultar elevadores: " + mensagemErro(error));
        }

        const mapa: Record<string, string> = {};
        (data || []).forEach((item: any) => {
          mapa[item.id] = item.identification || "Elevador";
        });
        setElevadores(mapa);
      } else {
        setElevadores({});
      }

      const idsVisitas = visitasCarregadas.map((item: Registro) => item.id);

      if (idsVisitas.length > 0) {
        const { data, error } = await db
          .from("maintenance_checklist_results")
          .select("*")
          .eq("company_id", tecnico.company_id)
          .in("plan_item_id", idsVisitas);

        if (error) {
          throw new Error("Erro ao consultar marcações: " + mensagemErro(error));
        }
        setResultados((data || []) as ChecklistResult[]);
      } else {
        setResultados([]);
      }
    } catch (error) {
      console.error("NIVORA TECH:", error);
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }, [tecnico.id, tecnico.company_id]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  async function atualizarPresenca() {
    const db = database;
    if (!db) return;

    const agora = new Date().toISOString();

    try {
      if (presenca) {
        const { data, error } = await db
          .from("technician_presence")
          .update({ is_online: true, last_seen_at: agora })
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .select("*")
          .single();

        if (error) throw error;
        setPresenca(data as Presence);
      } else {
        const { data, error } = await db
          .from("technician_presence")
          .insert({
            company_id: tecnico.company_id,
            technician_id: tecnico.id,
            is_online: true,
            availability: "available",
            last_seen_at: agora,
            availability_updated_at: agora,
            active_order_id: null,
            location_permission: false
          })
          .select("*")
          .single();

        if (error) throw error;
        setPresenca(data as Presence);
      }

      setMensagem("Presença atualizada.");
      setErro("");
    } catch (error) {
      setErro("Falha ao atualizar presença: " + mensagemErro(error));
    }
  }

  async function alterarDisponibilidade(valor: Availability) {
    const db = database;
    if (!db || !presenca || valor === "busy") return;

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const agora = new Date().toISOString();

      const { data, error } = await db
        .from("technician_presence")
        .update({
          availability: valor,
          availability_updated_at: agora,
          is_online: true,
          last_seen_at: agora
        })
        .eq("technician_id", tecnico.id)
        .eq("company_id", tecnico.company_id)
        .select("*")
        .single();

      if (error) throw error;

      setPresenca(data as Presence);
      setMensagem("Disponibilidade atualizada.");
    } catch (error) {
      setErro("Falha ao atualizar disponibilidade: " + mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  async function abrirNotificacao(id: string) {
    const db = database;
    if (!db) return;

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const { error } = await db.rpc(
        "nivora_marcar_notificacao_visualizada",
        { p_notification_id: id }
      );

      if (error) throw error;

      setMensagem("Notificação visualizada. A gestão será avisada.");
      await carregarDados();
    } catch (error) {
      setErro("Não foi possível abrir a notificação: " + mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  async function alterarStatusVisita(visitaId: string, acao: "iniciar" | "enviar") {
    const db = database;
    if (!db) return;

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const { error } = await db.rpc(
        "nivora_atualizar_status_visita",
        {
          p_plan_item_id: visitaId,
          p_acao: acao,
          p_comentarios: null
        }
      );

      if (error) throw error;

      setMensagem(
        acao === "iniciar"
          ? "Manutenção iniciada."
          : "Manutenção enviada para aprovação da gestão."
      );

      await carregarDados();
    } catch (error) {
      setErro("Não foi possível atualizar a manutenção: " + mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  async function salvarMarcacao(
    visita: Registro,
    item: ChecklistItem,
    resultado: Resultado
  ) {
    const db = database;
    if (!db) return;

    if (visita.status !== "in_progress") {
      setErro("Inicie a manutenção antes de preencher o checklist.");
      return;
    }

    setSalvandoItem(`${visita.id}-${item.id}`);
    setErro("");
    setMensagem("");

    try {
      const existente = resultados.find(
        registro =>
          registro.plan_item_id === visita.id &&
          registro.checklist_item_id === item.id
      );

      if (existente) {
        const { error } = await db.rpc(
          "nivora_corrigir_resultado_checklist",
          {
            p_resultado_id: existente.id,
            p_result: resultado,
            p_justification: null,
            p_observations: null
          }
        );

        if (error) throw error;

        setResultados(lista =>
          lista.map(registro =>
            registro.id === existente.id
              ? { ...registro, result: resultado }
              : registro
          )
        );
      } else {
        const { data: usuarioData, error: usuarioError } = await db.auth.getUser();
        if (usuarioError) throw usuarioError;

        const user = usuarioData.user;
        if (!user) throw new Error("Usuário não autenticado.");

        const { data, error } = await db
          .from("maintenance_checklist_results")
          .insert({
            company_id: tecnico.company_id,
            plan_item_id: visita.id,
            checklist_item_id: item.id,
            result: resultado,
            justification: null,
            observations: null,
            completed_by: user.id,
            completed_at: new Date().toISOString()
          })
          .select("*")
          .single();

        if (error) throw error;

        setResultados(lista => [...lista, data as ChecklistResult]);
      }

      setMensagem("Marcação salva.");
    } catch (error) {
      setErro("Não foi possível salvar a marcação: " + mensagemErro(error));
    } finally {
      setSalvandoItem(null);
    }
  }

  async function sair() {
    const db = database;

    if (db && presenca) {
      const { error } = await db
        .from("technician_presence")
        .update({
          is_online: false,
          last_seen_at: new Date().toISOString()
        })
        .eq("technician_id", tecnico.id)
        .eq("company_id", tecnico.company_id);

      if (error) {
        setErro("Não foi possível atualizar a presença: " + mensagemErro(error));
      }
    }

    await onSair();
  }

  useEffect(() => {
    if (!presenca) return;

    const intervalo = window.setInterval(() => {
      void atualizarPresenca();
    }, 60000);

    return () => window.clearInterval(intervalo);
  }, [presenca?.id, tecnico.id]);

  const disponibilidadeTexto =
    presenca?.availability === "available"
      ? "Disponível"
      : presenca?.availability === "busy"
        ? "Em atendimento"
        : presenca?.availability === "unavailable"
          ? "Indisponível"
          : "Sem registro";

  const visitasPendentes = visitas.filter(
    item => item.status === "scheduled" || item.status === "returned"
  ).length;

  const visitasEmAndamento = visitas.filter(
    item => item.status === "in_progress"
  ).length;

  function renderizarChecklist(visita: Registro) {
    const categorias = [...new Set(checklistItens.map(item => item.category))];

    return (
      <section style={{ marginTop: 20 }}>
        <h4 style={{ display: "flex", alignItems: "center", gap: 8, color: tema.texto }}>
          <ClipboardList size={18} color={tema.ciano} />
          Checklist da manutenção
        </h4>

        {checklistItens.length === 0 ? (
          <p style={textoSecundario}>Nenhuma atividade cadastrada.</p>
        ) : (
          <div style={areaChecklist}>
            {categorias.map(categoria => (
              <div key={categoria} style={categoriaBloco}>
                <h5 style={{ margin: "0 0 10px", color: tema.ciano, fontSize: 14 }}>
                  {categoria}
                </h5>

                {checklistItens
                  .filter(item => item.category === categoria)
                  .map(item => {
                    const registro = resultados.find(
                      resultado =>
                        resultado.plan_item_id === visita.id &&
                        resultado.checklist_item_id === item.id
                    );

                    const chave = `${visita.id}-${item.id}`;
                    const bloqueado =
                      visita.status !== "in_progress" ||
                      salvandoItem === chave;

                    return (
                      <div key={item.id} style={atividadeBloco}>
                        <strong style={{ display: "block", fontSize: 13, lineHeight: 1.5 }}>
                          {item.description}
                        </strong>

                        {item.frequency && (
                          <small style={textoSecundario}>
                            Frequência: {item.frequency}
                          </small>
                        )}

                        <div style={opcoesMarcacao}>
                          {([
                            ["performed", "Realizado"],
                            ["not_performed", "Não realizado"],
                            ["not_applicable", "Não se aplica"]
                          ] as [Resultado, string][]).map(([valor, rotulo]) => {
                            const selecionado = registro?.result === valor;
                            return (
                              <button
                                key={valor}
                                type="button"
                                disabled={bloqueado}
                                onClick={() => void salvarMarcacao(visita, item, valor)}
                                style={{
                                  flex: "1 1 105px",
                                  minWidth: 0,
                                  minHeight: 38,
                                  padding: "7px 9px",
                                  borderRadius: 8,
                                  border: `1px solid ${selecionado ? tema.ciano : tema.borda}`,
                                  background: selecionado ? "rgba(53,213,232,0.14)" : "#10243b",
                                  color: selecionado ? tema.ciano : tema.secundario,
                                  fontSize: 11,
                                  fontWeight: 650,
                                  cursor: bloqueado ? "not-allowed" : "pointer",
                                  opacity: bloqueado ? 0.65 : 1
                                }}
                              >
                                {rotulo}
                              </button>
                            );
                          })}
                        </div>

                        {salvandoItem === chave && (
                          <small style={textoSecundario}>Salvando marcação...</small>
                        )}

                        {registro && (
                          <small style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                            marginTop: 8,
                            color: "#4ade80",
                            fontSize: 11
                          }}>
                            <CircleCheck size={13} />
                            {textoResultado(registro.result)}
                          </small>
                        )}
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: `radial-gradient(circle at 85% 0%, #123b65 0, ${tema.fundo} 38%)`,
      color: tema.texto,
      padding: "18px 14px 35px"
    }}>
      <div style={{ width: "100%", maxWidth: 1100, margin: "0 auto" }}>
        <header style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 15,
          padding: "12px 4px 22px",
          borderBottom: `1px solid ${tema.borda}`
        }}>
          <div>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              color: tema.ciano,
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: 2
            }}>
              <Activity size={17} />
              NIVORA
            </div>
            <h1 style={{ margin: "5px 0 0", fontSize: 24, letterSpacing: 0.5 }}>
              TECH
            </h1>
            <span style={textoSecundario}>ÁREA DO PROFISSIONAL</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div style={{
              width: 42,
              height: 42,
              display: "grid",
              placeItems: "center",
              borderRadius: 13,
              background: "linear-gradient(135deg, #0879ee, #25c5df)"
            }}>
              <UserRound size={22} color="#fff" />
            </div>
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: "block", fontSize: 13 }}>{tecnico.name}</strong>
              <small style={{ ...textoSecundario, overflowWrap: "anywhere" }}>
                {session.user.email}
              </small>
            </div>
            <button type="button" onClick={() => setMostrarPerfil(true)} style={botaoSecundario} aria-label="Editar perfil"><UserRound size={15}/> Perfil</button>
            <button
              type="button"
              onClick={() => void sair()}
              style={botaoSecundario}
              aria-label="Sair da conta"
            >
              <LogOut size={15} />
              Sair
            </button>
          </div>
        </header>

        {mostrarPerfil && <PerfilUsuario session={session} role="technician" companyId={tecnico.company_id} onClose={() => setMostrarPerfil(false)} />}

        <section style={{
          marginTop: 22,
          padding: "25px 21px",
          borderRadius: 20,
          border: "1px solid rgba(53,213,232,0.22)",
          background: "linear-gradient(115deg, rgba(15,65,111,0.95), rgba(10,35,61,0.96))",
          position: "relative",
          overflow: "hidden"
        }}>
          <div style={{
            position: "absolute",
            right: -30,
            top: -55,
            width: 190,
            height: 190,
            borderRadius: "50%",
            border: "1px solid rgba(53,213,232,0.15)",
            boxShadow: "0 0 0 25px rgba(53,213,232,0.035), 0 0 0 50px rgba(53,213,232,0.025)"
          }} />
          <span style={{
            color: tema.ciano,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 1.5
          }}>
            PAINEL DO TÉCNICO
          </span>
          <h2 style={{ fontSize: 25, margin: "9px 0 5px" }}>
            Olá, {primeiroNome}!
          </h2>
          <p style={{ color: "#c0d5e9", margin: 0, fontSize: 14 }}>
            Tenha um ótimo dia de trabalho.
          </p>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            marginTop: 18,
            padding: "8px 11px",
            borderRadius: 30,
            background: "rgba(5,18,34,0.35)",
            color: presenca?.is_online ? "#86efac" : "#cbd5e1",
            fontSize: 12,
            fontWeight: 700
          }}>
            <span style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: presenca?.is_online ? "#4ade80" : "#94a3b8"
            }} />
            {presenca?.is_online ? "Conectado" : "Não conectado"}
          </div>
        </section>

        {erro && (
          <div style={{
            ...card,
            marginTop: 15,
            borderColor: "rgba(251,113,133,0.4)",
            color: "#fda4af",
            display: "flex",
            gap: 9,
            alignItems: "center"
          }}>
            <AlertCircle size={18} />
            {erro}
          </div>
        )}

        {mensagem && (
          <div style={{
            ...card,
            marginTop: 15,
            borderColor: "rgba(74,222,128,0.35)",
            color: "#86efac",
            display: "flex",
            gap: 9,
            alignItems: "center"
          }}>
            <CheckCircle2 size={18} />
            {mensagem}
          </div>
        )}

        <section style={gradeResumo}>
          <div style={card}>
            <CalendarDays color={tema.ciano} size={21} />
            <div style={{ fontSize: 27, fontWeight: 800, marginTop: 13 }}>
              {carregando ? "—" : visitas.length}
            </div>
            <div style={textoSecundario}>Manutenções na agenda</div>
          </div>

          <div style={card}>
            <Clock color="#fbbf24" size={21} />
            <div style={{ fontSize: 27, fontWeight: 800, marginTop: 13 }}>
              {carregando ? "—" : visitasPendentes}
            </div>
            <div style={textoSecundario}>Pendentes</div>
          </div>

          <div style={card}>
            <Activity color="#38bdf8" size={21} />
            <div style={{ fontSize: 27, fontWeight: 800, marginTop: 13 }}>
              {carregando ? "—" : visitasEmAndamento}
            </div>
            <div style={textoSecundario}>Em andamento</div>
          </div>

          <div style={card}>
            <Wrench color="#a78bfa" size={21} />
            <div style={{ fontSize: 27, fontWeight: 800, marginTop: 13 }}>
              {carregando ? "—" : ordens.length}
            </div>
            <div style={textoSecundario}>Ordens corretivas</div>
          </div>
        </section>

        <section>
          <h3 style={tituloSecao}>
            <Bell color={tema.ciano} size={19} />
            Minhas notificações
            <span style={{
              marginLeft: "auto",
              color: tema.ciano,
              fontSize: 12,
              background: "rgba(53,213,232,0.1)",
              borderRadius: 20,
              padding: "5px 9px"
            }}>
              {notificacoes.length} novas
            </span>
          </h3>

          <div style={card}>
            {carregando ? (
              <p style={textoSecundario}>Carregando notificações...</p>
            ) : notificacoes.length === 0 ? (
              <div style={{ textAlign: "center", padding: "15px 5px" }}>
                <Bell size={25} color={tema.secundario} />
                <p style={{ color: tema.texto, marginBottom: 4 }}>
                  Tudo em dia!
                </p>
                <p style={textoSecundario}>Você não tem notificações novas.</p>
              </div>
            ) : (
              notificacoes.map(item => (
                <div key={item.id} style={{
                  borderBottom: `1px solid ${tema.borda}`,
                  padding: "12px 0"
                }}>
                  <strong>{item.title}</strong>
                  <p style={{ color: "#c4d4e5", fontSize: 13 }}>{item.message}</p>
                  <small style={textoSecundario}>{formatarData(item.created_at)}</small>
                  <p>
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={() => void abrirNotificacao(item.id)}
                      style={botaoPrimario}
                    >
                      Abrir notificação <ChevronRight size={15} />
                    </button>
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <section>
          <h3 style={tituloSecao}>
            <CalendarDays color={tema.ciano} size={19} />
            Minha agenda preventiva
            <span style={{ marginLeft: "auto", color: tema.secundario, fontSize: 12 }}>
              {visitas.length} registros
            </span>
          </h3>

          <div style={card}>
            {carregando ? (
              <p style={textoSecundario}>Carregando agenda...</p>
            ) : visitas.length === 0 ? (
              <p style={textoSecundario}>Você ainda não possui manutenções programadas.</p>
            ) : (
              <div style={listaCartoes}>
                {visitas.map(item => {
                  const totalMarcacoes = resultados.filter(
                    resultado => resultado.plan_item_id === item.id
                  ).length;

                  return (
                    <details key={item.id} style={cartaoManutencao}>
                      <summary style={resumoCartao} onClick={event => { event.preventDefault(); window.open(window.location.origin + window.location.pathname + "?manutencao=" + encodeURIComponent(item.id), "_blank", "noopener,noreferrer"); }}>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: "block", fontSize: 15 }}>
                            {elevadores[item.elevator_id] || "Elevador"}
                          </strong>
                          <p style={{ ...textoSecundario, margin: "6px 0" }}>
                            {formatarData(item.scheduled_date)}
                            {item.scheduled_time ? ` · ${item.scheduled_time}` : ""}
                          </p>
                          <span style={{
                            display: "inline-block",
                            color: corStatus(item.status),
                            background: `${corStatus(item.status)}18`,
                            padding: "5px 9px",
                            borderRadius: 20,
                            fontSize: 11,
                            fontWeight: 750
                          }}>
                            {statusVisita(item.status)}
                          </span>
                          <small style={{ ...textoSecundario, display: "block", marginTop: 7 }}>
                            {totalMarcacoes} de {checklistItens.length} atividades marcadas
                          </small>
                        </div>
                        <span style={{ color: tema.ciano, fontSize: 12, flexShrink: 0 }}>
                          Abrir documento completo <ChevronRight size={14} />
                        </span>
                      </summary>

                      <div style={conteudoCartao}>
                        <p>
                          <strong>Frequência:</strong>{" "}
                          {item.frequency || "Não informada"}
                        </p>
                        <p>
                          <strong>Data:</strong> {formatarData(item.scheduled_date)}
                        </p>

                        {item.instructions && (
                          <div style={{
                            marginTop: 14,
                            padding: 12,
                            borderRadius: 10,
                            background: "#091b30",
                            color: "#c4d4e5"
                          }}>
                            <strong style={{ color: tema.ciano }}>Orientações da gestão</strong>
                            <p>{item.instructions}</p>
                          </div>
                        )}

                        {item.status === "scheduled" || item.status === "returned" ? (
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => void alterarStatusVisita(item.id, "iniciar")}
                            style={{ ...botaoPrimario, marginTop: 12 }}
                          >
                            <Play size={16} />
                            Iniciar manutenção
                          </button>
                        ) : null}

                        {renderizarChecklist(item)}

                        <div style={{ marginTop: 18 }}>
                          <EvidenciasManutencao
                            companyId={tecnico.company_id}
                            visitaId={item.id}
                          />
                        </div>

                        {item.status === "in_progress" && (
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => void alterarStatusVisita(item.id, "enviar")}
                            style={{ ...botaoPrimario, marginTop: 18, width: "100%" }}
                          >
                            <Send size={16} />
                            Enviar para aprovação
                          </button>
                        )}

                        {item.status === "submitted" && (
                          <p style={avisoEnviado}>
                            Manutenção enviada. Aguardando análise da gestão.
                          </p>
                        )}

                        {item.status === "approved" && (
                          <p style={avisoAprovado}>
                            <CircleCheck size={16} />
                            Manutenção aprovada pela gestão.
                          </p>
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section>
          <h3 style={tituloSecao}>
            <Wrench color={tema.ciano} size={19} />
            Minhas ordens corretivas
            <span style={{ marginLeft: "auto", color: tema.secundario, fontSize: 12 }}>
              {ordens.length} ordens
            </span>
          </h3>

          <div style={card}>
            {carregando ? (
              <p style={textoSecundario}>Carregando ordens...</p>
            ) : ordens.length === 0 ? (
              <p style={textoSecundario}>Você não possui ordens corretivas atribuídas.</p>
            ) : (
              <div style={listaCartoes}>
                {ordens.map(item => (
                  <details key={item.id} style={cartaoManutencao}>
                    <summary style={resumoCartao}>
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: "block", fontSize: 14 }}>
                          {item.title || "Ordem corretiva"}
                        </strong>
                        <p style={{ ...textoSecundario, margin: "6px 0" }}>
                          Elevador: {elevadores[item.elevator_id] || "Não identificado"}
                        </p>
                        <span style={{
                          display: "inline-block",
                          padding: "5px 9px",
                          borderRadius: 20,
                          background: "rgba(251,146,60,0.12)",
                          color: "#fdba74",
                          fontSize: 11,
                          fontWeight: 700
                        }}>
                          Urgência: {item.urgency || "Não informada"}
                        </span>
                      </div>
                      <span style={{ color: tema.ciano, fontSize: 12, flexShrink: 0 }}>
                        Ver detalhes <ChevronRight size={14} />
                      </span>
                    </summary>

                    <div style={conteudoCartao}>
                      <p><strong>Status:</strong> {item.status || "Sem status"}</p>
                      {item.description && (
                        <div style={{
                          marginTop: 12,
                          padding: 12,
                          borderRadius: 10,
                          background: "#091b30"
                        }}>
                          <strong style={{ color: tema.ciano }}>Descrição da ocorrência</strong>
                          <p>{item.description}</p>
                        </div>
                      )}
                      {item.scheduled_at && (
                        <p>
                          <strong>Agendamento:</strong> {formatarData(item.scheduled_at)}
                        </p>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            )}
          </div>
        </section>

        <section>
          <h3 style={tituloSecao}>
            <Wifi color={tema.ciano} size={19} />
            Minha presença e disponibilidade
          </h3>

          <div style={card}>
            <div style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12
            }}>
              <div>
                <span style={textoSecundario}>Status de conexão</span>
                <strong style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginTop: 6,
                  color: presenca?.is_online ? "#4ade80" : tema.secundario
                }}>
                  <span style={{
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    background: presenca?.is_online ? "#4ade80" : "#64748b"
                  }} />
                  {presenca?.is_online ? "Conectado" : "Desconectado"}
                </strong>
              </div>
              <div>
                <span style={textoSecundario}>Disponibilidade</span>
                <strong style={{ display: "block", marginTop: 6 }}>
                  {disponibilidadeTexto}
                </strong>
              </div>
            </div>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 18
            }}>
              <button
                type="button"
                onClick={() => void atualizarPresenca()}
                style={botaoPrimario}
              >
                <RefreshCw size={15} />
                Atualizar presença
              </button>

              <button
                type="button"
                disabled={salvando || !presenca}
                onClick={() => void alterarDisponibilidade("available")}
                style={{
                  ...botaoSecundario,
                  borderColor: presenca?.availability === "available" ? "#4ade80" : tema.borda,
                  color: presenca?.availability === "available" ? "#4ade80" : tema.texto
                }}
              >
                Disponível
              </button>

              <button
                type="button"
                disabled={salvando || !presenca}
                onClick={() => void alterarDisponibilidade("unavailable")}
                style={{
                  ...botaoSecundario,
                  borderColor: presenca?.availability === "unavailable" ? "#fb7185" : tema.borda,
                  color: presenca?.availability === "unavailable" ? "#fb7185" : tema.texto
                }}
              >
                Indisponível
              </button>
            </div>

            <p style={{
              ...textoSecundario,
              display: "flex",
              alignItems: "center",
              gap: 7,
              marginTop: 18
            }}>
              <Clock size={14} />
              Última atividade:{" "}
              {presenca?.last_seen_at
                ? formatarData(presenca.last_seen_at)
                : "Sem registro"}
            </p>
          </div>
        </section>

        <section>
          <h3 style={tituloSecao}>
            <UserRound color={tema.ciano} size={19} />
            Minha conta
          </h3>
          <div style={card}>
            <strong style={{ fontSize: 16 }}>{tecnico.name}</strong>
            <p style={textoSecundario}>{session.user.email}</p>
            <span style={{
              display: "inline-block",
              marginTop: 5,
              padding: "6px 10px",
              borderRadius: 20,
              background: "rgba(53,213,232,0.1)",
              color: tema.ciano,
              fontSize: 11,
              fontWeight: 750
            }}>
              PERFIL: TÉCNICO
            </span>
          </div>
        </section>

        <section style={{ marginTop: 26 }}>
          <h3 style={tituloSecao}>
            <BookOpen color={tema.ciano} size={19} />
            Biblioteca Técnica
          </h3>
          <BibliotecaTecnica />
        </section>

        <footer style={{
          textAlign: "center",
          padding: "28px 10px 5px",
          color: "#7189a4",
          fontSize: 11
        }}>
          NIVORA © 2026 — A memória técnica de cada elevador.
        </footer>
      </div>
    </main>
  );
}
