
import { useCallback, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Bell,
  CalendarDays,
  CircleCheck,
  Clock,
  RefreshCw,
  UserRound,
  Wrench,
  ClipboardList,
  Play,
  Send
} from "lucide-react";
import { database } from "../lib/database";
import EvidenciasManutencao from "./EvidenciasManutencao";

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
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String((error as { message: unknown }).message);
  }

  if (error instanceof Error) return error.message;

  return String(error || "Erro desconhecido.");
}

function formatarData(valor: string | null) {
  if (!valor) return "Data não definida";

  const data = new Date(
    valor.length === 10 ? `${valor}T12:00:00` : valor
  );

  return Number.isNaN(data.getTime())
    ? valor
    : data.toLocaleString("pt-BR");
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
    scheduled: "#64748b",
    in_progress: "#2563eb",
    submitted: "#7c3aed",
    under_review: "#d97706",
    approved: "#15803d",
    returned: "#dc2626",
    cancelled: "#64748b"
  };

  return mapa[status] || "#64748b";
}

function textoResultado(resultado: string) {
  const mapa: Record<string, string> = {
    performed: "Realizado",
    not_performed: "Não realizado",
    not_applicable: "Não se aplica"
  };

  return mapa[resultado] || resultado;
}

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

  const primeiroNome =
    tecnico.name.trim().split(/\s+/)[0] || "Técnico";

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
        throw new Error("Erro ao consultar presença: " +
          mensagemErro(presencaResult.error));
      }

      if (visitasResult.error) {
        throw new Error("Erro ao consultar agenda: " +
          mensagemErro(visitasResult.error));
      }

      if (ordensResult.error) {
        throw new Error("Erro ao consultar ordens: " +
          mensagemErro(ordensResult.error));
      }

      if (notificacoesResult.error) {
        throw new Error("Erro ao consultar notificações: " +
          mensagemErro(notificacoesResult.error));
      }

      if (checklistResult.error) {
        throw new Error("Erro ao consultar checklist: " +
          mensagemErro(checklistResult.error));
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
          throw new Error("Erro ao consultar elevadores: " +
            mensagemErro(error));
        }

        const mapa: Record<string, string> = {};

        (data || []).forEach((item: any) => {
          mapa[item.id] = item.identification || "Elevador";
        });

        setElevadores(mapa);
      } else {
        setElevadores({});
      }

      const idsVisitas = visitasCarregadas.map(
        (item: Registro) => item.id
      );

      if (idsVisitas.length > 0) {
        const { data, error } = await db
          .from("maintenance_checklist_results")
          .select("*")
          .eq("company_id", tecnico.company_id)
          .in("plan_item_id", idsVisitas);

        if (error) {
          throw new Error("Erro ao consultar marcações: " +
            mensagemErro(error));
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
          .update({
            is_online: true,
            last_seen_at: agora
          })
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
      setErro("Falha ao atualizar disponibilidade: " +
        mensagemErro(error));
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
      setErro("Não foi possível abrir a notificação: " +
        mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  async function alterarStatusVisita(
    visitaId: string,
    acao: "iniciar" | "enviar"
  ) {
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
      setErro("Não foi possível atualizar a manutenção: " +
        mensagemErro(error));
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
        const { data: usuarioData, error: usuarioError } =
          await db.auth.getUser();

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

        setResultados(lista => [
          ...lista,
          data as ChecklistResult
        ]);
      }

      setMensagem("Marcação salva.");
    } catch (error) {
      setErro("Não foi possível salvar a marcação: " +
        mensagemErro(error));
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
        setErro("Não foi possível atualizar a presença: " +
          mensagemErro(error));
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

  function renderizarChecklist(visita: Registro) {
    const categorias = [
      ...new Set(checklistItens.map(item => item.category))
    ];

    return (
      <section style={{ marginTop: 18 }}>
        <h4 style={tituloDetalhe}>
          <ClipboardList size={18} />
          Checklist da manutenção
        </h4>

        {checklistItens.length === 0 ? (
          <p style={textoSecundario}>
            Nenhuma atividade cadastrada.
          </p>
        ) : (
          <div style={areaChecklist}>
            {categorias.map(categoria => (
              <div key={categoria} style={categoriaBloco}>
                <h5 style={categoriaTitulo}>{categoria}</h5>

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
                        <strong style={atividadeNome}>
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
                          ] as [Resultado, string][]).map(([valor, rotulo]) => (
                            <button
                              key={valor}
                              type="button"
                              disabled={bloqueado}
                              onClick={() =>
                                void salvarMarcacao(visita, item, valor)
                              }
                              style={{
                                ...botaoMarcacao,
                                background:
                                  registro?.result === valor
                                    ? valor === "performed"
                                      ? "#dcfce7"
                                      : valor === "not_performed"
                                        ? "#fee2e2"
                                        : "#e0e7ff"
                                    : "#ffffff",
                                borderColor:
                                  registro?.result === valor
                                    ? valor === "performed"
                                      ? "#16a34a"
                                      : valor === "not_performed"
                                        ? "#dc2626"
                                        : "#6366f1"
                                    : "#cbd5e1",
                                color:
                                  registro?.result === valor
                                    ? "#1e293b"
                                    : "#475569",
                                opacity: bloqueado ? 0.65 : 1
                              }}
                            >
                              {rotulo}
                            </button>
                          ))}
                        </div>

                        {salvandoItem === chave && (
                          <small style={textoSecundario}>
                            Salvando marcação...
                          </small>
                        )}

                        {registro && (
                          <small style={marcacaoSalva}>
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
    <main className="app">
      <section className="content" style={{ width: "100%" }}>
        <header className="topbar">
          <div>
            <span className="eyebrow">ÁREA DO PROFISSIONAL</span>
            <h2>NIVORA TECH</h2>
          </div>

          <div className="user-profile">
            <UserRound size={28} />
            <div>
              <strong>{tecnico.name}</strong>
              <small>{session.user.email}</small>
            </div>
            <button className="nav-button" onClick={() => void sair()}>
              Sair
            </button>
          </div>
        </header>

        <div className="welcome">
          <span>PAINEL DO TÉCNICO</span>
          <h2>Olá, {primeiroNome}! 👋</h2>
          <p>Tenha um ótimo dia de trabalho!</p>
        </div>

        {erro && (
          <div className="card" style={{ color: "#dc2626" }}>
            {erro}
          </div>
        )}

        {mensagem && (
          <div className="card" style={{ color: "#16a34a" }}>
            {mensagem}
          </div>
        )}

        <h3 className="section-title">
          <Bell size={19} />
          Minhas notificações ({notificacoes.length})
        </h3>

        <div className="card">
          {carregando ? (
            <p>Carregando notificações...</p>
          ) : notificacoes.length === 0 ? (
            <p>Você não tem notificações novas.</p>
          ) : (
            notificacoes.map(item => (
              <div key={item.id} style={blocoNotificacao}>
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <small style={textoSecundario}>
                  {formatarData(item.created_at)}
                </small>
                <p>
                  <button
                    className="primary"
                    disabled={salvando}
                    onClick={() => void abrirNotificacao(item.id)}
                  >
                    Abrir notificação
                  </button>
                </p>
              </div>
            ))
          )}
        </div>

        <h3 className="section-title">
          <CalendarDays size={19} />
          Minha agenda preventiva ({visitas.length})
        </h3>

        <div className="card">
          {carregando ? (
            <p>Carregando agenda...</p>
          ) : visitas.length === 0 ? (
            <p>Você ainda não possui manutenções programadas.</p>
          ) : (
            <div style={listaCartoes}>
              {visitas.map(item => {
                const totalMarcacoes = resultados.filter(
                  resultado => resultado.plan_item_id === item.id
                ).length;

                return (
                  <details key={item.id} style={cartaoManutencao}>
                    <summary style={resumoCartao}>
                      <div style={{ minWidth: 0 }}>
                        <strong style={nomeElevador}>
                          {elevadores[item.elevator_id] || "Elevador"}
                        </strong>

                        <p style={textoCartao}>
                          {formatarData(item.scheduled_date)}
                          {item.scheduled_time
                            ? ` · ${item.scheduled_time}`
                            : ""}
                        </p>

                        <span style={{
                          ...etiquetaStatus,
                          color: corStatus(item.status),
                          background: `${corStatus(item.status)}15`
                        }}>
                          {statusVisita(item.status)}
                        </span>

                        <small style={textoSecundario}>
                          {totalMarcacoes} de {checklistItens.length} atividades marcadas
                        </small>
                      </div>

                      <span style={indicadorExpandir}>
                        Ver detalhes
                      </span>
                    </summary>

                    <div style={conteudoCartao}>
                      <p>
                        <strong>Frequência:</strong>{" "}
                        {item.frequency || "Não informada"}
                      </p>

                      <p>
                        <strong>Data:</strong>{" "}
                        {formatarData(item.scheduled_date)}
                      </p>

                      {item.instructions && (
                        <div style={orientacoes}>
                          <strong>Orientações da gestão</strong>
                          <p>{item.instructions}</p>
                        </div>
                      )}

                      {item.status === "scheduled" ||
                      item.status === "returned" ? (
                        <button
                          className="primary"
                          disabled={salvando}
                          onClick={() =>
                            void alterarStatusVisita(item.id, "iniciar")
                          }
                        >
                          <Play size={16} />
                          Iniciar manutenção
                        </button>
                      ) : null}

                      {renderizarChecklist(item)}

                      <EvidenciasManutencao
                        companyId={tecnico.company_id}
                        visitaId={item.id}
                      />

                      {item.status === "in_progress" && (
                        <button
                          className="primary"
                          disabled={salvando}
                          onClick={() =>
                            void alterarStatusVisita(item.id, "enviar")
                          }
                          style={{ marginTop: 18, width: "100%" }}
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

        <h3 className="section-title">
          <Wrench size={19} />
          Minhas ordens corretivas ({ordens.length})
        </h3>

        <div className="card">
          {carregando ? (
            <p>Carregando ordens...</p>
          ) : ordens.length === 0 ? (
            <p>Você não possui ordens corretivas atribuídas.</p>
          ) : (
            <div style={listaCartoes}>
              {ordens.map(item => (
                <details key={item.id} style={cartaoManutencao}>
                  <summary style={resumoCartao}>
                    <div style={{ minWidth: 0 }}>
                      <strong style={nomeElevador}>
                        {item.title || "Ordem corretiva"}
                      </strong>
                      <p style={textoCartao}>
                        Elevador:{" "}
                        {elevadores[item.elevator_id] || "Não identificado"}
                      </p>
                      <span style={etiquetaUrgencia}>
                        Urgência: {item.urgency || "Não informada"}
                      </span>
                    </div>
                    <span style={indicadorExpandir}>
                      Ver detalhes
                    </span>
                  </summary>

                  <div style={conteudoCartao}>
                    <p>
                      <strong>Status:</strong>{" "}
                      {item.status || "Sem status"}
                    </p>
                    {item.description && (
                      <div style={orientacoes}>
                        <strong>Descrição da ocorrência</strong>
                        <p>{item.description}</p>
                      </div>
                    )}
                    {item.scheduled_at && (
                      <p>
                        <strong>Agendamento:</strong>{" "}
                        {formatarData(item.scheduled_at)}
                      </p>
                    )}
                  </div>
                </details>
              ))}
            </div>
          )}
        </div>

        <h3 className="section-title">
          Minha presença e disponibilidade
        </h3>

        <div className="card">
          <p style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <CircleCheck
              size={18}
              color={presenca?.is_online ? "#16a34a" : "#808080"}
            />
            <strong>
              {presenca?.is_online ? "Conectado" : "Desconectado"}
            </strong>
          </p>

          <p>
            Disponibilidade: <strong>
              {presenca?.availability === "available"
                ? "Disponível"
                : presenca?.availability === "busy"
                  ? "Em atendimento"
                  : presenca?.availability === "unavailable"
                    ? "Indisponível"
                    : "Sem registro"}
            </strong>
          </p>

          <button
            className="primary"
            onClick={() => void atualizarPresenca()}
          >
            <RefreshCw size={16} />
            Atualizar presença
          </button>

          <button
            className={
              presenca?.availability === "available"
                ? "primary"
                : "nav-button"
            }
            disabled={salvando || !presenca}
            onClick={() => void alterarDisponibilidade("available")}
          >
            Disponível
          </button>

          <button
            className={
              presenca?.availability === "unavailable"
                ? "primary"
                : "nav-button"
            }
            disabled={salvando || !presenca}
            onClick={() => void alterarDisponibilidade("unavailable")}
          >
            Indisponível
          </button>

          <p>
            <Clock size={16} />
            Última atividade:{" "}
            {presenca?.last_seen_at
              ? formatarData(presenca.last_seen_at)
              : "Sem registro"}
          </p>
        </div>

        <div className="card">
          <h3>Minha conta</h3>
          <p><strong>{tecnico.name}</strong></p>
          <p>{session.user.email}</p>
          <p>Perfil: Técnico</p>
        </div>

        <footer>NIVORA © 2026 — Área do profissional</footer>
      </section>
    </main>
  );
}

const listaCartoes: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 12,
  maxHeight: 900,
  overflowY: "auto",
  overscrollBehavior: "contain",
  padding: 2
};

const areaChecklist: CSSProperties = {
  maxHeight: 680,
  overflowY: "auto",
  overscrollBehavior: "contain",
  padding: "0 5px 8px 0",
  scrollbarWidth: "thin"
};

const cartaoManutencao: CSSProperties = {
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  background: "#ffffff",
  overflow: "hidden"
};

const resumoCartao: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: 14,
  cursor: "pointer",
  listStyle: "none"
};

const nomeElevador: CSSProperties = {
  display: "block",
  fontSize: 15,
  overflowWrap: "anywhere"
};

const textoCartao: CSSProperties = {
  margin: "6px 0",
  color: "#64748b",
  fontSize: 13
};

const etiquetaStatus: CSSProperties = {
  display: "inline-block",
  padding: "5px 9px",
  borderRadius: 20,
  fontSize: 11,
  fontWeight: 700
};

const etiquetaUrgencia: CSSProperties = {
  display: "inline-block",
  padding: "5px 9px",
  borderRadius: 20,
  background: "#fff7ed",
  color: "#c2410c",
  fontSize: 11,
  fontWeight: 700
};

const indicadorExpandir: CSSProperties = {
  flexShrink: 0,
  color: "#2563eb",
  fontSize: 12,
  fontWeight: 600
};

const conteudoCartao: CSSProperties = {
  borderTop: "1px solid #e2e8f0",
  padding: 14
};

const tituloDetalhe: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginBottom: 12
};

const categoriaBloco: CSSProperties = {
  marginTop: 14,
  padding: 12,
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  background: "#f8fafc"
};

const categoriaTitulo: CSSProperties = {
  margin: "0 0 10px",
  color: "#1e3a8a",
  fontSize: 14
};

const atividadeBloco: CSSProperties = {
  padding: "12px 0",
  borderTop: "1px solid #e2e8f0"
};

const atividadeNome: CSSProperties = {
  display: "block",
  fontSize: 13,
  lineHeight: 1.5
};

const opcoesMarcacao: CSSProperties = {
  display: "flex",
  flexWrap: "nowrap",
  gap: 5,
  marginTop: 9,
  width: "100%"
};

const botaoMarcacao: CSSProperties = {
  flex: "1 1 0",
  minWidth: 0,
  minHeight: 34,
  padding: "6px 3px",
  border: "1px solid #cbd5e1",
  borderRadius: 7,
  fontSize: 9,
  lineHeight: 1.2,
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "normal"
};

const marcacaoSalva: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 5,
  marginTop: 8,
  color: "#15803d",
  fontSize: 11
};

const textoSecundario: CSSProperties = {
  display: "block",
  marginTop: 5,
  color: "#64748b",
  fontSize: 12,
  overflowWrap: "anywhere"
};

const orientacoes: CSSProperties = {
  marginTop: 14,
  padding: 12,
  borderRadius: 9,
  background: "#f8fafc",
  overflowWrap: "anywhere"
};

const blocoNotificacao: CSSProperties = {
  borderTop: "1px solid #e2e8f0",
  padding: "12px 0"
};

const avisoEnviado: CSSProperties = {
  marginTop: 15,
  padding: 12,
  borderRadius: 8,
  background: "#f3e8ff",
  color: "#6b21a8",
  fontWeight: 600
};

const avisoAprovado: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginTop: 15,
  padding: 12,
  borderRadius: 8,
  background: "#dcfce7",
  color: "#166534",
  fontWeight: 600
};
