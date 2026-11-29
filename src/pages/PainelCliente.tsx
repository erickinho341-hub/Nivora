

import { useCallback, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Building2,
  Bell,
  RefreshCw,
  UserRound,
  Wrench,
  Clock,
  CircleCheck,
  Send,
  AlertCircle,
  LogOut
} from "lucide-react";
import { database } from "../lib/database";

type Cliente = {
  id: string;
  company_id: string;
  name: string;
  address: string | null;
};

type Registro = {
  id: string;
  [key: string]: any;
};

function dataBR(valor: string | null) {
  if (!valor) return "Não informado";

  const data = new Date(valor);

  return Number.isNaN(data.getTime())
    ? valor
    : data.toLocaleString("pt-BR");
}

function statusTexto(status: string) {
  const mapa: Record<string, string> = {
    pending: "Aguardando atendimento",
    in_progress: "Em atendimento",
    submitted: "Enviado para análise",
    under_review: "Em análise",
    approved: "Aprovado",
    returned: "Devolvido para correção",
    cancelled: "Cancelado",
    scheduled: "Programado"
  };

  return mapa[status] || status || "Não informado";
}

function urgenciaTexto(valor: string) {
  const mapa: Record<string, string> = {
    P1: "Crítica",
    P2: "Alta",
    P3: "Média",
    P4: "Baixa"
  };

  return mapa[valor] || valor || "Não informada";
}

