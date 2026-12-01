
import { useCallback, useEffect, useMemo, useState } from "react";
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
  AlertCircle,
  LogOut,
  CalendarDays,
  ClipboardList,
  History,
  ChevronRight,
  MapPin,
  BrainCircuit
} from "lucide-react";

import { database } from "../lib/database";
import PerfilUsuario from "./PerfilUsuario";
import NIVORAAssistente from "./NIVORAAssistente";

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
    scheduled: "Programado",
    completed: "Concluído"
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

function dataCurta(valor: string | null) {
  if (!valor) return "Data não informada";

  const data = new Date(valor);

  return Number.isNaN(data.getTime())
    ? valor
    : data.toLocaleDateString("pt-BR");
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

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mostrarPerfil, setMostrarPerfil] = useState(false);
  const [mostrarNivoraAI, setMostrarNivoraAI] = useState(false);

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
        return;
      }

      setCliente(cadastro as Cliente);

      const [elevadoresResult, ordensResult] = await Promise.all([
        db
          .from("elevators")
          .select("*")
          .eq("client_id", cadastro.id)
          .eq("company_id", cadastro.company_id)
          .order("created_at", { ascending: false }),

        db
          .from("maintenance_orders")
          .select("*")
          .eq("client_id", cadastro.id)
          .eq("company_id", cadastro.company_id)
          .order("created_at", { ascending: false })
      ]);

      if (elevadoresResult.error) throw elevadoresResult.error;
      if (ordensResult.error) throw ordensResult.error;

      setElevadores(elevadoresResult.data || []);
      setOrdens(ordensResult.data || []);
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

  const chamados = useMemo(
    () =>
      ordens.filter(item =>
        ["corrective", "passenger_trapped"].includes(item.type)
      ),
    [ordens]
  );

  const preventivas = useMemo(
    () => ordens.filter(item => item.type === "preventive"),
    [ordens]
  );

  const proximasManutencoes = useMemo(() => {
    const agora = new Date();

    return preventivas
      .filter(item => {
        if (!item.scheduled_at) return false;

        return (
          new Date(item.scheduled_at).getTime() >= agora.getTime() &&
          !item.departure_at &&
          item.status !== "cancelled"
        );
      })
      .sort(
        (a, b) =>
          new Date(a.scheduled_at).getTime() -
          new Date(b.scheduled_at).getTime()
      );
  }, [preventivas]);

  const historicoManutencoes = useMemo(
    () =>
      preventivas.filter(
        item =>
          Boolean(item.departure_at) ||
          item.status === "completed"
      ),
    [preventivas]
  );

  const chamadosAbertos = chamados.filter(item =>
    ["pending", "in_progress", "submitted", "under_review"].includes(
      item.status
    )
  ).length;

  function nomeElevador(id: string) {
    const item = elevadores.find(elevador => elevador.id === id);

    return item?.identification || "Elevador não identificado";
  }

  async function sair() {
    await onSair();
  }

  function irPara(id: string) {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  return (
    <main className="app">
      {mostrarPerfil && <PerfilUsuario session={session} role="client" onClose={() => setMostrarPerfil(false)} />}
      <section
        className="content"
        style={{ width: "100%", paddingBottom: 40 }}
      >
        <header className="topbar">
          <div>
            <span className="eyebrow">PORTAL DO CLIENTE</span>
            <h2>NIVORA CLIENT</h2>
          </div>

          <div className="user-profile">
            <UserRound size={25} />

            <div>
              <strong>{cliente?.name || "Cliente"}</strong>
              <small>{session.user.email}</small>
              <button type="button" onClick={() => setMostrarPerfil(true)} style={{marginTop:6,padding:"6px 9px",border:"1px solid #29445f",borderRadius:7,background:"#10243a",color:"#b9d9ee",fontSize:11}}>Editar perfil</button>
            </div>

            <button
              className="nav-button"
              type="button"
              onClick={() => void sair()}
            >
              <LogOut size={16} />
              Sair
            </button>
          </div>
        </header>

        <section style={boasVindas}>
          <span style={textoAzul}>ÁREA DO CLIENTE</span>

          <h1 style={tituloPrincipal}>
            Olá, {cliente?.name?.split(/\s+/)[0] || "Cliente"}!
          </h1>

          <p style={textoSecundario}>
            Acompanhe seus elevadores e serviços de manutenção.
          </p>

          <button
            type="button"
            className="nav-button"
            onClick={() => void carregarDados()}
            disabled={carregando}
          >
            <RefreshCw size={16} />
            {carregando ? "Atualizando..." : "Atualizar informações"}
          </button>
        </section>\n\n        <section style={{ ...boasVindas, padding: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}><div><strong style={{ color: "#eaf5ff" }}>Precisa de ajuda?</strong><p style={textoSecundario}>Converse com o NIVORA AI sobre seus serviços e chamados.</p></div><button type="button" className="nav-button" onClick={() => setMostrarNivoraAI(true)}><BrainCircuit size={16} /> Falar com NIVORA AI</button></section>

        {erro && (
          <div className="card" style={{ color: "#dc2626" }}>
            <AlertCircle size={18} />
            {erro}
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
            <section style={resumoGrid}>
              <div style={resumoCard}>
                <div style={iconeResumo}>
                  <Building2 size={22} />
                </div>

                <strong style={numeroResumo}>
                  {elevadores.length}
                </strong>

                <span style={textoCard}>
                  Meus elevadores
                </span>
              </div>

              <div style={resumoCard}>
                <div style={iconeResumo}>
                  <ClipboardList size={22} />
                </div>

                <strong style={numeroResumo}>
                  {chamadosAbertos}
                </strong>

                <span style={textoCard}>
                  Chamados abertos
                </span>
              </div>

              <div style={resumoCard}>
                <div style={iconeResumo}>
                  <CalendarDays size={22} />
                </div>

                <strong style={numeroResumo}>
                  {proximasManutencoes.length}
                </strong>

                <span style={textoCard}>
                  Próximas manutenções
                </span>
              </div>

              <div style={resumoCard}>
                <div style={iconeResumo}>
                  <History size={22} />
                </div>

                <strong style={numeroResumo}>
                  {historicoManutencoes.length}
                </strong>

                <span style={textoCard}>
                  Manutenções realizadas
                </span>
              </div>
            </section>

            <section style={acessosRapidos}>
              <h3 style={tituloSecao}>Acesso rápido</h3>

              <div style={atalhosGrid}>
                <button
                  type="button"
                  style={atalho}
                  onClick={() => irPara("meus-elevadores")}
                >
                  <Building2 size={21} />
                  <span>Meus elevadores</span>
                  <ChevronRight size={17} />
                </button>

                <button
                  type="button"
                  style={atalho}
                  onClick={() => irPara("meus-chamados")}
                >
                  <Wrench size={21} />
                  <span>Meus chamados</span>
                  <ChevronRight size={17} />
                </button>

                <button
                  type="button"
                  style={atalho}
                  onClick={() => irPara("proximas-manutencoes")}
                >
                  <CalendarDays size={21} />
                  <span>Próximas manutenções</span>
                  <ChevronRight size={17} />
                </button>

                <button
                  type="button"
                  style={atalho}
                  onClick={() => irPara("historico-manutencoes")}
                >
                  <History size={21} />
                  <span>Histórico de serviços</span>
                  <ChevronRight size={17} />
                </button>
              </div>
            </section>

            <section id="meus-elevadores" style={secao}>
              <h3 style={tituloSecao}>
                <Building2 size={20} />
                Meus elevadores
                <span style={contador}>{elevadores.length}</span>
              </h3>

              {carregando ? (
                <div className="card">
                  <p>Carregando elevadores...</p>
                </div>
              ) : elevadores.length === 0 ? (
                <div className="card">
                  <p>Nenhum elevador vinculado ao seu cadastro.</p>
                </div>
              ) : (
                <div style={listaCards}>
                  {elevadores.map(item => (
                    <div key={item.id} style={cardConteudo}>
                      <div style={linhaCard}>
                        <div style={iconeElevador}>
                          <Building2 size={23} />
                        </div>

                        <div style={{ flex: 1 }}>
                          <strong>{item.identification}</strong>

                          <p style={textoSecundario}>
                            {item.manufacturer || "Fabricante não informado"}
                          </p>
                        </div>

                        <span style={statusEquipamento}>
                          {item.status || "Não informado"}
                        </span>
                      </div>

                      <div style={detalhesGrid}>
                        <div>
                          <small>Tipo</small>
                          <strong>
                            {item.elevator_type || "Não informado"}
                          </strong>
                        </div>

                        <div>
                          <small>Modelo</small>
                          <strong>
                            {item.model || "Não informado"}
                          </strong>
                        </div>

                        <div>
                          <small>Número de série</small>
                          <strong>
                            {item.serial_number || "Não informado"}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section id="meus-chamados" style={secao}>
              <h3 style={tituloSecao}>
                <Wrench size={20} />
                Meus chamados
                <span style={contador}>{chamados.length}</span>
              </h3>

              {carregando ? (
                <div className="card">
                  <p>Carregando chamados...</p>
                </div>
              ) : chamados.length === 0 ? (
                <div className="card">
                  <p>
                    Você ainda não possui chamados registrados.
                  </p>
                </div>
              ) : (
                <div style={listaCards}>
                  {chamados.map(item => {
                    const passageiroPreso =
                      item.type === "passenger_trapped";

                    return (
                      <details key={item.id} style={cardConteudo}>
                        <summary style={resumoDetalhe}>
                          <div style={{ flex: 1 }}>
                            <strong>
                              {item.title || "Chamado"}
                            </strong>

                            <p style={textoSecundario}>
                              {nomeElevador(item.elevator_id)}
                            </p>

                            <span style={etiqueta}>
                              {statusTexto(item.status)}
                            </span>
                          </div>

                          <ChevronRight size={19} />
                        </summary>

                        <div style={detalhesChamado}>
                          <p>
                            <strong>Tipo:</strong>{" "}
                            {passageiroPreso
                              ? "Passageiro preso"
                              : "Corretivo"}
                          </p>

                          <p>
                            <strong>Urgência:</strong>{" "}
                            {urgenciaTexto(item.urgency)}
                          </p>

                          <p>
                            <strong>Data de abertura:</strong>{" "}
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

                          {passageiroPreso && (
                            <div style={avisoEmergencia}>
                              <strong>
                                Atenção: ocorrência de emergência
                              </strong>

                              <p>
                                Se houver passageiros retidos, a
                                empresa responsável e os serviços
                                de emergência devem ser acionados
                                imediatamente. Este portal não
                                substitui o atendimento de emergência.
                              </p>
                            </div>
                          )}
                        </div>
                      </details>
                    );
                  })}
                </div>
              )}
            </section>

            <section
              id="proximas-manutencoes"
              style={secao}
            >
              <h3 style={tituloSecao}>
                <CalendarDays size={20} />
                Próximas manutenções
                <span style={contador}>
                  {proximasManutencoes.length}
                </span>
              </h3>

              {carregando ? (
                <div className="card">
                  <p>Carregando programação...</p>
                </div>
              ) : proximasManutencoes.length === 0 ? (
                <div className="card">
                  <p>
                    Não existem manutenções preventivas agendadas
                    para o futuro neste momento.
                  </p>
                </div>
              ) : (
                <div style={listaCards}>
                  {proximasManutencoes.map(item => (
                    <div key={item.id} style={cardConteudo}>
                      <div style={linhaCard}>
                        <div style={iconeElevador}>
                          <CalendarDays size={22} />
                        </div>

                        <div style={{ flex: 1 }}>
                          <strong>
                            {item.title || "Manutenção preventiva"}
                          </strong>

                          <p style={textoSecundario}>
                            {nomeElevador(item.elevator_id)}
                          </p>
                        </div>

                        <Clock color="#2563eb" size={20} />
                      </div>

                      <p style={dataDestaque}>
                        {dataCurta(item.scheduled_at)}
                      </p>

                      <span style={etiqueta}>
                        {statusTexto(item.status)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section
              id="historico-manutencoes"
              style={secao}
            >
              <h3 style={tituloSecao}>
                <History size={20} />
                Histórico de manutenções
                <span style={contador}>
                  {historicoManutencoes.length}
                </span>
              </h3>

              {carregando ? (
                <div className="card">
                  <p>Carregando histórico...</p>
                </div>
              ) : historicoManutencoes.length === 0 ? (
                <div className="card">
                  <p>
                    Ainda não existem manutenções concluídas
                    disponíveis para consulta.
                  </p>
                </div>
              ) : (
                <div style={listaCards}>
                  {historicoManutencoes.map(item => (
                    <div key={item.id} style={cardConteudo}>
                      <div style={linhaCard}>
                        <div style={iconeConcluido}>
                          <CircleCheck size={22} />
                        </div>

                        <div style={{ flex: 1 }}>
                          <strong>
                            {item.title || "Manutenção preventiva"}
                          </strong>

                          <p style={textoSecundario}>
                            {nomeElevador(item.elevator_id)}
                          </p>
                        </div>

                        <span style={statusConcluido}>
                          Concluída
                        </span>
                      </div>

                      <p style={textoSecundario}>
                        Conclusão: {dataBR(item.departure_at)}
                      </p>

                      {item.description && (
                        <p>{item.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section style={secao}>
              <h3 style={tituloSecao}>
                <Bell size={20} />
                Notificações
              </h3>

              <div className="card">
                <Bell size={25} color="#3985ff" />

                <strong>Central de notificações</strong>

                <p style={textoSecundario}>
                  A integração de notificações gerais da empresa
                  será disponibilizada em uma próxima etapa.
                </p>
              </div>
            </section>

            <section style={secao}>
              <div className="card">
                <div style={linhaCard}>
                  <UserRound size={23} />

                  <div style={{ flex: 1 }}>
                    <strong>Meu cadastro</strong>

                    <p style={textoSecundario}>
                      {cliente.name}
                    </p>

                    <p style={textoSecundario}>
                      <MapPin size={14} />
                      {" "}
                      {cliente.address || "Endereço não informado"}
                    </p>

                    <small style={textoSecundario}>
                      {session.user.email}
                    </small>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        <footer style={rodape}>
          <strong>NIVORA</strong>
          <p>A memória técnica de cada elevador.</p>

          <button
            type="button"
            className="nav-button"
            onClick={() => void sair()}
          >
            <LogOut size={16} />
            Sair do portal
          </button>
        </footer>
      </section>
    </main>
  );
}

const boasVindas: CSSProperties = {
  padding: "28px 22px",
  margin: "18px 0",
  borderRadius: 18,
  background: "linear-gradient(135deg, #10264b, #164b9c)",
  color: "#ffffff"
};

const textoAzul: CSSProperties = {
  color: "#8fc5ff",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: 1.5
};

const tituloPrincipal: CSSProperties = {
  fontSize: "clamp(25px, 5vw, 34px)",
  margin: "12px 0 6px",
  color: "#ffffff"
};

const textoSecundario: CSSProperties = {
  color: "var(--muted, #94a3b8)",
  fontSize: 13
};

const resumoGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
  gap: 12,
  marginBottom: 25
};

const resumoCard: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 9,
  padding: 17,
  borderRadius: 15,
  border: "1px solid var(--border, #24344d)",
  background: "var(--card, #111f35)"
};

const iconeResumo: CSSProperties = {
  color: "#3985ff"
};

const numeroResumo: CSSProperties = {
  fontSize: 27,
  color: "var(--text, #ffffff)"
};

const textoCard: CSSProperties = {
  color: "var(--muted, #94a3b8)",
  fontSize: 12
};

const acessosRapidos: CSSProperties = {
  marginBottom: 30
};

const tituloSecao: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 9,
  margin: "25px 0 14px"
};

const atalhosGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
  gap: 10
};

const atalho: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 11,
  padding: 15,
  borderRadius: 12,
  border: "1px solid var(--border, #24344d)",
  background: "var(--card, #111f35)",
  color: "var(--text, #ffffff)",
  cursor: "pointer",
  textAlign: "left",
  fontSize: 13
};

const secao: CSSProperties = {
  marginTop: 28,
  scrollMarginTop: 20
};

const contador: CSSProperties = {
  marginLeft: "auto",
  padding: "3px 9px",
  borderRadius: 20,
  background: "#1d4ed8",
  color: "#ffffff",
  fontSize: 12
};

const listaCards: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: 13
};

const cardConteudo: CSSProperties = {
  display: "block",
  padding: 16,
  border: "1px solid var(--border, #24344d)",
  borderRadius: 14,
  background: "var(--card, #111f35)",
  color: "var(--text, #ffffff)"
};

const linhaCard: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12
};

const iconeElevador: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 43,
  height: 43,
  flexShrink: 0,
  borderRadius: 12,
  background: "rgba(37, 99, 235, 0.15)",
  color: "#3985ff"
};

const iconeConcluido: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 43,
  height: 43,
  flexShrink: 0,
  borderRadius: 12,
  background: "rgba(22, 163, 74, 0.15)",
  color: "#22c55e"
};

const detalhesGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
  gap: 12,
  marginTop: 17,
  paddingTop: 13,
  borderTop: "1px solid var(--border, #24344d)"
};

const statusEquipamento: CSSProperties = {
  padding: "5px 9px",
  borderRadius: 20,
  background: "rgba(22, 163, 74, 0.14)",
  color: "#22c55e",
  fontSize: 11
};

const statusConcluido: CSSProperties = {
  padding: "5px 9px",
  borderRadius: 20,
  background: "rgba(22, 163, 74, 0.14)",
  color: "#22c55e",
  fontSize: 11
};

const etiqueta: CSSProperties = {
  display: "inline-block",
  marginTop: 7,
  padding: "5px 9px",
  borderRadius: 20,
  background: "rgba(37, 99, 235, 0.15)",
  color: "#60a5fa",
  fontSize: 11,
  fontWeight: 600
};

const resumoDetalhe: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  cursor: "pointer",
  listStyle: "none"
};

const detalhesChamado: CSSProperties = {
  marginTop: 14,
  paddingTop: 12,
  borderTop: "1px solid var(--border, #24344d)"
};

const dataDestaque: CSSProperties = {
  marginTop: 15,
  fontSize: 18,
  fontWeight: 700,
  color: "#60a5fa"
};

const avisoEmergencia: CSSProperties = {
  padding: 13,
  margin: "12px 0",
  borderRadius: 10,
  background: "#7f1d1d",
  color: "#ffffff",
  border: "1px solid #ef4444"
};

const rodape: CSSProperties = {
  marginTop: 35,
  padding: 22,
  textAlign: "center",
  borderTop: "1px solid var(--border, #24344d)",
  color: "var(--muted, #94a3b8)"
};
