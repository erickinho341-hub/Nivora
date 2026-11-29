
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import Login from "./pages/Login";
import Clientes from "./pages/Clientes";
import Elevadores from "./pages/Elevadores";
import Tecnicos from "./pages/Tecnicos";
import Admin from "./pages/Admin";
import DefinirSenha from "./pages/DefinirSenha";
import { database, testarConexao } from "./lib/database";

import {
  Database,
  Users,
  BellRing,
  MapPinned,
  Building2,
  ClipboardList,
  ArrowRight,
  Wrench,
  ShieldCheck,
  UserRound,
  CircleCheck,
  RefreshCw,
  LogOut
} from "lucide-react";

const modules = [
  {
    id: "connect",
    name: "NIVORA CONNECT",
    description: "Empresas, clientes, elevadores e histórico técnico.",
    icon: Database
  },
  {
    id: "client",
    name: "NIVORA CLIENT",
    description: "Portal de clientes, documentos, fotos e aprovações.",
    icon: Users
  },
  {
    id: "tech",
    name: "NIVORA TECH",
    description: "Cadastro, gestão e acompanhamento dos técnicos.",
    icon: Wrench
  },
  {
    id: "alert",
    name: "NIVORA ALERT",
    description: "Monitoramento e avisos de possível parada.",
    icon: BellRing
  },
  {
    id: "dispatch",
    name: "NIVORA DISPATCH",
    description: "Localização autorizada e distribuição de chamados.",
    icon: MapPinned
  },
  {
    id: "device",
    name: "NIVORA DEVICE",
    description: "Monitoramento de movimento, viagens e presença de passageiros.",
    icon: Database
  }
];

type CompanyRole = "administrator" | "supervisor" | "technician";

type TechnicianAvailability =
  | "available"
  | "unavailable"
  | "busy";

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

function conviteNaUrl() {
  const parametros = new URLSearchParams(window.location.search);

  const hash = new URLSearchParams(
    window.location.hash.replace(/^#/, "")
  );

  return (
    parametros.get("definir-senha") === "1" ||
    hash.get("type") === "invite" ||
    hash.get("type") === "recovery"
  );
}

function formatarData(data: string | null) {
  if (!data) return "Aguardando primeiro registro";

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) {
    return "Sem registro";
  }

  return valor.toLocaleString("pt-BR");
}