export default function PainelCliente({
  session,
  onSair
}: {
  session: Session;
  onSair: () => Promise<void>;
}) {
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [elevadores, setElevadores] = useState<Registro[]>([]);
  const [ordens, setOrdens] = useState<Registro[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<Registro[]>([]);
  const [notificacoes, setNotificacoes] = useState<Registro[]>([]);

  const [motivos, setMotivos] = useState<Record<string, string>>({});
  const [formularioAberto, setFormularioAberto] = useState<string | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const carregarDados = useCallback(async () => {
    const db = database;

    if (!db) {
      setErro("Banco de dados não configurado.");
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const { data: cadastro, error: erroCliente } = await db
        .from("clients")
        .select("id, company_id, name, address")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (erroCliente) throw erroCliente;

      if (!cadastro) {
        setCliente(null);
        setElevadores([]);
        setOrdens([]);
        setSolicitacoes([]);
        setNotificacoes([]);
        return;
      }

      setCliente(cadastro as Cliente);

      const [
        elevadoresResult,
        ordensResult,
        notificacoesResult
      ] = await Promise.all([
        db.from("elevators")
          .select("*")
          .eq("client_id", cadastro.id)
          .eq("company_id", cadastro.company_id)
          .order("created_at", { ascending: false }),

        db.from("maintenance_orders")
          .select("*")
          .eq("client_id", cadastro.id)
          .eq("company_id", cadastro.company_id)
          .in("type", ["corrective", "passenger_trapped"])
          .order("created_at", { ascending: false }),

        db.from("maintenance_cancellation_notifications")
          .select("*")
          .eq("recipient_user_id", session.user.id)
          .order("created_at", { ascending: false })
      ]);

      if (elevadoresResult.error) throw elevadoresResult.error;
      if (ordensResult.error) throw ordensResult.error;
      if (notificacoesResult.error) throw notificacoesResult.error;

      const ordensCarregadas = ordensResult.data || [];

      setElevadores(elevadoresResult.data || []);
      setOrdens(ordensCarregadas);
      setNotificacoes(notificacoesResult.data || []);

      const idsOrdens = ordensCarregadas.map(
        (item: Registro) => item.id
      );

      if (idsOrdens.length > 0) {
        const { data, error } = await db
          .from("maintenance_cancellation_requests")
          .select("*")
          .in("maintenance_order_id", idsOrdens)
          .order("created_at", { ascending: false });

        if (error) throw error;

        setSolicitacoes(data || []);
      } else {
        setSolicitacoes([]);
      }
    } catch (error) {
      console.error("NIVORA CLIENT:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os dados."
      );
    } finally {
      setCarregando(false);
    }
  }, [session.user.id]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  async function solicitarCancelamento(orderId: string) {
    const db = database;
    if (!db) return;

    const motivo = (motivos[orderId] || "").trim();

    if (!motivo) {
      setErro("Informe o motivo do cancelamento.");
      return;
    }

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const { error } = await db.rpc(
        "nivora_solicitar_cancelamento_cliente",
        {
          p_order_id: orderId,
          p_motivo: motivo
        }
      );

      if (error) throw error;

      setMotivos(lista => ({
        ...lista,
        [orderId]: ""
      }));

      setFormularioAberto(null);
      setMensagem(
        "Solicitação enviada. Aguarde a análise da empresa."
      );

      await carregarDados();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar a solicitação."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function marcarNotificacaoLida(id: string) {
    const db = database;
    if (!db) return;

    try {
      const { error } = await db
        .from("maintenance_cancellation_notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", id)
        .eq("recipient_user_id", session.user.id);

      if (error) throw error;

      setNotificacoes(lista =>
        lista.map(item =>
          item.id === id
            ? { ...item, read_at: new Date().toISOString() }
            : item
        )
      );
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a notificação."
      );
    }
  }

  async function sair() {
    await onSair();
  }

  function nomeElevador(id: string) {
    const item = elevadores.find(elevador => elevador.id === id);

    return item?.identification || "Elevador não identificado";
  }

  function solicitacaoDaOrdem(orderId: string) {
    return solicitacoes.find(
      item =>
        item.maintenance_order_id === orderId &&
        item.status === "pending"
    );
  }

  const notificacoesNaoLidas = notificacoes.filter(
    item => !item.read_at
  ).length;

  return (
    <main className="app">
      <section className="content" style={{ width: "100%" }}>
        <header className="topbar">
          <div>
            <span className="eyebrow">PORTAL DO CLIENTE</span>
            <h2>NIVORA CLIENT</h2>
          </div>

          <div className="user-profile">
            <UserRound size={26} />
            <div>
              <strong>{cliente?.name || "Cliente"}</strong>
              <small>{session.user.email}</small>
            </div>

            <button
              className="nav-button"
              onClick={() => void sair()}
            >
              <LogOut size={16} />
              Sair
            </button>
          </div>
        </header>

        <div className="welcome">
          <span>ÁREA DO CLIENTE</span>
          <h2>
            Olá, {cliente?.name?.split(/\s+/)[0] || "Cliente"}!
          </h2>
          <p>
            Acompanhe seus elevadores, chamados e solicitações.
          </p>
        </div>

        {erro && (
          <div className="card" style={{ color: "#dc2626" }}>
            <AlertCircle size={17} />
            {erro}
          </div>
        )}

        {mensagem && (
          <div className="card" style={{ color: "#15803d" }}>
            <CircleCheck size={17} />
            {mensagem}
          </div>
        )}

        {!carregando && !cliente && (
          <div className="card">
            <AlertCircle color="#d97706" size={28} />
            <h3>Cadastro não vinculado</h3>
            <p>
              Sua conta ainda não está vinculada a um cadastro
              de cliente. Entre em contato com a empresa
              responsável pela manutenção.
            </p>
          </div>
        )}

        {cliente && (
          <>
            <div className="card">
              <h3>
                <Building2 size={19} />
                Meu cadastro
              </h3>
              <p><strong>{cliente.name}</strong></p>
              <p>
                Endereço: {cliente.address || "Não informado"}
              </p>
            </div>

            <h3 className="section-title">
              <Bell size={19} />
              Notificações ({notificacoesNaoLidas} não lidas)
            </h3>

            <div className="card">
              {carregando ? (
                <p>Carregando notificações...</p>
              ) : notificacoes.length === 0 ? (
                <p>Você não possui notificações.</p>
              ) : (
                notificacoes.map(item => (
                  <div key={item.id} style={bloco}>
                    <strong>{item.title}</strong>
                    <p>{item.message}</p>
                    <small style={secundario}>
                      {dataBR(item.created_at)}
                    </small>

                    {!item.read_at && (
                      <button
                        className="nav-button"
                        onClick={() =>
                          void marcarNotificacaoLida(item.id)
                        }
                        style={{ marginTop: 8 }}
                      >
                        Marcar como lida
                      </button>
                    )}

                    {item.read_at && (
                      <small style={{ color: "#15803d" }}>
                        Notificação lida
                      </small>
                    )}
                  </div>
                ))
              )}
            </div>

            <h3 className="section-title">
              <Building2 size={19} />
              Meus elevadores ({elevadores.length})
            </h3>

            <div className="card">
              {carregando ? (
                <p>Carregando elevadores...</p>
              ) : elevadores.length === 0 ? (
                <p>Nenhum elevador vinculado ao seu cadastro.</p>
              ) : (
                <div style={lista}>
                  {elevadores.map(item => (
                    <div key={item.id} style={cartao}>
                      <strong>{item.identification}</strong>
                      <p>Tipo: {item.elevator_type || "Não informado"}</p>
                      <p>Fabricante: {item.manufacturer || "Não informado"}</p>
                      <p>Modelo: {item.model || "Não informado"}</p>
                      <p>Série: {item.serial_number || "Não informado"}</p>
                      <p>
                        Situação: {item.status || "Não informada"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <h3 className="section-title">
              <Wrench size={19} />
              Meus chamados ({ordens.length})
            </h3>

            <div className="card">
              {carregando ? (
                <p>Carregando chamados...</p>
              ) : ordens.length === 0 ? (
                <p>Você ainda não possui chamados registrados.</p>
              ) : (
                <div style={lista}>
                  {ordens.map(item => {
                    const pendente = solicitacaoDaOrdem(item.id);
                    const formulario = formularioAberto === item.id;
                    const cancelado = item.status === "cancelled";
                    const passageiroPreso = item.type === "passenger_trapped";

                    return (
                      <details key={item.id} style={cartao}>
                        <summary style={resumo}>
                          <div>
                            <strong>{item.title || "Chamado"}</strong>
                            <p style={secundario}>
                              {nomeElevador(item.elevator_id)}
                            </p>
                            <span style={etiqueta}>
                              {statusTexto(item.status)}
                            </span>
                          </div>
                          <span style={{ color: "#2563eb" }}>
                            Detalhes
                          </span>
                        </summary>

                        <div style={detalhes}>
                          <p>
                            <strong>Tipo:</strong>{" "}
                            {passageiroPreso
                              ? "Passageiro preso"
                              : "Corretivo"}
                          </p>

                          {passageiroPreso && (
                            <div style={avisoEmergencia}>
                              <strong>Atenção: ocorrência de emergência</strong>
                              <p>
                                Se houver passageiros retidos, a empresa
                                responsável e os serviços de emergência
                                devem ser acionados imediatamente. Este
                                portal serve apenas para acompanhamento
                                e registro, não substitui o atendimento
                                de emergência.
                              </p>
                            </div>
                          )}

                          <p>
                            <strong>Urgência:</strong>{" "}
                            {urgenciaTexto(item.urgency)}
                          </p>

                          <p>
                            <strong>Abertura:</strong>{" "}
                            {dataBR(item.created_at)}
                          </p>

                          {item.description && (
                            <p>
                              <strong>Descrição:</strong>{" "}
                              {item.description}
                            </p>
                          )}

                          {item.scheduled_at && (
                            <p>
                              <strong>Agendamento:</strong>{" "}
                              {dataBR(item.scheduled_at)}
                            </p>
                          )}

                          {cancelado && (
                            <div style={aviso}>
                              <strong>Chamado cancelado</strong>
                              <p>
                                {item.cancellation_reason ||
                                  "Motivo não informado."}
                              </p>
                              <small>
                                {item.cancelled_source === "client_request"
                                  ? "Cancelamento solicitado pelo cliente"
                                  : "Cancelamento realizado pela gestão"}
                              </small>
                            </div>
                          )}

                          {pendente && (
                            <div style={avisoPendente}>
                              <strong>
                                <Clock size={16} />
                                Solicitação aguardando análise
                              </strong>
                              <p>{pendente.reason}</p>
                              <small>
                                Solicitada em {dataBR(pendente.created_at)}
                              </small>
                            </div>
                          )}

                          {!cancelado &&
                            !pendente &&
                            ["pending", "in_progress", "submitted", "under_review"].includes(item.status) && (
                              <>
                                {!formulario ? (
                                  <button
                                    type="button"
                                    className="nav-button"
                                    style={{ marginTop: 12 }}
                                    onClick={() =>
                                      setFormularioAberto(item.id)
                                    }
                                  >
                                    Solicitar cancelamento
                                  </button>
                                ) : (
                                  <div style={formularioEstilo}>
                                    <strong>
                                      Motivo do cancelamento
                                    </strong>

                                    <textarea
                                      value={motivos[item.id] || ""}
                                      onChange={event =>
                                        setMotivos(lista => ({
                                          ...lista,
                                          [item.id]: event.target.value
                                        }))
                                      }
                                      placeholder="Explique por que deseja cancelar este chamado..."
                                      rows={4}
                                      style={campoTexto}
                                    />

                                    <button
                                      className="primary"
                                      disabled={salvando}
                                      onClick={() =>
                                        void solicitarCancelamento(item.id)
                                      }
                                    >
                                      <Send size={16} />
                                      {salvando
                                        ? "Enviando..."
                                        : "Enviar solicitação"}
                                    </button>

                                    <button
                                      className="nav-button"
                                      onClick={() =>
                                        setFormularioAberto(null)
                                      }
                                    >
                                      Voltar
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                        </div>
                      </details>
                    );
                  })}
                </div>
              )}
            </div>

            <h3 className="section-title">
              <Clock size={19} />
              Histórico de cancelamentos
            </h3>

            <div className="card">
              {solicitacoes.length === 0 ? (
                <p>Você ainda não possui solicitações de cancelamento.</p>
              ) : (
                <div style={lista}>
                  {solicitacoes.map(item => (
                    <div key={item.id} style={cartao}>
                      <strong>
                        {item.status === "pending"
                          ? "Aguardando análise"
                          : item.status === "approved"
                            ? "Cancelamento aprovado"
                            : "Cancelamento recusado"}
                      </strong>

                      <p>Motivo: {item.reason}</p>
                      <small style={secundario}>
                        Solicitado em {dataBR(item.created_at)}
                      </small>

                      {item.review_reason && (
                        <p>
                          <strong>Resposta da empresa:</strong>{" "}
                          {item.review_reason}
                        </p>
                      )}

                      {item.reviewed_at && (
                        <small style={secundario}>
                          Analisado em {dataBR(item.reviewed_at)}
                        </small>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <div className="card">
          <button
            type="button"
            className="nav-button"
            onClick={() => void carregarDados()}
            disabled={carregando}
          >
            <RefreshCw size={17} />
            {carregando ? "Atualizando..." : "Atualizar informações"}
          </button>
        </div>
      </section>
    </main>
  );
}

const bloco: CSSProperties = {
  padding: "14px 0",
  borderBottom: "1px solid var(--border, #e5e7eb)"
};

const secundario: CSSProperties = {
  color: "var(--muted, #64748b)",
  fontSize: 13
};

const lista: CSSProperties = {
  display: "grid",
  gap: 12
};

const cartao: CSSProperties = {
  display: "block",
  padding: 14,
  border: "1px solid var(--border, #e5e7eb)",
  borderRadius: 12,
  background: "var(--card, transparent)"
};

const resumo: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  cursor: "pointer",
  listStyle: "none"
};

const etiqueta: CSSProperties = {
  display: "inline-block",
  marginTop: 6,
  padding: "4px 9px",
  borderRadius: 20,
  background: "#e0edff",
  color: "#1d4ed8",
  fontSize: 12,
  fontWeight: 600
};

const detalhes: CSSProperties = {
  marginTop: 14,
  paddingTop: 12,
  borderTop: "1px solid var(--border, #e5e7eb)"
};

const aviso: CSSProperties = {
  padding: 12,
  marginTop: 12,
  borderRadius: 10,
  background: "#fee2e2",
  color: "#991b1b"
};

const avisoPendente: CSSProperties = {
  padding: 12,
  marginTop: 12,
  borderRadius: 10,
  background: "#fef3c7",
  color: "#92400e"
};

const avisoEmergencia: CSSProperties = {
  padding: 12,
  margin: "12px 0",
  borderRadius: 10,
  background: "#fff1f2",
  color: "#9f1239",
  border: "1px solid #fecdd3"
};

const formularioEstilo: CSSProperties = {
  display: "grid",
  gap: 10,
  marginTop: 14
};

const campoTexto: CSSProperties = {
  width: "100%",
  padding: 12,
  borderRadius: 8,
  border: "1px solid var(--border, #cbd5e1)",
  background: "var(--input, transparent)",
  color: "inherit",
  font: "inherit",
  resize: "vertical",
  boxSizing: "border-box"
};
