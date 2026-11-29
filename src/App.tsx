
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
  Building2,
  ClipboardList,
  ArrowRight,
  Wrench,
  ShieldCheck,
  LayoutDashboard,
  Activity,
  LogOut,
  Zap,
  Menu,
  X,
  Server,
  ChartNoAxesCombined
} from "lucide-react";

const modules = [
  {
    id: "connect",
    name: "NIVORA CONNECT",
    description: "Empresas, clientes, elevadores e histórico técnico.",
    icon: Database,
    color: "blue"
  },
  {
    id: "client",
    name: "NIVORA CLIENT",
    description: "Portal de clientes, documentos, fotos e aprovações.",
    icon: Users,
    color: "cyan"
  },
  {
    id: "tech",
    name: "NIVORA TECH",
    description: "Cadastro, gestão e acompanhamento dos técnicos.",
    icon: Wrench,
    color: "violet"
  }
];

const managementAlertsModule = {
  id: "team-alerts",
  name: "NIVORA GESTÃO",
  description: "Acompanhamento de notificações e atividades dos técnicos.",
  icon: ClipboardList,
  color: "orange"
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

const estilos = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');

.nv-app {
  min-height: 100vh;
  display: flex;
  background: #07111f;
  color: #e8f1fc;
  font-family: 'DM Sans', sans-serif;
}

.nv-sidebar {
  width: 258px;
  min-width: 258px;
  min-height: 100vh;
  background: #09182a;
  border-right: 1px solid rgba(123,169,218,.13);
  padding: 26px 17px;
  display: flex;
  flex-direction: column;
  z-index: 20;
}

.nv-brand {
  padding: 5px 12px 31px;
  border-bottom: 1px solid rgba(123,169,218,.13);
  margin-bottom: 25px;
}

.nv-brand-line {
  display: flex;
  align-items: center;
  gap: 11px;
}

.nv-brand-symbol {
  width: 39px;
  height: 39px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  color: #061426;
  background: linear-gradient(145deg,#56d9ff,#168bdb);
  box-shadow: 0 5px 22px rgba(30,166,229,.22);
}

.nv-brand h1 {
  margin: 0;
  color: #f4f9ff;
  font-family: 'Manrope',sans-serif;
  font-size: 25px;
  font-weight: 800;
  letter-spacing: 2px;
}

.nv-brand p {
  color: #7792ad;
  font-size: 10px;
  margin: 8px 0 0;
  letter-spacing: .5px;
}

.nv-menu-label {
  padding: 0 12px;
  margin: 0 0 10px;
  color: #607c99;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.5px;
}

.nv-nav {
  width: 100%;
  border: 0;
  background: transparent;
  color: #8da5bf;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 12px;
  margin: 3px 0;
  border-radius: 11px;
  cursor: pointer;
  text-align: left;
  font: 600 13px 'DM Sans',sans-serif;
  transition: .2s ease;
}

.nv-nav:hover {
  background: rgba(49,139,203,.11);
  color: #e8f5ff;
}

.nv-nav.active {
  color: #68d7ff;
  background: linear-gradient(90deg,rgba(23,142,205,.22),rgba(23,142,205,.07));
  box-shadow: inset 3px 0 #35c5f4;
}

.nv-nav-icon {
  display: grid;
  place-items: center;
  width: 21px;
}

.nv-sidebar-bottom {
  margin-top: auto;
  padding-top: 20px;
}

.nv-sidebar-note {
  padding: 14px;
  border-radius: 13px;
  background: rgba(28,103,153,.13);
  border: 1px solid rgba(79,171,222,.15);
}

.nv-sidebar-note strong {
  display: block;
  font-size: 11px;
  color: #b8d9ef;
  margin-bottom: 5px;
}

.nv-sidebar-note span {
  color: #718da8;
  font-size: 10px;
  line-height: 1.5;
}

.nv-main {
  flex: 1;
  min-width: 0;
  padding: 0 34px 25px;
}

.nv-topbar {
  min-height: 91px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  border-bottom: 1px solid rgba(123,169,218,.13);
  margin-bottom: 29px;
}

.nv-top-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.nv-top-title h2 {
  margin: 3px 0 0;
  color: #f1f7ff;
  font: 800 20px 'Manrope',sans-serif;
}

.nv-eyebrow {
  color: #58c9f2;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.7px;
}

.nv-profile {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.nv-avatar {
  width: 39px;
  height: 39px;
  flex: 0 0 39px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #b9edff;
  background: #123a59;
  border: 1px solid rgba(81,192,239,.35);
  font-size: 12px;
  font-weight: 800;
}

.nv-profile-info {
  min-width: 0;
}

.nv-profile-info strong {
  display: block;
  color: #e7f2ff;
  font-size: 12px;
}

.nv-profile-info small {
  display: block;
  color: #7792ad;
  font-size: 10px;
  margin-top: 3px;
  overflow-wrap: anywhere;
}

.nv-logout {
  border: 1px solid rgba(137,165,195,.2);
  border-radius: 9px;
  background: transparent;
  color: #9eb4ca;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 12px;
  cursor: pointer;
  font: 600 11px 'DM Sans',sans-serif;
}

.nv-logout:hover {
  color: #ff9d9d;
  border-color: rgba(255,120,120,.4);
}

.nv-welcome {
  position: relative;
  overflow: hidden;
  padding: 32px;
  border-radius: 19px;
  background:
    radial-gradient(ellipse at 85% 20%,rgba(23,155,222,.24),transparent 43%),
    linear-gradient(115deg,#102c49,#0c2037 65%,#102c47);
  border: 1px solid rgba(80,173,225,.22);
  margin-bottom: 23px;
}

.nv-welcome:after {
  content: "";
  position: absolute;
  width: 230px;
  height: 230px;
  right: -70px;
  bottom: -140px;
  border: 1px solid rgba(93,204,248,.2);
  border-radius: 50%;
  box-shadow: 0 0 0 22px rgba(93,204,248,.025),0 0 0 45px rgba(93,204,248,.025);
}

.nv-welcome-label {
  color: #64d6ff;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.8px;
}

.nv-welcome h1 {
  max-width: 620px;
  margin: 13px 0 10px;
  color: #f4f9ff;
  font: 800 clamp(24px,3vw,34px) 'Manrope',sans-serif;
  line-height: 1.2;
}

.nv-welcome p {
  max-width: 590px;
  margin: 0;
  color: #a3bdd5;
  font-size: 13px;
  line-height: 1.7;
}

.nv-section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin: 28px 0 15px;
}

.nv-section-heading h3 {
  margin: 0;
  color: #eaf4ff;
  font: 700 15px 'Manrope',sans-serif;
}

.nv-section-heading span {
  color: #6f8ca8;
  font-size: 10px;
}

.nv-module-grid {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  gap: 15px;
}

.nv-module-card {
  min-height: 205px;
  padding: 21px;
  border: 1px solid rgba(117,163,204,.16);
  border-radius: 15px;
  background: linear-gradient(145deg,#10243a,#0c1b2d);
  color: #eaf4ff;
  text-align: left;
  cursor: pointer;
  transition: transform .2s ease,border-color .2s ease,background .2s ease;
}

.nv-module-card:hover {
  transform: translateY(-3px);
  border-color: rgba(68,194,244,.5);
  background: linear-gradient(145deg,#142e49,#10243a);
}

.nv-module-icon {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  margin-bottom: 17px;
}

.nv-module-icon.blue {
  color: #61cfff;
  background: rgba(43,159,224,.15);
}

.nv-module-icon.cyan {
  color: #5be3e2;
  background: rgba(43,204,196,.13);
}

.nv-module-icon.violet {
  color: #b8a2ff;
  background: rgba(145,112,242,.14);
}

.nv-module-icon.orange {
  color: #ffbd75;
  background: rgba(237,151,70,.13);
}

.nv-module-card h4 {
  margin: 0 0 8px;
  color: #e9f5ff;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: .3px;
}

.nv-module-card p {
  min-height: 39px;
  margin: 0;
  color: #829bb5;
  font-size: 11px;
  line-height: 1.6;
}

.nv-module-link {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 17px;
  color: #59cafa;
  font-size: 10px;
  font-weight: 800;
}

.nv-bottom-grid {
  display: grid;
  grid-template-columns: 1.2fr .8fr;
  gap: 15px;
  margin-top: 20px;
}

.nv-panel {
  padding: 20px;
  border: 1px solid rgba(117,163,204,.15);
  border-radius: 15px;
  background: #0c1c2e;
}

.nv-panel h3 {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 10px;
  color: #e6f2ff;
  font: 700 13px 'Manrope',sans-serif;
}

.nv-panel p {
  margin: 0;
  color: #829bb5;
  font-size: 11px;
  line-height: 1.6;
}

.nv-test-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 15px;
  padding: 10px 15px;
  border: 0;
  border-radius: 9px;
  color: #061626;
  background: linear-gradient(100deg,#64d8fa,#2aabe7);
  cursor: pointer;
  font: 800 11px 'DM Sans',sans-serif;
}

.nv-test-button:disabled {
  opacity: .6;
  cursor: wait;
}

.nv-result {
  margin-top: 13px;
  padding: 11px;
  border-radius: 9px;
  font-size: 11px;
}

.nv-result.success {
  color: #8af0c1;
  background: rgba(37,178,119,.12);
  border: 1px solid rgba(37,178,119,.22);
}

.nv-result.error {
  color: #ffaaaa;
  background: rgba(225,76,76,.12);
  border: 1px solid rgba(225,76,76,.22);
}

.nv-result p {
  margin-top: 5px;
  color: inherit;
}

.nv-feature-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid rgba(117,163,204,.1);
}

.nv-feature-row:last-child {
  border-bottom: 0;
}

.nv-feature-row > span {
  color: #55c9f4;
}

.nv-feature-row strong {
  display: block;
  color: #c9d9e9;
  font-size: 11px;
}

.nv-feature-row small {
  display: block;
  color: #718ba5;
  font-size: 10px;
  margin-top: 3px;
}

.nv-module-header {
  padding: 21px 23px;
  border: 1px solid rgba(117,163,204,.15);
  border-radius: 14px;
  background: #0d2034;
  margin-bottom: 19px;
}

.nv-module-header h3 {
  margin: 0 0 7px;
  color: #e8f4ff;
  font: 700 16px 'Manrope',sans-serif;
}

.nv-module-header p {
  margin: 0;
  color: #819bb5;
  font-size: 12px;
  line-height: 1.6;
}

.nv-connect-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 17px;
}

.nv-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid rgba(117,163,204,.2);
  border-radius: 9px;
  background: #10243a;
  color: #9db4ca;
  cursor: pointer;
  font: 600 11px 'DM Sans',sans-serif;
}

.nv-tab.active {
  color: #65d4fa;
  border-color: rgba(65,190,239,.4);
  background: rgba(35,139,190,.15);
}

.nv-empty {
  min-height: 260px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 25px;
  border: 1px solid rgba(117,163,204,.15);
  border-radius: 15px;
  background: #0c1c2e;
}

.nv-empty-icon {
  color: #58cafa;
  margin-bottom: 13px;
}

.nv-empty h3 {
  margin: 0 0 7px;
  color: #e5f2ff;
  font-size: 16px;
}

.nv-empty p {
  max-width: 420px;
  color: #829bb5;
  font-size: 12px;
  line-height: 1.6;
}

.nv-footer {
  padding: 26px 0 5px;
  color: #536d86;
  text-align: center;
  font-size: 10px;
}

.nv-mobile-menu {
  display: none;
  border: 1px solid rgba(117,163,204,.2);
  background: #10243a;
  color: #75d7fa;
  border-radius: 9px;
  padding: 8px;
}

.nv-loading {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #07111f;
  color: #dceeff;
  font-family: 'DM Sans',sans-serif;
}

.nv-loading-card {
  text-align: center;
}

.nv-loading-logo {
  width: 58px;
  height: 58px;
  margin: 0 auto 17px;
  display: grid;
  place-items: center;
  color: #061426;
  background: linear-gradient(145deg,#56d9ff,#168bdb);
  border-radius: 17px;
}

.nv-loading h2 {
  margin: 0;
  font: 800 23px 'Manrope',sans-serif;
  letter-spacing: 2px;
}

.nv-loading p {
  color: #829bb5;
  font-size: 12px;
}

@media (max-width: 1100px) {
  .nv-module-grid {
    grid-template-columns: repeat(2,minmax(0,1fr));
  }
}

@media (max-width: 760px) {
  .nv-app {
    display: block;
  }

  .nv-sidebar {
    display: none;
    width: 100%;
    min-width: 0;
    min-height: auto;
    padding: 17px;
  }

  .nv-sidebar.mobile-open {
    display: flex;
  }

  .nv-sidebar-bottom {
    display: none;
  }

  .nv-main {
    padding: 0 15px 20px;
  }

  .nv-topbar {
    min-height: 76px;
    margin-bottom: 18px;
  }

  .nv-mobile-menu {
    display: grid;
    place-items: center;
  }

  .nv-top-title h2 {
    font-size: 16px;
  }

  .nv-profile-info {
    display: none;
  }

  .nv-logout {
    padding: 9px;
    font-size: 0;
  }

  .nv-logout svg {
    width: 17px;
    height: 17px;
  }

  .nv-welcome {
    padding: 24px 20px;
  }

  .nv-module-grid {
    grid-template-columns: 1fr;
  }

  .nv-module-card {
    min-height: 175px;
  }

  .nv-bottom-grid {
    grid-template-columns: 1fr;
  }
}
`;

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const visibleModules = [
    ...modules,
    ...(isGestor ? [managementAlertsModule] : []),
    ...(isPlatformAdmin
      ? [
          {
            id: "admin",
            name: "NIVORA ADMIN",
            description: "Administração geral da plataforma e cadastro de empresas.",
            icon: ShieldCheck,
            color: "blue"
          }
        ]
      : [])
  ];

  const selected = visibleModules.find(
    module => module.id === activeModule
  );

  const SelectedIcon = selected?.icon || ClipboardList;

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

  function abrirModulo(id: string) {
    setActiveModule(id);
    setMobileMenuOpen(false);
  }

  function telaCarregamento(mensagem: string) {
    return (
      <>
        <style>{estilos}</style>
        <main className="nv-loading">
          <div className="nv-loading-card">
            <div className="nv-loading-logo">
              <Building2 size={30} />
            </div>
            <h2>NIVORA</h2>
            <p>{mensagem}</p>
          </div>
        </main>
      </>
    );
  }

  if (modoDefinirSenha) {
    if (verificando) {
      return telaCarregamento("Validando convite...");
    }

    return <DefinirSenha onConcluido={concluirDefinicaoSenha} />;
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
    return telaCarregamento("Verificando acesso...");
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
        <>
          <style>{estilos}</style>
          <main className="nv-loading">
            <div className="nv-loading-card">
              <h2>Acesso não concluído</h2>
              <p>
                Não foi possível localizar o cadastro de técnico
                vinculado a esta conta.
              </p>
              <button
                className="nv-test-button"
                onClick={() => void sair()}
              >
                Sair
              </button>
            </div>
          </main>
        </>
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

  return (
    <>
      <style>{estilos}</style>

      <main className="nv-app">
        <aside className={`nv-sidebar ${mobileMenuOpen ? "mobile-open" : ""}`}>
          <div className="nv-brand">
            <div className="nv-brand-line">
              <div className="nv-brand-symbol">
                <Building2 size={23} />
              </div>
              <h1>NIVORA</h1>
            </div>
            <p>A MEMÓRIA TÉCNICA DE CADA ELEVADOR</p>
          </div>

          <div className="nv-menu-label">MENU PRINCIPAL</div>

          <button
            className={`nv-nav ${activeModule === "dashboard" ? "active" : ""}`}
            onClick={() => abrirModulo("dashboard")}
          >
            <span className="nv-nav-icon">
              <LayoutDashboard size={19} />
            </span>
            Visão geral
          </button>

          <div className="nv-menu-label" style={{ marginTop: 27 }}>
            PLATAFORMA
          </div>

          {visibleModules.map(module => {
            const Icon = module.icon;

            return (
              <button
                key={module.id}
                className={`nv-nav ${activeModule === module.id ? "active" : ""}`}
                onClick={() => abrirModulo(module.id)}
              >
                <span className="nv-nav-icon">
                  <Icon size={19} />
                </span>
                {module.name}
              </button>
            );
          })}

          <div className="nv-sidebar-bottom">
            <div className="nv-sidebar-note">
              <strong>
                <Zap
                  size={12}
                  style={{ display: "inline", verticalAlign: "middle" }}
                />{" "}
                NIVORA PLATFORM
              </strong>
              <span>
                Gestão técnica, organização e histórico em um só lugar.
              </span>
            </div>
          </div>
        </aside>

        <section className="nv-main">
          <header className="nv-topbar">
            <div className="nv-top-title">
              <button
                className="nv-mobile-menu"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Abrir menu"
              >
                {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
              </button>

              <div>
                <span className="nv-eyebrow">PLATAFORMA DE GESTÃO</span>
                <h2>
                  {selected ? selected.name : "Visão geral"}
                </h2>
              </div>
            </div>

            <div className="nv-profile">
              <div className="nv-avatar">
                {primeiroNome.substring(0, 2).toUpperCase()}
              </div>

              <div className="nv-profile-info">
                <strong>Olá, {primeiroNome}!</strong>
                <small>{session.user.email}</small>
                <small>
                  {companyRole === "administrator"
                    ? "Administrador"
                    : companyRole === "supervisor"
                      ? "Supervisor"
                      : isPlatformAdmin
                        ? "Administrador da plataforma"
                        : "Usuário"}
                </small>
              </div>

              <button
                className="nv-logout"
                onClick={() => void sair()}
                title="Sair da conta"
              >
                <LogOut size={15} />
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
              <div className="nv-module-header">
                <h3>NIVORA CONNECT</h3>
                <p>
                  Gestão centralizada de clientes, elevadores e informações técnicas.
                </p>

                <div className="nv-connect-tabs">
                  <button
                    className={`nv-tab ${activeConnectPage === "clientes" ? "active" : ""}`}
                    onClick={() => setActiveConnectPage("clientes")}
                  >
                    <Users size={16} />
                    Clientes
                  </button>

                  <button
                    className={`nv-tab ${activeConnectPage === "elevadores" ? "active" : ""}`}
                    onClick={() => setActiveConnectPage("elevadores")}
                  >
                    <Building2 size={16} />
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
              <section className="nv-welcome">
                <span className="nv-welcome-label">
                  SEJA BEM-VINDO AO NIVORA
                </span>

                <h1>A memória técnica de cada elevador.</h1>

                <p>
                  Organize informações, acompanhe manutenções e preserve
                  o histórico técnico de cada equipamento em uma única plataforma.
                </p>
              </section>

              <div className="nv-section-heading">
                <h3>Seus módulos</h3>
                <span>{visibleModules.length} áreas disponíveis</span>
              </div>

              <div className="nv-module-grid">
                {visibleModules.map(module => {
                  const Icon = module.icon;

                  return (
                    <button
                      className="nv-module-card"
                      key={module.id}
                      onClick={() => abrirModulo(module.id)}
                    >
                      <div className={`nv-module-icon ${module.color}`}>
                        <Icon size={22} />
                      </div>

                      <h4>{module.name}</h4>
                      <p>{module.description}</p>

                      <span className="nv-module-link">
                        Acessar módulo <ArrowRight size={14} />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="nv-bottom-grid">
                <div className="nv-panel">
                  <h3>
                    <span style={{ color: "#58cafa" }}>
                      <Server size={18} />
                    </span>
                    Conexão da plataforma
                  </h3>

                  <p>
                    Verifique a comunicação entre o NIVORA e o banco de dados.
                    Este teste não cria nem modifica registros.
                  </p>

                  <button
                    className="nv-test-button"
                    onClick={verificarSupabase}
                    disabled={testando}
                  >
                    <Activity size={15} />
                    {testando ? "Testando conexão..." : "Testar conexão"}
                  </button>

                  {resultado && (
                    <div
                      className={`nv-result ${
                        resultado.conectado ? "success" : "error"
                      }`}
                    >
                      <strong>
                        {resultado.conectado
                          ? "Conexão confirmada"
                          : "Falha no teste"}
                      </strong>
                      <p>{resultado.mensagem}</p>
                    </div>
                  )}
                </div>

                <div className="nv-panel">
                  <h3>
                    <span style={{ color: "#58cafa" }}>
                      <ChartNoAxesCombined size={18} />
                    </span>
                    Estrutura NIVORA
                  </h3>

                  <div className="nv-feature-row">
                    <span><Database size={17} /></span>
                    <div>
                      <strong>Histórico técnico</strong>
                      <small>Informações organizadas por elevador</small>
                    </div>
                  </div>

                  <div className="nv-feature-row">
                    <span><Wrench size={17} /></span>
                    <div>
                      <strong>Gestão de manutenção</strong>
                      <small>Atividades e equipes técnicas</small>
                    </div>
                  </div>

                  <div className="nv-feature-row">
                    <span><ShieldCheck size={17} /></span>
                    <div>
                      <strong>Controle de acesso</strong>
                      <small>Permissões conforme o perfil</small>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="nv-empty">
              <div className="nv-empty-icon">
                <SelectedIcon size={36} />
              </div>

              <h3>{selected?.name || "Módulo não encontrado"}</h3>

              <p>
                {selected?.description ||
                  "Selecione uma área no menu para continuar."}
              </p>

              <span className="nv-eyebrow">
                MÓDULO EM DESENVOLVIMENTO
              </span>
            </div>
          )}

          <footer className="nv-footer">
            NIVORA © 2026 — A memória técnica de cada elevador.
          </footer>
        </section>
      </main>
    </>
  );
}