function PainelTecnico({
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

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function carregarPresenca() {
    const db = database;

    if (!db) {
      setErro("Supabase não configurado.");
      setCarregando(false);
      return;
    }

    setErro("");

    try {
      const { data, error } = await db
        .from("technician_presence")
        .select("*")
        .eq("technician_id", tecnico.id)
        .eq("company_id", tecnico.company_id)
        .maybeSingle();

      if (error) throw error;

      const agora = new Date().toISOString();

      if (data) {
        const { data: atualizada, error: erroAtualizacao } =
          await db
            .from("technician_presence")
            .update({
              is_online: true,
              last_seen_at: agora
            })
            .eq("technician_id", tecnico.id)
            .eq("company_id", tecnico.company_id)
            .select("*")
            .single();

        if (erroAtualizacao) throw erroAtualizacao;

        setPresenca(atualizada as TechnicianPresence);
      } else {
        const novaPresenca = {
          company_id: tecnico.company_id,
          technician_id: tecnico.id,
          is_online: true,
          availability: "available",
          last_seen_at: agora,
          availability_updated_at: agora,
          active_order_id: null,
          location_permission: false
        };

        const { data: criada, error: erroCriacao } = await db
          .from("technician_presence")
          .insert(novaPresenca)
          .select("*")
          .single();

        if (erroCriacao) throw erroCriacao;

        setPresenca(criada as TechnicianPresence);
      }
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar sua presença."
      );
    } finally {
      setCarregando(false);
    }
  }

  async function atualizarAtividade() {
    const db = database;

    if (!db || !presenca) return;

    const agora = new Date().toISOString();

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

    if (error) {
      setErro(error.message);
      return;
    }

    if (data) {
      setPresenca(data as TechnicianPresence);
    }
  }

  async function alterarDisponibilidade(
    disponibilidade: TechnicianAvailability
  ) {
    const db = database;

    if (!db || !presenca) return;

    if (disponibilidade === "busy") {
      setErro(
        "O estado Em atendimento será definido pelo fluxo de ordens de serviço."
      );
      return;
    }

    setSalvando(true);
    setErro("");
    setMensagem("");

    const agora = new Date().toISOString();

    try {
      const { data, error } = await db
        .from("technician_presence")
        .update({
          availability: disponibilidade,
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
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a disponibilidade."
      );
    } finally {
      setSalvando(false);
    }
  }

  useEffect(() => {
    void carregarPresenca();
  }, [tecnico.id]);

  useEffect(() => {
    if (!presenca) return;

    const intervalo = window.setInterval(() => {
      void atualizarAtividade();
    }, 60000);

    return () => window.clearInterval(intervalo);
  }, [presenca?.id, tecnico.id]);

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
          "Não foi possível atualizar a presença antes de sair. A sessão será encerrada mesmo assim."
        );
      }
    }

    await onSair();
  }

  const disponibilidadeTexto =
    presenca?.availability === "available"
      ? "Disponível"
      : presenca?.availability === "busy"
        ? "Em atendimento"
        : presenca?.availability === "unavailable"
          ? "Indisponível"
          : "Sem registro";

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
              <LogOut size={16} />
              Sair
            </button>
          </div>
        </header>

        <div className="welcome">
          <span>PAINEL DO TÉCNICO</span>

          <h2>Olá, {tecnico.name.split(" ")[0]}!</h2>

          <p>
            Acompanhe sua disponibilidade e sua atividade
            na plataforma NIVORA.
          </p>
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

        <h3 className="section-title">Minha presença</h3>

        <div className="card">
          {carregando ? (
            <p>Carregando presença...</p>
          ) : (
            <>
              <p>
                <CircleCheck
                  size={19}
                  color={presenca?.is_online ? "#16a34a" : "#808080"}
                />

                <strong>
                  {presenca?.is_online
                    ? "Conectado"
                    : "Desconectado"}
                </strong>
              </p>

              <p>
                Disponibilidade: <strong>{disponibilidadeTexto}</strong>
              </p>

              <p>
                Última atividade:{" "}
                {formatarData(presenca?.last_seen_at || null)}
              </p>

              <p>
                Conta: {session.user.email}
              </p>

              <button
                className="primary"
                onClick={() => void atualizarAtividade()}
                disabled={!presenca}
              >
                <RefreshCw size={16} />
                Atualizar minha presença
              </button>
            </>
          )}
        </div>

        <h3 className="section-title">Minha disponibilidade</h3>

        <div className="card">
          <p>
            Informe à empresa se você está disponível para receber
            uma nova ordem de serviço.
          </p>

          <button
            className={
              presenca?.availability === "available"
                ? "primary"
                : "nav-button"
            }
            onClick={() => void alterarDisponibilidade("available")}
            disabled={salvando || !presenca}
          >
            <CircleCheck size={18} />
            Disponível
          </button>

          <button
            className={
              presenca?.availability === "unavailable"
                ? "primary"
                : "nav-button"
            }
            onClick={() => void alterarDisponibilidade("unavailable")}
            disabled={salvando || !presenca}
          >
            Indisponível
          </button>

          <p>
            O estado Em atendimento será associado a uma ordem
            de serviço atribuída ao técnico.
          </p>
        </div>

        <h3 className="section-title">Minha conta</h3>

        <div className="card">
          <UserRound size={28} />

          <p><strong>{tecnico.name}</strong></p>
          <p>{session.user.email}</p>
          <p>Perfil: Técnico</p>
        </div>

        <footer>
          NIVORA © 2026 — Área do profissional
        </footer>
      </section>
    </main>
  );
}

