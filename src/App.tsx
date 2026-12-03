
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
import BibliotecaTecnica from "./pages/BibliotecaTecnica";
import PerfilUsuario from "./pages/PerfilUsuario";
import IdentidadeEmpresa from "./pages/IdentidadeEmpresa";
import DetalheManutencao from "./pages/DetalheManutencao";
import NIVORAAssistente from "./pages/NIVORAAssistente";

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
  ChartNoAxesCombined,
  BookOpen,
  Plus,
  ChevronRight,
  PhoneCall,
  CalendarDays,
  ClipboardCheck,
  Package,
  RefreshCw,
  UserRound,
  ArrowLeft,
  BrainCircuit
} from "lucide-react";

const modules = [
  {
    id: "connect",
    name: "ELEVGUARD CONNECT",
    description: "Empresas, clientes, elevadores e histórico técnico.",
    icon: Database,
    color: "blue"
  },
  {
    id: "tech",
    name: "ELEVGUARD TECH",
    description: "Cadastro, gestão e acompanhamento dos técnicos.",
    icon: Wrench,
    color: "violet"
  },
  {
    id: "analytics",
    name: "ELEVGUARD ANALYTICS",
    description: "Indicadores, desempenho e inteligência operacional.",
    icon: ChartNoAxesCombined,
    color: "cyan"
  },
  {
    id: "biblioteca",
    name: "ELEVGUARD BIBLIOTECA TÉCNICA",
    description: "Manuais, documentação e referências técnicas por equipamento.",
    icon: BookOpen,
    color: "blue"
  }
];

const aiModule = {
  id: "ai",
  name: "ELEVGUARD AI",
  description: "Assistente inteligente para análise e organização de informações técnicas.",
  icon: BrainCircuit,
  color: "cyan"
};

const managementAlertsModule = {
  id: "team-alerts",
  name: "ELEVGUARD ALERTAS",
  description: "Notificações, atividades e acompanhamento da equipe técnica.",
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

type DashboardMetrics = {
  elevators: number;
  openCalls: number;
  scheduledPreventive: number;
  completedMaintenance: number;
  partRequests: number;
};

const emptyMetrics: DashboardMetrics = {
  elevators: 0,
  openCalls: 0,
  scheduledPreventive: 0,
  completedMaintenance: 0,
  partRequests: 0
};

function conviteNaUrl() {
  const parametros = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));

  return (
    parametros.get("definir-senha") === "1" ||
    hash.get("type") === "invite" ||
    hash.get("type") === "recovery"
  );
}

const estilos = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');

