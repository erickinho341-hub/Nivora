
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import Login from "./pages/Login";
import Clientes from "./pages/Clientes";
import Elevadores from "./pages/Elevadores";
import Tech from "./pages/Tech";
import Admin from "./pages/Admin";
import DefinirSenha from "./pages/DefinirSenha";
import PainelTecnico from "./pages/PainelTecnico";
import PainelCliente from "./pages/PainelCliente";
import AlertasGestao from "./pages/AlertasGestao";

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
  ShieldCheck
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

const managementAlertsModule = {
  id: "team-alerts",
  name: "NIVORA GESTÃO",
  description: "Alertas de visualização de notificações pelos técnicos.",
  icon: ClipboardList
};

type CompanyRole =
  | "administrator"
  | "supervisor"
  | "technician"
  | "client";

type TechnicianProfile = {
  id: string;
  name: string;
  company_id: string;
  photo_path: string | null;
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

  const [modoDefinirSenha] = useState(conviteNaUrl);

  const [testando, setTestando] = useState(false);

  const [resultado, setResultado] = useState<{
    conectado: boolean;
    mensagem: string;
  } | null>(null);

  const nomeCompleto = String(
    session?.user.user_metadata?.full_name ||
    session?.user.user_metadata?.name ||
    session?.user.email?.split("@")[0] ||
    "Usuário"
  ).trim();

  const primeiroNome = nomeCompleto.split(/\s+/)[0];

  const isGestor =
    companyRole === "administrator" ||
    companyRole === "supervisor";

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
      setCompanyRole(null);
      setTecnico(null);

      try {
        const { data: membro, error: erroMembro } = await database
          .from("company_members")
          .select("company_id, role")
          .eq("user_id", session.user.id)
          .limit(1)
          .maybeSingle();

        if (erroMembro) throw erroMembro;

        if (!membro) {
          const { data: cadastroCliente, error: erroCliente } =
            await database
              .from("clients")
              .select("id")
              .eq("user_id", session.user.id)
              .maybeSingle();

          if (erroCliente) throw erroCliente;

          if (ativo) {
            setCompanyRole(cadastroCliente ? "client" : null);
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
    if (
      !session ||
      verificandoPerfil ||
      companyRole === "technician" ||
      companyRole === "client"
    ) {
      return;
    }

    const chave = `nivora_active_module_${session.user.id}`;
    const paginaSalva = sessionStorage.getItem(chave);

    const paginaValida =
      modules.some(module => module.id === paginaSalva) ||
      (paginaSalva === "admin" && isPlatformAdmin) ||
      (paginaSalva === "team-alerts" && isGestor);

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
      companyRole === "technician" ||
      companyRole === "client"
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

  useEffect(() => {
    if (!isGestor && activeModule === "team-alerts") {
      setActiveModule("dashboard");
    }
  }, [isGestor, activeModule]);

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
    setCompanyRole(null);
    setTecnico(null);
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
      companyRole !== "technician" &&
      companyRole !== "client"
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

  if (companyRole === "client") {
    return (
      <PainelCliente
        session={session}
        onSair={sair}
      />
    );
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

            <button
              className="nav-button"
              onClick={() => void sair()}
            >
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

  const visibleModules = [
    ...modules,
    ...(isGestor ? [managementAlertsModule] : []),
    ...(isPlatformAdmin
      ? [
          {
            id: "admin",
            name: "NIVORA ADMIN",
            description:
              "Administração geral da plataforma e cadastro de empresas.",
            icon: ShieldCheck
          }
        ]
      : [])
  ];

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
              <strong>Olá, {primeiroNome}!</strong>
              <small>Tenha um ótimo dia de trabalho!</small>
              <small>{session.user.email}</small>
              <small>
                Perfil:{" "}
                {companyRole ||
                  (isPlatformAdmin
                    ? "Administrador da plataforma"
                    : "Usuário")}
              </small>
            </div>

            <button
              className="nav-button"
              onClick={() => void sair()}
            >
              Sair
            </button>
          </div>
        </header>

        {activeModule === "admin" && isPlatformAdmin ? (
          <Admin />
        ) : activeModule === "team-alerts" && isGestor ? (
          <AlertasGestao />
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
          <Tech />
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