export default function App() {
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [activeConnectPage, setActiveConnectPage] = useState("clientes");

  const [session, setSession] = useState<Session | null>(null);
  const [verificando, setVerificando] = useState(true);

  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [verificandoAdmin, setVerificandoAdmin] = useState(true);

  const [companyRole, setCompanyRole] = useState<CompanyRole | null>(null);
  const [tecnico, setTecnico] = useState<TechnicianProfile | null>(null);
  const [verificandoPerfil, setVerificandoPerfil] = useState(true);

  const [modoDefinirSenha, setModoDefinirSenha] = useState(conviteNaUrl);

  const [testando, setTestando] = useState(false);

  const [resultado, setResultado] = useState<{
    conectado: boolean;
    mensagem: string;
  } | null>(null);

  useEffect(() => {
    if (!database) {
      setVerificando(false);
      setVerificandoAdmin(false);
      setVerificandoPerfil(false);
      return;
    }

    let ativo = true;

    const {
      data: { subscription }
    } = database.auth.onAuthStateChange((_event, novaSessao) => {
      if (ativo) {
        setSession(novaSessao);
        setVerificando(false);
      }
    });

    database.auth.getSession()
      .then(({ data }) => {
        if (ativo) {
          setSession(data.session);
          setVerificando(false);
        }
      })
      .catch(() => {
        if (ativo) {
          setSession(null);
          setVerificando(false);
        }
      });

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let ativo = true;

    async function verificarAdministrador() {
      if (!database || !session) {
        setIsPlatformAdmin(false);
        setVerificandoAdmin(false);
        return;
      }

      setVerificandoAdmin(true);

      try {
        const { data, error } = await database
          .from("platform_admins")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();

        if (error) throw error;

        if (ativo) {
          setIsPlatformAdmin(Boolean(data));
        }
      } catch {
        if (ativo) {
          setIsPlatformAdmin(false);
        }
      } finally {
        if (ativo) {
          setVerificandoAdmin(false);
        }
      }
    }

    void verificarAdministrador();

    return () => {
      ativo = false;
    };
  }, [session?.user.id]);

  useEffect(() => {
    let ativo = true;

    async function verificarPerfil() {
      if (!database || !session) {
        setCompanyRole(null);
        setTecnico(null);
        setVerificandoPerfil(false);
        return;
      }

      setVerificandoPerfil(true);

      try {
        const { data: membro, error: erroMembro } = await database
          .from("company_members")
          .select("company_id, role")
          .eq("user_id", session.user.id)
          .limit(1)
          .maybeSingle();

        if (erroMembro) throw erroMembro;

        if (!membro) {
          if (ativo) {
            setCompanyRole(null);
            setTecnico(null);
          }
          return;
        }

        if (membro.role === "technician") {
          const { data: cadastro, error: erroTecnico } = await database
            .from("technicians")
            .select("id, name, company_id, photo_path")
            .eq("user_id", session.user.id)
            .eq("company_id", membro.company_id)
            .maybeSingle();

          if (erroTecnico) throw erroTecnico;

          if (!cadastro) {
            throw new Error(
              "Sua conta ainda não está vinculada a um cadastro de técnico."
            );
          }

          if (ativo) {
            setCompanyRole("technician");
            setTecnico(cadastro as TechnicianProfile);
          }
        } else if (
          membro.role === "administrator" ||
          membro.role === "supervisor"
        ) {
          if (ativo) {
            setCompanyRole(membro.role);
            setTecnico(null);
          }
        } else {
          if (ativo) {
            setCompanyRole(null);
            setTecnico(null);
          }
        }
      } catch (error) {
        if (ativo) {
          setCompanyRole(null);
          setTecnico(null);
          console.error(error);
        }
      } finally {
        if (ativo) {
          setVerificandoPerfil(false);
        }
      }
    }

    void verificarPerfil();

    return () => {
      ativo = false;
    };
  }, [session?.user.id]);

  useEffect(() => {
    if (!session || verificandoPerfil || companyRole === "technician") {
      return;
    }

    const chave = `nivora_active_module_${session.user.id}`;
    const paginaSalva = sessionStorage.getItem(chave);

    const paginaValida =
      modules.some(module => module.id === paginaSalva) ||
      (paginaSalva === "admin" && isPlatformAdmin);

    setActiveModule(
      paginaValida ? paginaSalva : "dashboard"
    );
  }, [
    session?.user.id,
    isPlatformAdmin,
    verificandoPerfil,
    companyRole
  ]);

  useEffect(() => {
    if (
      !session ||
      verificandoAdmin ||
      verificandoPerfil ||
      !activeModule ||
      companyRole === "technician"
    ) {
      return;
    }

    const chave = `nivora_active_module_${session.user.id}`;
    sessionStorage.setItem(chave, activeModule);
  }, [
    activeModule,
    session?.user.id,
    verificandoAdmin,
    verificandoPerfil,
    companyRole
  ]);

  useEffect(() => {
    if (!isPlatformAdmin && activeModule === "admin") {
      setActiveModule("dashboard");
    }
  }, [isPlatformAdmin, activeModule]);

  async function verificarSupabase() {
    setTestando(true);
    setResultado(null);

    try {
      const resposta = await testarConexao();
      setResultado(resposta);
    } catch {
      setResultado({
        conectado: false,
        mensagem: "Não foi possível realizar o teste."
      });
    } finally {
      setTestando(false);
    }
  }

  async function sair() {
    if (!database) return;

    const { error } = await database.auth.signOut();

    if (error) {
      alert("Não foi possível encerrar a sessão.");
      return;
    }

    if (session) {
      sessionStorage.removeItem(
        `nivora_active_module_${session.user.id}`
      );
    }

    setActiveModule(null);
  }

  function concluirDefinicaoSenha() {
    window.location.replace(window.location.pathname);
  }

  if (modoDefinirSenha) {
    if (verificando) {
      return (
        <main className="app">
          <div className="module-page">
            <Database size={38} />
            <h2>NIVORA</h2>
            <p>Validando convite...</p>
          </div>
        </main>
      );
    }

    return (
      <DefinirSenha onConcluido={concluirDefinicaoSenha} />
    );
  }

  if (
    verificando ||
    verificandoPerfil ||
    verificandoAdmin ||
    (
      session !== null &&
      activeModule === null &&
      companyRole !== "technician"
    )
  ) {
    return (
      <main className="app">
        <div className="module-page">
          <Database size={38} />
          <h2>NIVORA</h2>
          <p>Verificando acesso...</p>
        </div>
      </main>
    );
  }

  if (!session) {
    return <Login />;
  }

  if (companyRole === "technician") {
    if (!tecnico) {
      return (
        <main className="app">
          <div className="module-page">
            <h2>Acesso não concluído</h2>
            <p>
              Não foi possível localizar o cadastro de técnico
              vinculado a esta conta.
            </p>

            <button className="nav-button" onClick={() => void sair()}>
              Sair
            </button>
          </div>
        </main>
      );
    }

    return (
      <PainelTecnico
        session={session}
        tecnico={tecnico}
        onSair={sair}
      />
    );
  }

  const visibleModules = isPlatformAdmin
    ? [
        ...modules,
        {
          id: "admin",
          name: "NIVORA ADMIN",
          description: "Administração geral da plataforma e cadastro de empresas.",
          icon: ShieldCheck
        }
      ]
    : modules;

  const selected = visibleModules.find(
    module => module.id === activeModule
  );

  return (
    <main className="app">
      <aside className="sidebar">
        <div className="brand">
          <h1>NIVORA</h1>
          <span>A memória técnica de cada elevador.</span>
        </div>

        <button
          className="nav-button"
          onClick={() => setActiveModule("dashboard")}
        >
          <Building2 size={19} />
          Visão geral
        </button>

        <div className="menu-title">MÓDULOS</div>

        {visibleModules.map(module => {
          const Icon = module.icon;

          return (
            <button
              key={module.id}
              className={`nav-button ${
                activeModule === module.id ? "active" : ""
              }`}
              onClick={() => setActiveModule(module.id)}
            >
              <Icon size={19} />
              {module.name}
            </button>
          );
        })}
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <span className="eyebrow">PLATAFORMA DE GESTÃO</span>

            <h2>
              {selected ? selected.name : "Visão geral"}
            </h2>
          </div>

          <div className="user-profile">
            <span>NV</span>

            <div>
              <strong>Usuário conectado</strong>
              <small>{session.user.email}</small>
              <small>
                Perfil:{" "}
                {companyRole ||
                  (isPlatformAdmin
                    ? "Administrador da plataforma"
                    : "Usuário")}
              </small>
            </div>

            <button className="nav-button" onClick={() => void sair()}>
              Sair
            </button>
          </div>
        </header>

        {activeModule === "admin" && isPlatformAdmin ? (
          <Admin />
        ) : activeModule === "connect" ? (
          <>
            <div className="card">
              <h3>CONNECT — Gestão de equipamentos e clientes</h3>

              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  flexWrap: "wrap",
                  marginTop: "14px"
                }}
              >
                <button
                  className={
                    activeConnectPage === "clientes"
                      ? "primary"
                      : "nav-button"
                  }
                  onClick={() => setActiveConnectPage("clientes")}
                >
                  <Users size={18} />
                  Clientes
                </button>

                <button
                  className={
                    activeConnectPage === "elevadores"
                      ? "primary"
                      : "nav-button"
                  }
                  onClick={() => setActiveConnectPage("elevadores")}
                >
                  <Building2 size={18} />
                  Elevadores
                </button>
              </div>
            </div>

            {activeConnectPage === "clientes" ? (
              <Clientes />
            ) : (
              <Elevadores />
            )}
          </>
        ) : activeModule === "tech" ? (
          <Tecnicos />
        ) : activeModule === "dashboard" ? (
          <>
            <div className="welcome">
              <span>SEJA BEM-VINDO AO NIVORA</span>

              <h2>Gestão inteligente de elevadores.</h2>

              <p>
                Uma plataforma para organizar informações,
                acompanhar manutenções e preservar o histórico
                técnico de cada elevador.
              </p>
            </div>

            <div className="card">
              <h3>
                <Database size={20} />
                Conexão com banco de dados
              </h3>

              <p>
                Verifique se o Supabase está respondendo
                às solicitações do NIVORA.
              </p>

              <button
                className="primary"
                onClick={verificarSupabase}
                disabled={testando}
              >
                {testando
                  ? "Testando conexão..."
                  : "Testar conexão com Supabase"}
              </button>

              {resultado && (
                <div
                  style={{
                    marginTop: 16,
                    padding: 12,
                    borderRadius: 8,
                    background: resultado.conectado
                      ? "#dcfce7"
                      : "#fee2e2",
                    color: resultado.conectado
                      ? "#166534"
                      : "#991b1b"
                  }}
                >
                  <strong>
                    {resultado.conectado
                      ? "Conexão confirmada"
                      : "Falha no teste"}
                  </strong>

                  <p>{resultado.mensagem}</p>
                </div>
              )}

              <small>
                Este teste verifica a comunicação com o Supabase.
                Não cria nem modifica registros.
              </small>
            </div>

            <h3 className="section-title">Seus módulos</h3>

            <div className="module-grid">
              {visibleModules.map(module => {
                const Icon = module.icon;

                return (
                  <button
                    className="module-card"
                    key={module.id}
                    onClick={() => setActiveModule(module.id)}
                  >
                    <Icon size={28} />

                    <h3>{module.name}</h3>

                    <p>{module.description}</p>

                    <span>
                      Acessar módulo <ArrowRight size={16} />
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="module-page">
            <ClipboardList size={38} />

            <h2>{selected?.name}</h2>
            <p>{selected?.description}</p>

            <span className="development-status">
              Módulo em desenvolvimento
            </span>
          </div>
        )}

        <footer>
          NIVORA © 2026 — Plataforma de gestão de elevadores
        </footer>
      </section>
    </main>
  );
}