.nv-app {
  min-height:100vh;display:flex;background:#07111f;color:#e8f1fc;
  font-family:'DM Sans',sans-serif;
}
.nv-sidebar {
  width:258px;min-width:258px;min-height:100vh;background:#09182a;
  border-right:1px solid rgba(123,169,218,.13);padding:26px 17px;
  display:flex;flex-direction:column;z-index:20;
}
.nv-brand {padding:5px 12px 31px;border-bottom:1px solid rgba(123,169,218,.13);margin-bottom:25px}
.nv-brand-line {display:flex;align-items:center;gap:11px}
.nv-brand-symbol,.nv-loading-logo {
  width:39px;height:39px;border-radius:12px;display:grid;place-items:center;
  color:#061426;background:linear-gradient(145deg,#56d9ff,#168bdb);
  box-shadow:0 5px 22px rgba(30,166,229,.22)
}
.nv-brand h1 {margin:0;color:#f4f9ff;font:800 25px 'Manrope',sans-serif;letter-spacing:2px}
.nv-brand p {color:#7792ad;font-size:10px;margin:8px 0 0;letter-spacing:.5px}
.nv-menu-label {padding:0 12px;margin:0 0 10px;color:#607c99;font-size:10px;font-weight:800;letter-spacing:1.5px}
.nv-nav {
  width:100%;border:0;background:transparent;color:#8da5bf;display:flex;
  align-items:center;gap:12px;padding:13px 12px;margin:3px 0;border-radius:11px;
  cursor:pointer;text-align:left;font:600 13px 'DM Sans',sans-serif;transition:.2s
}
.nv-nav:hover {background:rgba(49,139,203,.11);color:#e8f5ff}
.nv-nav.active {color:#68d7ff;background:linear-gradient(90deg,rgba(23,142,205,.22),rgba(23,142,205,.07));box-shadow:inset 3px 0 #35c5f4}
.nv-nav-icon {display:grid;place-items:center;width:21px}
.nv-sidebar-bottom {margin-top:auto;padding-top:20px}
.nv-sidebar-note {padding:14px;border-radius:13px;background:rgba(28,103,153,.13);border:1px solid rgba(79,171,222,.15)}
.nv-sidebar-note strong {display:block;font-size:11px;color:#b8d9ef;margin-bottom:5px}
.nv-sidebar-note span {color:#718da8;font-size:10px;line-height:1.5}
.nv-main {flex:1;min-width:0;padding:0 34px 25px}
.nv-topbar {min-height:91px;display:flex;align-items:center;justify-content:space-between;gap:15px;border-bottom:1px solid rgba(123,169,218,.13);margin-bottom:29px}
.nv-top-title {display:flex;align-items:center;gap:12px}
.nv-top-title h2 {margin:3px 0 0;color:#f1f7ff;font:800 20px 'Manrope',sans-serif}
.nv-eyebrow {color:#58c9f2;font-size:9px;font-weight:800;letter-spacing:1.7px}
.nv-profile {display:flex;align-items:center;gap:11px;min-width:0}
.nv-avatar {width:39px;height:39px;flex:0 0 39px;border-radius:50%;display:grid;place-items:center;color:#b9edff;background:#123a59;border:1px solid rgba(81,192,239,.35);font-size:12px;font-weight:800}
.nv-profile-info {min-width:0}
.nv-profile-info strong {display:block;color:#e7f2ff;font-size:12px}
.nv-profile-info small {display:block;color:#7792ad;font-size:10px;margin-top:3px;overflow-wrap:anywhere}
.nv-logout {border:1px solid rgba(137,165,195,.2);border-radius:9px;background:transparent;color:#9eb4ca;display:flex;align-items:center;gap:7px;padding:9px 12px;cursor:pointer;font:600 11px 'DM Sans',sans-serif}
.nv-logout:hover {color:#ff9d9d;border-color:rgba(255,120,120,.4)}
.nv-welcome {
  position:relative;overflow:hidden;padding:34px;border-radius:19px;
  background:radial-gradient(ellipse at 85% 20%,rgba(23,155,222,.27),transparent 43%),linear-gradient(115deg,#102c49,#0c2037 65%,#102c47);
  border:1px solid rgba(80,173,225,.22);margin-bottom:20px
}
.nv-welcome:after {content:"";position:absolute;width:230px;height:230px;right:-70px;bottom:-140px;border:1px solid rgba(93,204,248,.2);border-radius:50%;box-shadow:0 0 0 22px rgba(93,204,248,.025),0 0 0 45px rgba(93,204,248,.025);pointer-events:none}
.nv-welcome-label {color:#64d6ff;font-size:10px;font-weight:800;letter-spacing:1.8px}
.nv-welcome h1 {max-width:620px;margin:13px 0 10px;color:#f4f9ff;font:800 clamp(24px,3vw,34px) 'Manrope',sans-serif;line-height:1.2}
.nv-welcome p {max-width:590px;margin:0;color:#a3bdd5;font-size:13px;line-height:1.7}
.nv-welcome-user {display:inline-flex;align-items:center;gap:7px;margin-top:20px;padding:8px 11px;border-radius:8px;background:rgba(73,176,224,.12);color:#bdeaff;font-size:11px}
.nv-section-heading {display:flex;justify-content:space-between;align-items:center;gap:12px;margin:27px 0 14px}
.nv-section-heading h3 {margin:0;color:#eaf4ff;font:700 15px 'Manrope',sans-serif}
.nv-section-heading span {color:#6f8ca8;font-size:10px}
.nv-metrics-grid {display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:25px}
.nv-metric-card {min-width:0;padding:17px 15px;border:1px solid rgba(117,163,204,.16);border-radius:14px;background:linear-gradient(145deg,#10243a,#0c1b2d)}
.nv-metric-top {display:flex;align-items:center;justify-content:space-between;gap:8px}
.nv-metric-icon {width:35px;height:35px;display:grid;place-items:center;border-radius:10px;background:rgba(43,159,224,.14);color:#61cfff}
.nv-metric-value {margin:16px 0 5px;color:#f1f8ff;font:800 27px 'Manrope',sans-serif}
.nv-metric-label {color:#b9cde0;font-size:11px;font-weight:700;line-height:1.4}
.nv-metric-caption {margin-top:5px;color:#718ba5;font-size:9px;line-height:1.4}
.nv-analytics-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:stretch}
.nv-analytics-chart {min-width:0;padding:23px;border:1px solid rgba(117,163,204,.17);border-radius:17px;background:linear-gradient(145deg,#10243a,#0b1a2b);margin-top:16px;box-shadow:0 12px 30px rgba(0,0,0,.12)}
.nv-chart-heading {display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:9px}
.nv-chart-kicker {display:block;color:#5ccdf5;font-size:8px;font-weight:800;letter-spacing:1.5px;margin-bottom:6px}
.nv-chart-total {padding:6px 9px;border:1px solid rgba(94,190,233,.18);border-radius:20px;color:#9fc9e2;font-size:9px;white-space:nowrap}
.nv-analytics-chart h3 {margin:0 0 6px;color:#e6f2ff;font:700 14px 'Manrope',sans-serif}
.nv-analytics-chart>p {margin:0 0 18px;color:#829bb5;font-size:10px;line-height:1.5}
.nv-status-row {display:grid;grid-template-columns:minmax(105px,150px) 1fr 35px;align-items:center;gap:12px;margin:13px 0}
.nv-status-name {color:#b9cde0;font-size:11px}
.nv-status-track {height:9px;border-radius:20px;background:#172d43;overflow:hidden}
.nv-status-fill {height:100%;border-radius:20px;min-width:0}
.nv-status-count {color:#e8f4ff;text-align:right;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums}
.nv-analytics-empty {padding:15px;border:1px dashed rgba(117,163,204,.2);border-radius:10px;color:#829bb5;font-size:11px}
@media(max-width:520px) {.nv-status-row {grid-template-columns:95px 1fr 25px;gap:8px}.nv-status-name {font-size:10px}}
.nv-metrics-loading {display:flex;align-items:center;gap:9px;color:#82a5c4;font-size:11px;margin:0 0 18px}
.nv-metrics-error {padding:12px 14px;border:1px solid rgba(225,76,76,.25);border-radius:10px;background:rgba(225,76,76,.1);color:#ffb2b2;font-size:11px;margin-bottom:16px}
.nv-metrics-info {padding:12px 14px;border:1px solid rgba(79,171,222,.17);border-radius:10px;background:rgba(28,103,153,.1);color:#9bbbd4;font-size:11px;margin-bottom:16px}
.nv-quick-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:25px}
.nv-quick {
  display:flex;align-items:center;gap:12px;text-align:left;padding:15px;
  border:1px solid rgba(117,163,204,.16);border-radius:13px;
  background:#0c1c2e;color:#e8f4ff;cursor:pointer;transition:.2s
}
.nv-quick:hover {border-color:rgba(68,194,244,.48);background:#10263d;transform:translateY(-2px)}
.nv-quick-icon {width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border-radius:10px;background:rgba(43,159,224,.14);color:#61cfff}
.nv-quick strong {display:block;font-size:11px}
.nv-quick small {display:block;margin-top:4px;color:#829bb5;font-size:10px}
.nv-quick-arrow {margin-left:auto;color:#58cafa}
.nv-module-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}
.nv-management-shortcuts {margin-bottom:8px;grid-template-columns:repeat(4,minmax(0,1fr))}
.nv-management-shortcuts .nv-quick {min-height:75px;padding:16px 18px;background:linear-gradient(120deg,#102943,#0c1e31);box-shadow:0 8px 22px rgba(0,0,0,.1)}
.nv-management-shortcuts .nv-quick strong {font-size:12px}
.nv-management-shortcuts .nv-quick small {font-size:10px}
.nv-quick-heading {margin-top:27px}
.nv-management-shortcuts .nv-quick:hover {transform:translateY(-2px);border-color:rgba(75,197,242,.45);box-shadow:0 12px 26px rgba(0,0,0,.16)}

.nv-module-card {min-height:205px;padding:21px;border:1px solid rgba(117,163,204,.16);border-radius:15px;background:linear-gradient(145deg,#10243a,#0c1b2d);color:#eaf4ff;text-align:left;cursor:pointer;transition:.2s}
.nv-module-card:hover {transform:translateY(-3px);border-color:rgba(68,194,244,.5);background:linear-gradient(145deg,#142e49,#10243a)}
.nv-module-icon {width:43px;height:43px;display:grid;place-items:center;border-radius:12px;margin-bottom:17px}
.nv-module-icon.blue {color:#61cfff;background:rgba(43,159,224,.15)}
.nv-module-icon.cyan {color:#5be3e2;background:rgba(43,204,196,.13)}
.nv-module-icon.violet {color:#b8a2ff;background:rgba(145,112,242,.14)}
.nv-module-icon.orange {color:#ffbd75;background:rgba(237,151,70,.13)}
.nv-module-card h4 {margin:0 0 8px;color:#e9f5ff;font-size:13px;font-weight:800;letter-spacing:.3px}
.nv-module-card p {min-height:39px;margin:0;color:#829bb5;font-size:11px;line-height:1.6}
.nv-module-link {display:flex;align-items:center;gap:7px;margin-top:17px;color:#59cafa;font-size:10px;font-weight:800}
.nv-bottom-grid {display:grid;grid-template-columns:1.2fr .8fr;gap:15px;margin-top:20px}
.nv-panel {padding:20px;border:1px solid rgba(117,163,204,.15);border-radius:15px;background:#0c1c2e}
.nv-panel h3 {display:flex;align-items:center;gap:9px;margin:0 0 10px;color:#e6f2ff;font:700 13px 'Manrope',sans-serif}
.nv-panel p {margin:0;color:#829bb5;font-size:11px;line-height:1.6}
.nv-test-button {display:inline-flex;align-items:center;justify-content:center;gap:8px;margin-top:15px;padding:10px 15px;border:0;border-radius:9px;color:#061626;background:linear-gradient(100deg,#64d8fa,#2aabe7);cursor:pointer;font:800 11px 'DM Sans',sans-serif}
.nv-test-button:disabled {opacity:.6;cursor:wait}
.nv-result {margin-top:13px;padding:11px;border-radius:9px;font-size:11px}
.nv-result.success {color:#8af0c1;background:rgba(37,178,119,.12);border:1px solid rgba(37,178,119,.22)}
.nv-result.error {color:#ffaaaa;background:rgba(225,76,76,.12);border:1px solid rgba(225,76,76,.22)}
.nv-result p {margin-top:5px;color:inherit}
.nv-feature-row {display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid rgba(117,163,204,.1)}
.nv-feature-row:last-child {border-bottom:0}
.nv-feature-row>span {color:#55c9f4}
.nv-feature-row strong {display:block;color:#c9d9e9;font-size:11px}
.nv-feature-row small {display:block;color:#718ba5;font-size:10px;margin-top:3px}
.nv-module-header {padding:21px 23px;border:1px solid rgba(117,163,204,.15);border-radius:14px;background:#0d2034;margin-bottom:19px}
.nv-module-header h3 {margin:0 0 7px;color:#e8f4ff;font:700 16px 'Manrope',sans-serif}
.nv-module-header p {margin:0;color:#819bb5;font-size:12px;line-height:1.6}
.nv-connect-tabs {display:flex;flex-wrap:wrap;gap:9px;margin-top:17px}
.nv-tab {display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border:1px solid rgba(117,163,204,.2);border-radius:9px;background:#10243a;color:#9db4ca;cursor:pointer;font:600 11px 'DM Sans',sans-serif}
.nv-tab.active {color:#65d4fa;border-color:rgba(65,190,239,.4);background:rgba(35,139,190,.15)}
.nv-empty {min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:25px;border:1px solid rgba(117,163,204,.15);border-radius:15px;background:#0c1c2e}
.nv-empty-icon {color:#58cafa;margin-bottom:13px}
.nv-empty h3 {margin:0 0 7px;color:#e5f2ff;font-size:16px}
.nv-empty p {max-width:420px;color:#829bb5;font-size:12px;line-height:1.6}
.nv-footer {padding:26px 0 5px;color:#536d86;text-align:center;font-size:10px}
.nv-mobile-menu {display:none;border:1px solid rgba(117,163,204,.2);background:#10243a;color:#75d7fa;border-radius:9px;padding:8px}
.nv-loading {min-height:100vh;display:grid;place-items:center;background:#07111f;color:#dceeff;font-family:'DM Sans',sans-serif}
.nv-loading-card {text-align:center}
.nv-loading-logo {width:58px;height:58px;margin:0 auto 17px;border-radius:17px}
.nv-loading h2 {margin:0;font:800 23px 'Manrope',sans-serif;letter-spacing:2px}
.nv-loading p {color:#829bb5;font-size:12px}
@media(max-width:1250px) {
  .nv-metrics-grid {grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:1100px) {
  .nv-module-grid {grid-template-columns:repeat(2,minmax(0,1fr))}
  .nv-analytics-grid {grid-template-columns:1fr}
}
@media(max-width:760px) {
  .nv-app {display:block}
  .nv-sidebar {display:none;width:100%;min-width:0;min-height:auto;padding:17px}
  .nv-sidebar.mobile-open {display:flex}
  .nv-sidebar-bottom {display:none}
  .nv-main {padding:0 15px 20px}
  .nv-topbar {min-height:76px;margin-bottom:18px}
  .nv-mobile-menu {display:grid;place-items:center}
  .nv-top-title h2 {font-size:16px}
  .nv-profile-info {display:none}
  .nv-logout {padding:9px;font-size:0}
  .nv-logout svg {width:17px;height:17px}
  .nv-welcome {padding:24px 20px}
  .nv-quick-grid,.nv-module-grid,.nv-bottom-grid {grid-template-columns:1fr}
  .nv-metrics-grid {grid-template-columns:repeat(2,minmax(0,1fr))}
  .nv-module-card {min-height:175px}
}
@media(max-width:390px) {
  .nv-metrics-grid {grid-template-columns:1fr 1fr;gap:8px}
  .nv-metric-card {padding:13px 11px}
  .nv-metric-value {font-size:23px}
  .nv-metric-label {font-size:10px}
}
/* Navegação horizontal no desktop */
/* Acabamento visual da área de gestão e do Analytics */
.nv-management-hero {
  min-height:250px;display:flex;flex-direction:column;justify-content:center;
  padding:42px clamp(25px,4vw,52px);
  background:
    radial-gradient(circle at 82% 42%,rgba(39,188,237,.23),transparent 27%),
    radial-gradient(circle at 96% 10%,rgba(31,119,197,.18),transparent 30%),
    linear-gradient(112deg,#102e4d 0%,#0b2037 58%,#102c49 100%);
}
.nv-management-hero h1 {max-width:720px;font-size:clamp(27px,3.5vw,39px)}
.nv-management-hero p {max-width:650px;font-size:14px}
.nv-management-hero .nv-welcome-label {display:inline-flex;align-items:center;gap:8px}
.nv-analytics-hero {
  min-height:205px;padding:32px clamp(22px,3vw,38px);
  background:
    radial-gradient(circle at 88% 48%,rgba(35,206,204,.2),transparent 25%),
    linear-gradient(115deg,#102d49,#0b2037 68%,#103347);
}
.nv-analytics-hero h1 {font-size:clamp(25px,3vw,34px)}
.nv-analytics-hero .nv-welcome-label {letter-spacing:1.5px}
.nv-module-card {
  position:relative;overflow:hidden;min-height:218px;padding:23px;
  background:linear-gradient(145deg,rgba(19,44,69,.98),rgba(10,27,45,.98));
  box-shadow:0 10px 28px rgba(0,0,0,.12);
}
.nv-module-card:after {
  content:"";position:absolute;width:125px;height:125px;right:-55px;top:-55px;
  border:1px solid rgba(87,201,242,.12);border-radius:50%;
  box-shadow:0 0 0 16px rgba(87,201,242,.025),0 0 0 34px rgba(87,201,242,.02);
  pointer-events:none;
}
.nv-module-icon {width:47px;height:47px}
.nv-module-card h4 {font-size:14px;letter-spacing:.45px}
.nv-module-card p {font-size:12px;line-height:1.65}
.nv-module-link {font-size:11px}
.nv-metric-card {
  position:relative;overflow:hidden;padding:19px 17px;
  background:linear-gradient(145deg,#122b45,#0b1c2e);
  box-shadow:0 9px 25px rgba(0,0,0,.12);
}
.nv-metric-card:after {
  content:"";position:absolute;width:78px;height:78px;right:-36px;top:-36px;
  border-radius:50%;background:rgba(67,190,235,.055);
}
.nv-metric-value {font-size:30px}
.nv-analytics-chart {
  padding:24px;background:linear-gradient(145deg,#10253b,#0b1b2c);
  box-shadow:0 10px 28px rgba(0,0,0,.1);
}
.nv-analytics-chart h3 {font-size:16px}
.nv-analytics-chart>p {font-size:11px;max-width:780px}
.nv-status-row {margin:17px 0;grid-template-columns:minmax(120px,170px) 1fr 38px}
.nv-status-track {height:11px;background:#1a344d}
.nv-monthly-chart {margin-top:16px}
.nv-month-bars {height:190px;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(10px,3vw,30px);align-items:end;padding:14px 4px 0}
.nv-month-column {height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;min-width:0}
.nv-month-column strong {color:#dceeff;font-size:11px;font-variant-numeric:tabular-nums}
.nv-month-bar-track {height:125px;width:min(100%,42px);display:flex;align-items:flex-end;overflow:hidden;border-radius:8px 8px 3px 3px;background:#172f47}
.nv-month-bar {width:100%;min-height:4px;border-radius:7px 7px 2px 2px;background:linear-gradient(180deg,#62dcff,#168ed1);box-shadow:0 0 18px rgba(48,181,231,.16);transition:height .3s}
.nv-month-column span {color:#8ea9c3;font-size:10px;text-transform:uppercase}
@media(max-width:760px) {.nv-month-bars {height:160px;gap:10px}.nv-month-bar-track {height:105px;width:min(100%,34px)}}

.nv-panel {box-shadow:0 8px 22px rgba(0,0,0,.08)}
.nv-section-heading {margin-top:31px}
@media(max-width:760px) {
  .nv-management-hero {min-height:220px;padding:26px 21px}
  .nv-management-hero h1 {font-size:27px}
  .nv-management-hero p {font-size:12px}
  .nv-analytics-hero {min-height:190px;padding:25px 20px}
  .nv-module-card {min-height:190px;padding:19px}
  .nv-status-row {grid-template-columns:100px 1fr 28px}
}

@media(min-width:761px) {
  .nv-app {display:block}
  .nv-sidebar {
    width:100%;min-width:0;min-height:0;height:auto;
    padding:13px clamp(16px,3vw,38px);
    flex-direction:row;flex-wrap:wrap;align-items:center;
    gap:5px 9px;border-right:0;border-bottom:1px solid rgba(123,169,218,.16);
  }
  .nv-brand {
    padding:0 20px 0 0;margin:0 7px 0 0;
    border:0;border-right:1px solid rgba(123,169,218,.18);
  }
  .nv-brand-symbol {width:34px;height:34px;border-radius:10px}
  .nv-brand h1 {font-size:22px}
  .nv-brand p {display:none}
  .nv-menu-label,.nv-sidebar-bottom {display:none}
  .nv-nav {
    width:auto;flex:0 0 auto;white-space:nowrap;
    padding:11px 12px;margin:0;gap:8px;font-size:11px;
  }
  .nv-nav.active {box-shadow:inset 0 -2px #35c5f4}
  .nv-main {padding:0 clamp(18px,3vw,42px) 28px}
}
@media(min-width:761px) and (max-width:1050px) {
  .nv-sidebar {gap:7px;padding:12px 16px}
  .nv-brand {width:100%;border:0;padding:0 0 5px}
  .nv-nav {padding:9px 10px;font-size:10px}
}

/* Refinamento visual da experiência de gestão */
.nv-management-hero {
  isolation:isolate;min-height:270px;padding:46px clamp(28px,5vw,64px);
  border-radius:22px;
  background:
    linear-gradient(rgba(83,180,225,.035) 1px,transparent 1px),
    linear-gradient(90deg,rgba(83,180,225,.035) 1px,transparent 1px),
    radial-gradient(circle at 83% 48%,rgba(42,192,239,.22),transparent 24%),
    radial-gradient(circle at 95% 8%,rgba(37,117,194,.18),transparent 30%),
    linear-gradient(112deg,#102e4d 0%,#0b2037 58%,#102c49 100%);
  background-size:34px 34px,34px 34px,auto,auto,auto;
  box-shadow:0 20px 48px rgba(0,0,0,.17);
}
.nv-management-hero:before {
  content:"";position:absolute;z-index:-1;width:210px;height:210px;right:8%;top:50%;
  transform:translateY(-50%);border-radius:50%;
  border:1px solid rgba(91,211,248,.22);
  box-shadow:0 0 0 18px rgba(91,211,248,.035),0 0 0 38px rgba(91,211,248,.025),inset 0 0 45px rgba(57,181,231,.08);
  pointer-events:none;
}
.nv-management-hero:after {
  width:112px;height:112px;right:calc(8% + 49px);bottom:calc(50% - 56px);
  border:1px solid rgba(101,220,255,.28);border-radius:28px;
  box-shadow:0 0 30px rgba(51,187,233,.12);
}
.nv-management-hero h1 {max-width:690px;letter-spacing:-.8px}
.nv-management-hero p {max-width:620px}
.nv-management-hero .nv-welcome-user {
  border:1px solid rgba(101,213,248,.17);
  background:rgba(53,156,205,.13);backdrop-filter:blur(8px)
}
.nv-quick-heading {margin-top:32px}
.nv-management-shortcuts .nv-quick {
  min-height:82px;border-radius:15px;
  background:linear-gradient(135deg,#112a43,#0c1e31);
}
.nv-management-shortcuts .nv-quick-icon {
  width:42px;height:42px;flex-basis:42px;border:1px solid rgba(86,196,239,.12)
}
.nv-module-grid {grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:17px}
.nv-module-card {
  min-height:205px;border-radius:18px;padding:24px;
  border-color:rgba(117,163,204,.19);
  box-shadow:0 13px 32px rgba(0,0,0,.13);
}
.nv-module-card:focus-visible,.nv-quick:focus-visible,.nv-nav:focus-visible {
  outline:2px solid #5bd2fa;outline-offset:3px
}
.nv-module-card h4 {letter-spacing:.6px}
.nv-module-card p {max-width:270px}
.nv-topbar {backdrop-filter:blur(12px)}
.nv-analytics-hero {border-radius:20px;box-shadow:0 18px 40px rgba(0,0,0,.14)}
.nv-analytics-grid .nv-analytics-chart {margin-top:0}
.nv-monthly-chart {margin-top:17px}
.nv-panel {border-radius:16px}
@media(max-width:760px) {
  .nv-management-hero {min-height:230px;padding:29px 22px}
  .nv-management-hero:before {width:135px;height:135px;right:-38px;top:26%}
  .nv-management-hero:after {width:65px;height:65px;right:0;bottom:30%}
  .nv-management-hero h1,.nv-management-hero p {position:relative;z-index:1}
  .nv-management-shortcuts {grid-template-columns:1fr 1fr}
  .nv-management-shortcuts .nv-quick {min-height:76px;padding:12px}
  .nv-module-grid {grid-template-columns:1fr}
}
@media(max-width:390px) {
  .nv-management-shortcuts {grid-template-columns:1fr}
}

.nv-chart-drill {grid-template-columns:minmax(105px,150px) 1fr 35px 14px;width:100%;padding:0;border:0;background:transparent;color:inherit;text-align:left;cursor:pointer;transition:.18s}
.nv-chart-drill:hover {filter:brightness(1.18);transform:translateX(3px)}
.nv-drill-arrow {color:#55c9f4;opacity:.55}
.nv-month-drill {border:0;background:transparent;color:inherit;cursor:pointer;padding:0;transition:.18s}
.nv-month-drill:hover {transform:translateY(-4px);filter:brightness(1.2)}
.nv-drill-panel {margin-top:18px;border-color:rgba(73,192,235,.3)}
.nv-drill-close {display:inline-flex;align-items:center;gap:7px;padding:8px 11px;border:1px solid rgba(117,163,204,.2);border-radius:9px;background:#10243a;color:#a9c7df;cursor:pointer;font-size:10px}
.nv-drill-list {display:grid;gap:8px}
.nv-drill-item {padding:13px 14px;border:1px solid rgba(117,163,204,.13);border-radius:11px;background:rgba(7,17,31,.35)}
.nv-drill-item-main {display:flex;justify-content:space-between;gap:12px;align-items:center}
.nv-drill-item-main strong {color:#e5f3ff;font-size:12px}
.nv-drill-item-main span,.nv-drill-status {color:#83a3bf;font-size:10px;white-space:nowrap}
.nv-drill-status {padding:5px 8px;border-radius:20px;background:rgba(69,160,208,.12);color:#8bd9f7}
.nv-drill-item p {margin:8px 0 0;color:#819bb5;font-size:10px;line-height:1.5}
@media(max-width:520px) {.nv-chart-drill {grid-template-columns:95px 1fr 25px 12px}}
@media(max-width:560px) {.nv-drill-item-main {align-items:flex-start;flex-direction:column;gap:4px}.nv-drill-close {font-size:0}.nv-drill-close svg {width:16px;height:16px}}

.nv-donut-card {min-height:300px}
.nv-donut-layout {display:grid;grid-template-columns: minmax(135px, .85fr) minmax(0,1.15fr);align-items:center;gap:18px;padding:8px 0 2px}
.nv-donut-wrap {width:100%;max-width:190px;aspect-ratio:1;position:relative;margin:auto}
.nv-donut-wrap svg {width:100%;height:100%;overflow:visible}
.nv-donut-segment {transition:stroke-dasharray .25s ease,stroke-dashoffset .25s ease;cursor:pointer}
.nv-donut-center {position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}
.nv-donut-center strong {font:800 27px 'Manrope',sans-serif;color:#f1f8ff}
.nv-donut-center span {font-size:9px;color:#819bb5;letter-spacing:.7px;text-transform:uppercase}
.nv-donut-legend {display:grid;gap:4px;min-width:0}
.nv-legend-row {display:grid;grid-template-columns:9px minmax(0,1fr) auto 13px;align-items:center;gap:8px;width:100%;padding:8px 7px;border:1px solid transparent;border-radius:8px;background:transparent;color:#b9cde0;text-align:left;cursor:pointer;transition:.18s}
.nv-legend-row:hover {background:rgba(54,160,211,.1);border-color:rgba(75,185,231,.2)}
.nv-legend-dot {width:8px;height:8px;border-radius:50%}
.nv-legend-label {font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nv-legend-row strong {font-size:11px;color:#f0f7ff;font-variant-numeric:tabular-nums}
.nv-legend-row svg {color:#56c9f2;opacity:.7}
.nv-analytics-search {display:flex;align-items:center;gap:9px;margin:8px 0 13px;padding:10px 12px;border:1px solid rgba(117,163,204,.2);border-radius:10px;background:#091a2b;color:#75b8d7}
.nv-analytics-search input {flex:1;min-width:0;border:0;outline:0;background:transparent;color:#e8f4ff;font:500 11px 'DM Sans',sans-serif}
.nv-analytics-search input::placeholder {color:#68839e}
.nv-analytics-search span {font-size:9px;color:#7792ad;white-space:nowrap}
.nv-compact-record {padding:0;overflow:hidden}
.nv-compact-record-button {display:grid;grid-template-columns:minmax(0,1fr) auto auto 16px;align-items:center;gap:12px;width:100%;padding:12px 13px;border:0;background:transparent;color:inherit;text-align:left;cursor:pointer}
.nv-compact-record-button:hover {background:rgba(47,145,196,.08)}
.nv-compact-record-title {display:grid;gap:4px;min-width:0}
.nv-compact-record-title strong {font-size:11px;color:#e5f3ff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nv-compact-record-title small {font-size:9px;color:#819bb5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nv-compact-date {font-size:9px;color:#819bb5;white-space:nowrap}
.nv-compact-record-button>svg {color:#68cbed;transition:transform .18s}
.nv-compact-record-button>svg.nv-chevron-open {transform:rotate(90deg)}
.nv-compact-details {display:grid;gap:7px;padding:0 13px 13px 13px;color:#91abc3;font-size:10px;line-height:1.5}
.nv-compact-details b {color:#c7dced}
.nv-compact-details p {margin:0;padding-top:5px;border-top:1px solid rgba(117,163,204,.12)}
@media(max-width:760px) {.nv-donut-layout {grid-template-columns: minmax(110px,.8fr) minmax(0,1.2fr);gap:8px}.nv-donut-wrap {max-width:155px}.nv-compact-record-button {grid-template-columns:minmax(0,1fr) auto 14px}.nv-compact-date {display:none}}
@media(max-width:480px) {.nv-donut-layout {grid-template-columns:1fr}.nv-donut-wrap {max-width:160px}.nv-donut-legend {grid-template-columns:repeat(2,minmax(0,1fr))}.nv-legend-row {gap:5px;padding:7px 4px}.nv-legend-label {font-size:9px}}

`;

export default function App() {
  const [activeModule, setActiveModule] = useState<string | null>(null);
  const [activeConnectPage, setActiveConnectPage] = useState("clientes");
  const [session, setSession] = useState<Session | null>(null);
  const [verificando, setVerificando] = useState(true);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [verificandoAdmin, setVerificandoAdmin] = useState(true);
  const [companyRole, setCompanyRole] = useState<CompanyRole | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [tecnico, setTecnico] = useState<TechnicianProfile | null>(null);
  const [verificandoPerfil, setVerificandoPerfil] = useState(true);
  const [modoDefinirSenha] = useState(conviteNaUrl);
  const [testando, setTestando] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mostrarPerfil, setMostrarPerfil] = useState(false);

  const [metrics, setMetrics] = useState<DashboardMetrics>(emptyMetrics);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [orderStatusSummary, setOrderStatusSummary] = useState<
    { label: string; count: number; color: string }[]
  >([]);
  const [orderTypeSummary, setOrderTypeSummary] = useState<
    { label: string; count: number; color: string }[]
  >([]);
  const [monthlyOrderSummary, setMonthlyOrderSummary] = useState<
    { label: string; count: number }[]
  >([]);
  const [analyticsOrders, setAnalyticsOrders] = useState<Array<{
    id: string; title: string | null; status: string | null; type: string | null;
    created_at: string | null; description: string | null;
    client_id: string | null; elevator_id: string | null;
  }>>([]);
  const [analyticsClients, setAnalyticsClients] = useState<Array<{
    id: string; name: string; client_type: string | null; document: string | null;
  }>>([]);
  const [analyticsElevators, setAnalyticsElevators] = useState<Array<{
    id: string; client_id: string; identification: string; elevator_type: string | null;
    manufacturer: string | null; model: string | null; serial_number: string | null; status: string | null;
  }>>([]);
  const [analyticsFilter, setAnalyticsFilter] = useState<{
    kind: "status" | "type" | "month"; value: string; label: string;
  } | null>(null);
  const [analyticsSearch, setAnalyticsSearch] = useState("");
  const [analyticsExpandedOrder, setAnalyticsExpandedOrder] = useState<string | null>(null);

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
    companyRole === "administrator" || companyRole === "supervisor";

  const visibleModules = [
    ...modules,
    ...(isGestor ? [managementAlertsModule, aiModule] : []),
    ...(isPlatformAdmin
      ? [{
          id: "admin",
          name: "ELEVGUARD ADMIN",
          description: "Administração geral da plataforma e cadastro de empresas.",
          icon: ShieldCheck,
          color: "blue"
        }]
      : [])
  ];

  const selected = visibleModules.find(module => module.id === activeModule);
  const SelectedIcon = selected?.icon || ClipboardList;

  useEffect(() => {
    if (!database) {
      setVerificando(false);
      setVerificandoAdmin(false);
      setVerificandoPerfil(false);
      return;
    }

    let ativo = true;

    const { data: { subscription } } =
      database.auth.onAuthStateChange((_event, novaSessao) => {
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
        if (ativo) setIsPlatformAdmin(Boolean(data));
      } catch {
        if (ativo) setIsPlatformAdmin(false);
      } finally {
        if (ativo) setVerificandoAdmin(false);
      }
    }

    void verificarAdministrador();
    return () => { ativo = false; };
  }, [session?.user.id]);

  useEffect(() => {
    let ativo = true;

    async function verificarPerfil() {
      if (!database || !session) {
        setCompanyRole(null);
        setCompanyId(null);
        setTecnico(null);
        setVerificandoPerfil(false);
        return;
      }

      setVerificandoPerfil(true);
      setCompanyRole(null);
      setCompanyId(null);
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
            setCompanyId(null);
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
            setCompanyId(membro.company_id);
            setTecnico(cadastro as TechnicianProfile);
          }
        } else if (
          membro.role === "administrator" ||
          membro.role === "supervisor"
        ) {
          if (ativo) {
            setCompanyRole(membro.role);
            setCompanyId(membro.company_id);
            setTecnico(null);
          }
        } else if (ativo) {
          setCompanyRole(null);
          setCompanyId(null);
          setTecnico(null);
        }
      } catch (error) {
        if (ativo) {
          setCompanyRole(null);
          setCompanyId(null);
          setTecnico(null);
          console.error(error);
        }
      } finally {
        if (ativo) setVerificandoPerfil(false);
      }
    }

    void verificarPerfil();
    return () => { ativo = false; };
  }, [session?.user.id]);

  useEffect(() => {
    if (
      !session ||
      !companyId ||
      !isGestor ||
      activeModule !== "dashboard" && activeModule !== "analytics" ||
      !database
    ) {
      setMetrics(emptyMetrics);
      setOrderStatusSummary([]);
      setOrderTypeSummary([]);
      setMonthlyOrderSummary([]);
      setAnalyticsOrders([]);
      setAnalyticsClients([]);
      setAnalyticsElevators([]);
      setAnalyticsFilter(null);
      setMetricsError(null);
      setLoadingMetrics(false);
      return;
    }

    let ativo = true;

    async function carregarIndicadores() {
      setLoadingMetrics(true);
      setMetricsError(null);

      try {
        const [
          elevadoresResult,
          ordensResult,
          preventivasResult,
          pecasResult,
          clientesResult
        ] = await Promise.all([
          database!
            .from("elevators")
            .select("id, client_id, identification, elevator_type, manufacturer, model, serial_number, status", { count: "exact" })
            .eq("company_id", companyId),

          database!
            .from("maintenance_orders")
            .select("id, title, description, status, type, departure_at, created_at, client_id, elevator_id")
            .eq("company_id", companyId),

          database!
            .from("maintenance_plan_items")
            .select("status, scheduled_date, scheduled_time, departure_at")
            .eq("company_id", companyId),

          database!
            .from("maintenance_order_parts")
            .select("id", { count: "exact", head: true })
            .eq("company_id", companyId),

          database!
            .from("clients")
            .select("id, name, client_type, document")
            .eq("company_id", companyId)
            .order("name"),

        ]);

        if (elevadoresResult.error) throw elevadoresResult.error;
        if (ordensResult.error) throw ordensResult.error;
        if (preventivasResult.error) throw preventivasResult.error;
        if (pecasResult.error) throw pecasResult.error;
        if (clientesResult.error) throw clientesResult.error;

        const ordens = ordensResult.data || [];
        const statusLabels: Record<string, string> = {
          pending: "Pendente",
          scheduled: "Agendada",
          in_progress: "Em andamento",
          completed: "Concluída",
          cancelled: "Cancelada",
          awaiting_approval: "Aguardando aprovação"
        };
        const statusColors: Record<string, string> = {
          pending: "#f5bd68",
          scheduled: "#61cfff",
          in_progress: "#a995ff",
          completed: "#59d6a5",
          cancelled: "#f18484",
          awaiting_approval: "#e5a4f4"
        };
        const statusCounts = ordens.reduce<Record<string, number>>((acc, ordem) => {
          const status = String(ordem.status || "pending").toLowerCase();
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        }, {});
        const statusSummary = Object.entries(statusCounts)
          .map(([status, count]) => ({
            label: statusLabels[status] || status.replace(/_/g, " "),
            count,
            color: statusColors[status] || "#7e9bb8"
          }))
          .sort((a, b) => b.count - a.count);
        const typeLabels: Record<string, string> = {
          corrective: "Corretiva", preventive: "Preventiva",
          part_replacement: "Troca de peças", inspection: "Inspeção", other: "Outros"
        };
        const typeColors: Record<string, string> = {
          corrective: "#61cfff", preventive: "#59d6a5",
          part_replacement: "#b8a2ff", inspection: "#f5bd68", other: "#7e9bb8"
        };
        const typeCounts = ordens.reduce<Record<string, number>>((acc, ordem) => {
          const tipo = String(ordem.type || "other").toLowerCase();
          acc[tipo] = (acc[tipo] || 0) + 1;
          return acc;
        }, {});
        const typeSummary = Object.entries(typeCounts)
          .map(([tipo, count]) => ({
            label: typeLabels[tipo] || tipo.replace(/_/g, " "),
            count, color: typeColors[tipo] || "#7e9bb8"
          }))
          .sort((a, b) => b.count - a.count);
        const monthNames = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
        const now = new Date();
        const months = Array.from({ length: 6 }, (_, index) => {
          const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
          return { key: date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0"), label: monthNames[date.getMonth()], count: 0 };
        });
        ordens.forEach(ordem => {
          if (!ordem.created_at) return;
          const date = new Date(ordem.created_at);
          const key = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
          const month = months.find(item => item.key === key);
          if (month) month.count += 1;
        });
        const monthlySummary = months.map(({ label, count }) => ({ label, count }));
        const preventivas = preventivasResult.data || [];

        const openCalls = ordens.filter(ordem => {
          const status = String(ordem.status || "").toLowerCase();
          const tipo = String(ordem.type || "").toLowerCase();

          return (
            tipo !== "preventive" &&
            status !== "completed" &&
            status !== "cancelled" &&
            !ordem.departure_at
          );
        }).length;

        const scheduledPreventive = preventivas.filter(item => {
          const status = String(item.status || "").toLowerCase();

          return (
            status === "scheduled" &&
            Boolean(item.scheduled_date) &&
            Boolean(item.scheduled_time)
          );
        }).length;

        const completedOrders = ordens.filter(ordem => {
          const status = String(ordem.status || "").toLowerCase();

          return Boolean(ordem.departure_at) || status === "completed";
        }).length;

        const completedPreventives = preventivas.filter(item => {
          const status = String(item.status || "").toLowerCase();

          return Boolean(item.departure_at) || status === "completed";
        }).length;

        if (ativo) {
          setOrderTypeSummary(typeSummary);
          setMonthlyOrderSummary(monthlySummary);
          setAnalyticsOrders(ordens as Array<{ id: string; title: string | null; status: string | null; type: string | null; created_at: string | null; description: string | null; client_id: string | null; elevator_id: string | null }>);
          setAnalyticsClients((clientesResult.data || []) as Array<{ id: string; name: string; client_type: string | null; document: string | null }>);
          setAnalyticsElevators((elevadoresResult.data || []) as Array<{ id: string; client_id: string; identification: string; elevator_type: string | null; manufacturer: string | null; model: string | null; serial_number: string | null; status: string | null }>);
          setMetrics({
            elevators: elevadoresResult.count || 0,
            openCalls,
            scheduledPreventive,
            completedMaintenance:
              completedOrders + completedPreventives,
            partRequests: pecasResult.count || 0
          });
          setOrderStatusSummary(statusSummary);
        }
      } catch (error) {
        console.error("Erro ao carregar indicadores ELEVGUARD:", error);

        if (ativo) {
          setMetricsError(
            "Não foi possível carregar todos os indicadores. Verifique as permissões e a conexão com o banco de dados."
          );
        }
      } finally {
        if (ativo) setLoadingMetrics(false);
      }
    }

    void carregarIndicadores();

    return () => { ativo = false; };
  }, [session?.user.id, companyId, isGestor, activeModule]);

  useEffect(() => {
    if (
      !session ||
      verificandoPerfil ||
      companyRole === "technician" ||
      companyRole === "client"
    ) return;

    const chave = `nivora_active_module_${session.user.id}`;
    // A tela inicial dos gestores é sempre a ELEVGUARD GESTÃO.
    sessionStorage.removeItem(chave);
    setActiveModule("dashboard");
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
    ) return;

    sessionStorage.setItem(
      `nivora_active_module_${session.user.id}`,
      activeModule
    );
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
    setCompanyId(null);
    setTecnico(null);
    setMetrics(emptyMetrics);
  }

  function concluirDefinicaoSenha() {
    window.location.replace(window.location.pathname);
  }

  function abrirModulo(id: string) {
    setActiveModule(id);
    setMobileMenuOpen(false);
  }

  function abrirClientes() {
    setActiveConnectPage("clientes");
    abrirModulo("connect");
  }

  function abrirElevadores() {
    setActiveConnectPage("elevadores");
    abrirModulo("connect");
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
            <h2>ELEVGUARD</h2>
            <p>{mensagem}</p>
          </div>
        </main>
      </>
    );
  }

  if (modoDefinirSenha) {
    if (verificando) return telaCarregamento("Validando convite...");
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

  if (!session) return <Login />;

  if (companyRole === "client") {
    return <PainelCliente session={session} onSair={sair} />;
  }

  if (companyRole === "technician") {
    const manutencaoId = new URLSearchParams(window.location.search).get("manutencao");
    if (manutencaoId && tecnico) {
      return <DetalheManutencao session={session} companyId={tecnico.company_id} tecnico={tecnico} visitaId={manutencaoId} onBack={() => { window.location.href = window.location.origin + window.location.pathname; }} />;
    }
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
              <button className="nv-test-button" onClick={() => void sair()}>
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

  const metricCards = [
    {
      label: "Elevadores cadastrados",
      value: metrics.elevators,
      caption: "Equipamentos da empresa",
      icon: Building2
    },
    {
      label: "Chamados em aberto",
      value: metrics.openCalls,
      caption: "Ordens ainda não concluídas",
      icon: PhoneCall
    },
    {
      label: "Preventivas agendadas",
      value: metrics.scheduledPreventive,
      caption: "Com data e horário definidos",
      icon: CalendarDays
    },
    {
      label: "Manutenções concluídas",
      value: metrics.completedMaintenance,
      caption: "Ordens e preventivas concluídas",
      icon: ClipboardCheck
    },
    {
      label: "Solicitações de peças",
      value: metrics.partRequests,
      caption: "Todas as solicitações registradas",
      icon: Package
    }
  ];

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
              <h1>ELEVGUARD</h1>
            </div>
            <p>A MEMÓRIA TÉCNICA DE CADA ELEVADOR</p>
          </div>

          <div className="nv-menu-label">MENU PRINCIPAL</div>

          <button
            className={`nv-nav ${activeModule === "dashboard" ? "active" : ""}`}
            onClick={() => abrirModulo("dashboard")}
          >
            <span className="nv-nav-icon"><LayoutDashboard size={19} /></span>
            ELEVGUARD GESTÃO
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
                <span className="nv-nav-icon"><Icon size={19} /></span>
                {module.name}
              </button>
            );
          })}

          <div className="nv-sidebar-bottom">
            <div className="nv-sidebar-note">
              <strong><Zap size={12} style={{ display: "inline", verticalAlign: "middle" }} /> ELEVGUARD PLATFORM</strong>
              <span>Gestão técnica, organização e histórico em um só lugar.</span>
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
                <span className="nv-eyebrow">{activeModule === "dashboard" ? "CENTRO DE CONTROLE" : "PLATAFORMA ELEVGUARD"}</span>
                <h2>{activeModule === "dashboard" ? "ELEVGUARD GESTÃO" : selected ? selected.name : "ELEVGUARD"}</h2>
                {activeModule !== "dashboard" && <button type="button" className="nv-logout" style={{marginTop:5,padding:"6px 9px"}} onClick={() => abrirModulo("dashboard")}><ArrowLeft size={14}/> Voltar à gestão</button>}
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

              <button type="button" className="nv-logout" onClick={() => setMostrarPerfil(true)} title="Editar meu perfil"><UserRound size={15}/> Perfil</button>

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
                <h3>ELEVGUARD CONNECT</h3>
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

              {activeConnectPage === "clientes" ? <Clientes /> : <Elevadores />}
            </>
          ) : activeModule === "tech" ? (
            <Tech />
          ) : activeModule === "biblioteca" ? (
            <BibliotecaTecnica />
          ) : activeModule === "ai" && isGestor ? (
            <NIVORAAssistente />
          ) : activeModule === "analytics" && isGestor ? (
            <>
              <section className="nv-welcome nv-analytics-hero">
                <span className="nv-welcome-label">INTELIGÊNCIA OPERACIONAL · ELEVGUARD ANALYTICS</span>
                <h1>Decisões melhores começam com dados confiáveis.</h1>
                <p>
                  Acompanhe a operação da empresa, identifique tendências e
                  consulte os principais indicadores de manutenção e equipamentos.
                </p>
              </section>

              <div className="nv-section-heading">
                <h3>Visão operacional</h3>
                <span>Indicadores consolidados da empresa</span>
              </div>

              {loadingMetrics && (
                <div className="nv-metrics-loading">
                  <RefreshCw size={14} />
                  Atualizando indicadores...
                </div>
              )}
              {metricsError && (
                <div className="nv-metrics-error">{metricsError}</div>
              )}

              <div className="nv-metrics-grid">
                {metricCards.map(card => {
                  const Icon = card.icon;
                  return (
                    <div className="nv-metric-card" key={card.label}>
                      <div className="nv-metric-top">
                        <span className="nv-metric-icon"><Icon size={18} /></span>
                      </div>
                      <div className="nv-metric-value">{card.value}</div>
                      <div className="nv-metric-label">{card.label}</div>
                      <div className="nv-metric-caption">{card.caption}</div>
                    </div>
                  );
                })}
              </div>

              <div className="nv-analytics-grid">
                {[
                  { title: "Ordens por situação", kicker: "ACOMPANHAMENTO", rows: orderStatusSummary, total: orderStatusSummary.reduce((sum, row) => sum + row.count, 0), description: "Selecione uma categoria para consultar os registros." , kind: "status" as const },
                  { title: "Ordens por tipo", kicker: "PERFIL DA OPERAÇÃO", rows: orderTypeSummary, total: orderTypeSummary.reduce((sum, row) => sum + row.count, 0), description: "Veja como os serviços estão distribuídos." , kind: "type" as const }
                ].map(chart => (
                  <section className="nv-analytics-chart nv-donut-card" key={chart.title}>
                    <div className="nv-chart-heading">
                      <div>
                        <span className="nv-chart-kicker">{chart.kicker}</span>
                        <h3>{chart.title}</h3>
                      </div>
                      <span className="nv-chart-total">{chart.total} registros</span>
                    </div>
                    <p>{chart.description}</p>
                    {chart.rows.length === 0 ? (
                      <div className="nv-analytics-empty">Ainda não há registros para apresentar.</div>
                    ) : (
                      <div className="nv-donut-layout">
                        <div className="nv-donut-wrap" aria-label={`${chart.total} registros`}>
                          <svg viewBox="0 0 140 140" role="img" aria-label={chart.title}>
                            <circle cx="70" cy="70" r="52" fill="none" stroke="#1a3046" strokeWidth="15" />
                            {(() => {
                              const circumference = 2 * Math.PI * 52;
                              let offset = 0;
                              return chart.rows.map(item => {
                                const length = chart.total ? (item.count / chart.total) * circumference : 0;
                                const circle = (
                                  <circle key={item.label} cx="70" cy="70" r="52" fill="none"
                                    stroke={item.color} strokeWidth="15" strokeLinecap="butt"
                                    strokeDasharray={`${length} ${circumference - length}`}
                                    strokeDashoffset={-offset}
                                    transform="rotate(-90 70 70)"
                                    className="nv-donut-segment"
                                    onClick={() => setAnalyticsFilter({
                                      kind: chart.kind,
                                      value: chart.kind === "status"
                                        ? ({ "Pendente": "pending", "Agendada": "scheduled", "Em andamento": "in_progress", "Concluída": "completed", "Cancelada": "cancelled", "Aguardando aprovação": "awaiting_approval" } as Record<string, string>)[item.label] || item.label.toLowerCase().replace(/ /g, "_")
                                        : ({ "Corretiva": "corrective", "Preventiva": "preventive", "Troca de peças": "part_replacement", "Inspeção": "inspection", "Outros": "other" } as Record<string, string>)[item.label] || item.label.toLowerCase().replace(/ /g, "_"),
                                      label: item.label
                                    })}
                                  />
                                );
                                offset += length;
                                return circle;
                              });
                            })()}
                          </svg>
                          <div className="nv-donut-center">
                            <strong>{chart.total}</strong>
                            <span>registros</span>
                          </div>
                        </div>
                        <div className="nv-donut-legend">
                          {chart.rows.map(item => (
                            <button type="button" className="nv-legend-row" key={item.label}
                              onClick={() => setAnalyticsFilter({
                                kind: chart.kind,
                                value: chart.kind === "status"
                                  ? ({ "Pendente": "pending", "Agendada": "scheduled", "Em andamento": "in_progress", "Concluída": "completed", "Cancelada": "cancelled", "Aguardando aprovação": "awaiting_approval" } as Record<string, string>)[item.label] || item.label.toLowerCase().replace(/ /g, "_")
                                  : ({ "Corretiva": "corrective", "Preventiva": "preventive", "Troca de peças": "part_replacement", "Inspeção": "inspection", "Outros": "other" } as Record<string, string>)[item.label] || item.label.toLowerCase().replace(/ /g, "_"),
                                label: item.label
                              })}>
                              <span className="nv-legend-dot" style={{ background: item.color }} />
                              <span className="nv-legend-label">{item.label}</span>
                              <strong>{item.count}</strong>
                              <ChevronRight size={13} />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                ))}
              </div>

              <section className="nv-analytics-chart nv-monthly-chart">
                <div className="nv-chart-heading">
                  <div>
                    <span className="nv-chart-kicker">EVOLUÇÃO RECENTE</span>
                    <h3>Ordens registradas nos últimos seis meses</h3>
                  </div>
                  <span className="nv-chart-total">{monthlyOrderSummary.reduce((sum, item) => sum + item.count, 0)} ordens</span>
                </div>
                <p>Quantidade de ordens abertas em cada mês, considerando a data de cadastro.</p>
                <div className="nv-month-bars">
                  {monthlyOrderSummary.map(item => {
                    const max = Math.max(1, ...monthlyOrderSummary.map(row => row.count));
                    const height = item.count === 0 ? 4 : Math.max(10, (item.count / max) * 100);
                    return (
                      <button
                        type="button"
                        className="nv-month-column nv-month-drill"
                        key={item.label}
                        onClick={() => {
                          const date = new Date();
                          const target = new Date(date.getFullYear(), date.getMonth() - (5 - monthlyOrderSummary.indexOf(item)), 1);
                          setAnalyticsFilter({ kind: "month", value: target.getFullYear() + "-" + String(target.getMonth() + 1).padStart(2, "0"), label: item.label });
                        }}
                        aria-label={`Ver ${item.count} ordens de ${item.label}`}
                      >
                        <strong>{item.count}</strong>
                        <span className="nv-month-bar-track">
                          <span className="nv-month-bar" style={{ height: `${height}%` }} />
                        </span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {analyticsFilter && (
                <section className="nv-analytics-chart nv-drill-panel">
                  <div className="nv-chart-heading">
                    <div>
                      <span className="nv-chart-kicker">DETALHAMENTO DOS DADOS</span>
                      <h3>{analyticsFilter.kind === "month" ? "Ordens de " + analyticsFilter.label : "Ordens: " + analyticsFilter.label}</h3>
                      <p>Registros que compõem o indicador selecionado.</p>
                    </div>
                    <button type="button" className="nv-drill-close" onClick={() => setAnalyticsFilter(null)}>Fechar <X size={14} /></button>
                  </div>
                  {(() => {
                    const filtered = analyticsOrders.filter(order => {
                      if (analyticsFilter.kind === "status") return String(order.status || "pending").toLowerCase() === analyticsFilter.value;
                      if (analyticsFilter.kind === "type") return String(order.type || "other").toLowerCase() === analyticsFilter.value;
                      if (!order.created_at) return false;
                      const date = new Date(order.created_at);
                      return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") === analyticsFilter.value;
                    });
                    const normalizedSearch = analyticsSearch.trim().toLocaleLowerCase("pt-BR");
                    const searchable = filtered.filter(order => {
                      const cliente = analyticsClients.find(item => item.id === order.client_id);
                      const elevador = analyticsElevators.find(item => item.id === order.elevator_id);
                      return [order.title, order.status, order.type, order.description, cliente?.name,
                        elevador?.identification, elevador?.manufacturer, elevador?.model, elevador?.serial_number]
                        .filter(Boolean).join(" ").toLocaleLowerCase("pt-BR").includes(normalizedSearch);
                    });
                    return (
                      <>
                        <label className="nv-analytics-search">
                          <Users size={15} />
                          <input value={analyticsSearch} onChange={event => setAnalyticsSearch(event.target.value)}
                            placeholder="Pesquisar cliente, elevador, ordem ou situação..." />
                          <span>{searchable.length} de {filtered.length}</span>
                        </label>
                        {searchable.length ? (
                          <div className="nv-drill-list">
                            {searchable.map(order => {
                              const cliente = analyticsClients.find(item => item.id === order.client_id);
                              const elevador = analyticsElevators.find(item => item.id === order.elevator_id);
                              const expanded = analyticsExpandedOrder === order.id;
                              return (
                                <article className={`nv-drill-item nv-compact-record ${expanded ? "expanded" : ""}`} key={order.id}>
                                  <button type="button" className="nv-compact-record-button"
                                    onClick={() => setAnalyticsExpandedOrder(expanded ? null : order.id)}>
                                    <span className="nv-compact-record-title">
                                      <strong>{order.title || "Ordem de serviço"}</strong>
                                      <small>{cliente?.name || "Cliente não vinculado"} · {elevador?.identification || "Elevador não vinculado"}</small>
                                    </span>
                                    <span className="nv-drill-status">{String(order.status || "pending").replace(/_/g, " ")}</span>
                                    <span className="nv-compact-date">{order.created_at ? new Date(order.created_at).toLocaleDateString("pt-BR") : "—"}</span>
                                    <ChevronRight size={15} className={expanded ? "nv-chevron-open" : ""} />
                                  </button>
                                  {expanded && (
                                    <div className="nv-compact-details">
                                      <span><b>Tipo:</b> {String(order.type || "Não informado").replace(/_/g, " ")}</span>
                                      <span><b>Cliente:</b> {cliente?.name || "Não vinculado"}{cliente?.client_type ? " · " + cliente.client_type : ""}</span>
                                      <span><b>Elevador:</b> {elevador ? [elevador.identification, elevador.manufacturer, elevador.model, elevador.serial_number ? "Série " + elevador.serial_number : ""].filter(Boolean).join(" · ") : "Não vinculado"}</span>
                                      {order.description && <p>{order.description}</p>}
                                    </div>
                                  )}
                                </article>
                              );
                            })}
                          </div>
                        ) : <div className="nv-analytics-empty">Nenhum registro encontrado para essa pesquisa.</div>}
                      </>
                    );
                  })()}
                </section>
              )}

              <div className="nv-bottom-grid">
                <div className="nv-panel">
                  <h3><ChartNoAxesCombined size={18} /> Leitura dos indicadores</h3>
                  <p>
                    Estes números formam a primeira camada do Analytics. Nas
                    próximas etapas, vamos acrescentar evolução mensal, comparação
                    entre períodos, reincidência de ocorrências e desempenho da equipe,
                    sempre permitindo chegar aos registros que originaram cada dado.
                  </p>
                </div>
                <div className="nv-panel">
                  <h3><ShieldCheck size={18} /> Dados da empresa</h3>
                  <p>
                    Os indicadores são consultados considerando a empresa vinculada
                    ao seu acesso. O módulo não altera ordens, cadastros ou históricos.
                  </p>
                </div>
              </div>
            </>
          ) : activeModule === "dashboard" ? (
            <>
              <section className="nv-welcome nv-management-hero">
                <span className="nv-welcome-label">ELEVGUARD GESTÃO · CENTRO DE CONTROLE</span>
                <h1>Gestão técnica com visão completa da operação.</h1>
                <p>
                  Acesse clientes, elevadores, equipes e indicadores em um só ambiente.
                  Organize a rotina, acompanhe os registros e mantenha o histórico técnico
                  de cada equipamento sob controle.
                </p>
                {isGestor && companyId && <div style={{marginTop:16}}><IdentidadeEmpresa companyId={companyId}/></div>}
              <div className="nv-welcome-user">
                  <Activity size={14} />
                  Bem-vindo(a), {primeiroNome}
                </div>
              </section>

              <div className="nv-section-heading nv-quick-heading">
                <h3>Acesso rápido</h3>
                <span>Atalhos para as rotinas principais</span>
              </div>
              <div className="nv-quick-grid nv-management-shortcuts">
                <button className="nv-quick" onClick={abrirClientes}>
                  <span className="nv-quick-icon"><Users size={19} /></span>
                  <span><strong>Clientes</strong><small>Cadastros e acessos</small></span>
                  <ArrowRight className="nv-quick-arrow" size={16} />
                </button>
                <button className="nv-quick" onClick={abrirElevadores}>
                  <span className="nv-quick-icon"><Building2 size={19} /></span>
                  <span><strong>Elevadores</strong><small>Equipamentos e histórico</small></span>
                  <ArrowRight className="nv-quick-arrow" size={16} />
                </button>
                <button className="nv-quick" onClick={() => abrirModulo("tech")}>
                  <span className="nv-quick-icon"><Wrench size={19} /></span>
                  <span><strong>Equipe técnica</strong><small>Técnicos e planejamento</small></span>
                  <ArrowRight className="nv-quick-arrow" size={16} />
                </button>
                <button className="nv-quick" onClick={() => abrirModulo("analytics")}>
                  <span className="nv-quick-icon"><ChartNoAxesCombined size={19} /></span>
                  <span><strong>Analytics</strong><small>Indicadores e tendências</small></span>
                  <ArrowRight className="nv-quick-arrow" size={16} />
                </button>
              </div>
              <div className="nv-section-heading">
                <h3>Áreas da plataforma</h3>
                <span>Explore os módulos ELEVGUARD</span>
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
                  <h3><Database size={18} /> Histórico técnico centralizado</h3>
                  <p>
                    Cada elevador reúne seus dados cadastrais, manutenções,
                    ocorrências e documentos em um histórico centralizado.
                  </p>
                </div>
                <div className="nv-panel">
                  <h3><ShieldCheck size={18} /> Acesso seguro por perfil</h3>
                  <p>
                    Cada perfil encontra uma experiência própria: gestores
                    organizam a operação, técnicos registram os atendimentos
                    e clientes acompanham seus equipamentos e documentos.
                  </p>
                </div>
              </div>
            </>          ) : (
            <div className="nv-empty">
              <div className="nv-empty-icon"><SelectedIcon size={36} /></div>
              <h3>{selected?.name || "Módulo não encontrado"}</h3>
              <p>
                {selected?.description || "Selecione uma área no menu para continuar."}
              </p>
              <span className="nv-eyebrow">MÓDULO EM DESENVOLVIMENTO</span>
            </div>
          )}

          {mostrarPerfil && session && <PerfilUsuario session={session} role={isPlatformAdmin && !companyRole ? "platform_admin" : (companyRole || "client")} companyId={companyId} onClose={() => setMostrarPerfil(false)} />}

          <footer className="nv-footer">
            ELEVGUARD © 2026 — A memória técnica de cada elevador.
          </footer>
        </section>
      </main>
    </>
  );
}
