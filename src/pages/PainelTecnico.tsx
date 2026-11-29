
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Bell,
  CalendarDays,
  CircleCheck,
  Clock,
  RefreshCw,
  UserRound,
  Wrench,
  ClipboardList
} from "lucide-react";
import { database } from "../lib/database";
import EvidenciasManutencao from "../components/EvidenciasManutencao";

type TechnicianAvailability = "available" | "unavailable" | "busy";

type TechnicianProfile = {
  id: string;
  name: string;
  company_id: string;
  photo_path: string | null;
};

type TechnicianPresence = {
  id: string;
  company_id: string;
  technician_id: string;
  is_online: boolean;
  availability: TechnicianAvailability;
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
  plan_item_id: string;
  checklist_item_id: string;
  result: string;
  justification: string | null;
  observations: string | null;
};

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

function resultadoChecklist(resultado: string) {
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
  const [presenca, setPresenca] =
    useState<TechnicianPresence | null>(null);

  const [visitas, setVisitas] = useState<Registro[]>([]);
  const [ordens, setOrdens] = useState<Registro[]>([]);
  const [notificacoes, setNotificacoes] = useState<Registro[]>([]);

  const [elevadores, setElevadores] =
    useState<Record<string, string>>({});

  const [checklistItens, setChecklistItens] =
    useState<ChecklistItem[]>([]);

  const [resultadosChecklist, setResultadosChecklist] =
    useState<ChecklistResult[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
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
        notificacoesResult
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
          .order("created_at", { ascending: false })
      ]);

      if (presencaResult.error) {
        throw new Error(
          "Erro ao consultar presença: " +
          mensagemErro(presencaResult.error)
        );
      }

      if (visitasResult.error) {
        throw new Error(
          "Erro ao consultar agenda preventiva: " +
          mensagemErro(visitasResult.error)
        );
      }

      if (ordensResult.error) {
        throw new Error(
          "Erro ao consultar ordens corretivas: " +
          mensagemErro(ordensResult.error)
        );
      }

      if (notificacoesResult.error) {
        throw new Error(
          "Erro ao consultar notificações: " +
          mensagemErro(notificacoesResult.error)
        );
      }

      const visitasCarregadas = visitasResult.data || [];
      const ordensCarregadas = ordensResult.data || [];

      setPresenca(
        presencaResult.data as TechnicianPresence | null
      );
      setVisitas(visitasCarregadas);
      setOrdens(ordensCarregadas);
      setNotificacoes(notificacoesResult.data || []);

      const ids = [
        ...new Set([
          ...visitasCarregadas.map(
            (item: Registro) => item.elevator_id
          ),
          ...ordensCarregadas.map(
            (item: Registro) => item.elevator_id
          )
        ].filter(Boolean))
      ];

      if (ids.length > 0) {
        const { data, error } = await db
          .from("elevators")
          .select("id, identification")
          .eq("company_id", tecnico.company_id)
          .in("id", ids);

        if (error) {
          throw new Error(
            "Erro ao consultar elevadores: " +
            mensagemErro(error)
          );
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
          console.warn(
            "NIVORA TECH - não foi possível carregar resultados do checklist:",
            error
          );
          setResultadosChecklist([]);
        } else {
          setResultadosChecklist(
            (data || []) as ChecklistResult[]
          );
        }
      } else {
        setResultadosChecklist([]);
      }

      const { data: itensChecklist, error: erroChecklist } =
        await db
          .from("maintenance_checklist_items")
          .select("id, category, description, frequency, display_order")
          .eq("active", true)
          .order("display_order", { ascending: true });

      if (erroChecklist) {
        console.warn(
          "NIVORA TECH - não foi possível carregar itens do checklist:",
          erroChecklist
        );
        setChecklistItens([]);
      } else {
        setChecklistItens(
          (itensChecklist || []) as ChecklistItem[]
        );
      }
    } catch (error) {
      console.error(
        "NIVORA TECH - erro ao carregar painel:",
        error
      );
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

        setPresenca(data as TechnicianPresence);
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

        setPresenca(data as TechnicianPresence);
      }

      setMensagem("Presença atualizada.");
      setErro("");
    } catch (error) {
      setErro(
        "Falha ao atualizar presença: " +
        mensagemErro(error)
      );
    }
  }

  async function alterarDisponibilidade(
    valor: TechnicianAvailability
  ) {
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

      setPresenca(data as TechnicianPresence);
      setMensagem("Disponibilidade atualizada com sucesso.");
    } catch (error) {
      setErro(
        "Falha ao atualizar disponibilidade: " +
        mensagemErro(error)
      );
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

      setMensagem(
        "Notificação visualizada. A gestão será avisada."
      );

      await carregarDados();
    } catch (error) {
      setErro(
        "Não foi possível abrir a notificação: " +
        mensagemErro(error)
      );
    } finally {
      setSalvando(false);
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
        setErro(
          "Não foi possível atualizar a presença antes de sair: " +
          mensagemErro(error)
        );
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

  function renderizarChecklist(visitaId: string) {
    const resultados = resultadosChecklist.filter(
      item => item.plan_item_id === visitaId
    );

    if (checklistItens.length === 0) {
      return (
        <p style={estiloSecundario}>
          Checklist não disponível no momento.
        </p>
      );
    }

    return (
      <div style={{ marginTop: 12 }}>
        <h4 style={tituloDetalhe}>
          <ClipboardList size={17} />
          Checklist da manutenção
        </h4>

        {checklistItens.map(item => {
          const resultado = resultados.find(
            registro =>
              registro.checklist_item_id === item.id
          );

          return (
            <div key={item.id} style={linhaChecklist}>
              <div>
                <strong>{item.description}</strong>

                <small style={estiloSecundario}>
                  {item.category}
                  {item.frequency
                    ? ` · ${item.frequency}`
                    : ""}
                </small>
              </div>

              <span style={{
                ...etiquetaChecklist,
                color: resultado ? "#166534" : "#64748b",
                background: resultado ? "#dcfce7" : "#f1f5f9"
              }}>
                {resultado
                  ? resultadoChecklist(resultado.result)
                  : "Pendente"}
              </span>

              {resultado?.justification && (
                <p style={estiloSecundario}>
                  Justificativa: {resultado.justification}
                </p>
              )}

              {resultado?.observations && (
                <p style={estiloSecundario}>
                  Observações: {resultado.observations}
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <main className="app">
      <section className="content" style={{ width: "100%" }}>
        <header className="topbar">
          <div>
            <span className="eyebrow">
              ÁREA DO PROFISSIONAL
            </span>
            <h2>NIVORA TECH</h2>
          </div>

          <div className="user-profile">
            <UserRound size={28} />

            <div>
              <strong>{tecnico.name}</strong>
              <small>{session.user.email}</small>
            </div>

            <button
              className="nav-button"
              onClick={() => void sair()}
            >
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

        <div style={cabecalhoSecao}>
          <h3 className="section-title">
            <Bell size={19} />
            Minhas notificações ({notificacoes.length})
          </h3>
        </div>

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

                <small style={estiloSecundario}>
                  {formatarData(item.created_at)}
                </small>

                <p>
                  <button
                    className="primary"
                    disabled={salvando}
                    onClick={() =>
                      void abrirNotificacao(item.id)
                    }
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
            <p>
              Você ainda não possui manutenções preventivas programadas.
            </p>
          ) : (
            <div style={listaCartoes}>
              {visitas.map(item => (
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
                    </div>

                    <span style={indicadorExpandir}>
                      Ver detalhes
                    </span>
                  </summary>

                  <div style={conteudoCartao}>
                    <div style={gradeInformacoes}>
                      <div>
                        <small style={estiloSecundario}>
                          Frequência
                        </small>
                        <strong>
                          {item.frequency || "Não informada"}
                        </strong>
                      </div>

                      <div>
                        <small style={estiloSecundario}>
                          Data programada
                        </small>
                        <strong>
                          {formatarData(item.scheduled_date)}
                        </strong>
                      </div>
                    </div>

                    {item.instructions && (
                      <div style={blocoOrientacoes}>
                        <strong>Orientações da gestão</strong>
                        <p>{item.instructions}</p>
                      </div>
                    )}

                    {renderizarChecklist(item.id)}

                    <EvidenciasManutencao
                      companyId={tecnico.company_id}
                      visitaId={item.id}
                    />
                  </div>
                </details>
              ))}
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
            <p>
              Você não possui ordens corretivas atribuídas.
            </p>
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
                        {elevadores[item.elevator_id] ||
                          "Não identificado"}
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
                      <div style={blocoOrientacoes}>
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

                    <p style={estiloSecundario}>
                      Ordem corretiva atribuída pela gestão.
                    </p>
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
              {presenca?.is_online
                ? "Conectado"
                : "Desconectado"}
            </strong>
          </p>

          <p>
            Disponibilidade:{" "}
            <strong>{disponibilidadeTexto}</strong>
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
            onClick={() =>
              void alterarDisponibilidade("available")
            }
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
            onClick={() =>
              void alterarDisponibilidade("unavailable")
            }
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

const cabecalhoSecao: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between"
};

const listaCartoes: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 12,
  maxHeight: 620,
  overflowY: "auto",
  padding: 2
};

const cartaoManutencao: React.CSSProperties = {
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  background: "#ffffff",
  overflow: "hidden"
};

const resumoCartao: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: 14,
  cursor: "pointer",
  listStyle: "none"
};

const nomeElevador: React.CSSProperties = {
  display: "block",
  fontSize: 15,
  overflowWrap: "anywhere"
};

const textoCartao: React.CSSProperties = {
  margin: "6px 0",
  color: "#64748b",
  fontSize: 13
};

const etiquetaStatus: React.CSSProperties = {
  display: "inline-block",
  padding: "5px 9px",
  borderRadius: 20,
  fontSize: 11,
  fontWeight: 700
};

const etiquetaUrgencia: React.CSSProperties = {
  display: "inline-block",
  padding: "5px 9px",
  borderRadius: 20,
  background: "#fff7ed",
  color: "#c2410c",
  fontSize: 11,
  fontWeight: 700
};

const indicadorExpandir: React.CSSProperties = {
  flexShrink: 0,
  color: "#2563eb",
  fontSize: 12,
  fontWeight: 600
};

const conteudoCartao: React.CSSProperties = {
  borderTop: "1px solid #e2e8f0",
  padding: 14
};

const gradeInformacoes: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
  gap: 12
};

const blocoOrientacoes: React.CSSProperties = {
  marginTop: 14,
  padding: 12,
  borderRadius: 9,
  background: "#f8fafc",
  overflowWrap: "anywhere"
};

const tituloDetalhe: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginBottom: 10
};

const linhaChecklist: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) auto",
  gap: 8,
  padding: "10px 0",
  borderBottom: "1px solid #e2e8f0",
  fontSize: 13
};

const etiquetaChecklist: React.CSSProperties = {
  alignSelf: "start",
  padding: "4px 7px",
  borderRadius: 7,
  fontSize: 10,
  fontWeight: 700,
  whiteSpace: "nowrap"
};

const estiloSecundario: React.CSSProperties = {
  display: "block",
  marginTop: 5,
  color: "#64748b",
  fontSize: 12,
  overflowWrap: "anywhere"
};

const blocoNotificacao: React.CSSProperties = {
  borderTop: "1px solid #e2e8f0",
  padding: "12px 0"
};
