
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { database } from "../lib/database";

import {
  PlusCircle,
  RefreshCw,
  Building2,
  Save,
  ArrowLeft,
  ClipboardList,
  History,
  CalendarDays,
  UserRound,
  FileText,
  AlertTriangle,
  Search,
  X,
  Camera,
  Image,
  Download,
  Eye,
  Trash2,
  ChevronDown
} from "lucide-react";

interface Cliente {
  id: string;
  name: string;
}

interface Elevador {
  id: string;
  client_id: string;
  identification: string;
  elevator_type: string | null;
  manufacturer: string | null;
  model: string | null;
  serial_number: string | null;
  status: string;
}

type PrioridadeOcorrencia = "P1" | "P2" | "P3" | "P4";

interface Ocorrencia {
  id: string;
  event_type: string;
  description: string;
  priority: PrioridadeOcorrencia;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
}

interface OrdemManutencao {
  id: string;
  technician_id: string | null;
  type: string;
  status: string;
  title: string;
  description: string | null;
  urgency: string;
  scheduled_at: string | null;
  created_at: string;
}

interface FotoOcorrencia {
  name: string;
  url: string;
}

const BUCKET_FOTOS = "nivora-ocorrencias";
const MAX_FOTOS = 5;
const TAMANHO_MAXIMO = 5 * 1024 * 1024;

const estilos = `
.nivora-elevadores {
  width: 100%;
  min-width: 0;
  color: #e5edf8;
  background: transparent !important;
  box-sizing: border-box;
  font-family: 'DM Sans', sans-serif;
}

.nivora-elevadores *,
.nivora-elevadores *::before,
.nivora-elevadores *::after {
  box-sizing: border-box;
}

/* Corrige o fundo branco herdado do layout antigo */

.module-page.nivora-elevadores {
  background: transparent !important;
  color: #e5edf8 !important;
  padding: 0 !important;
  margin: 0 !important;
  width: 100%;
  min-width: 0;
  box-shadow: none !important;
  border: 0 !important;
}

.nivora-elevadores h1,
.nivora-elevadores h2,
.nivora-elevadores h3,
.nivora-elevadores h4 {
  color: #f1f6ff !important;
}

.nivora-elevadores p,
.nivora-elevadores small {
  color: #aabbd1;
  line-height: 1.6;
}

/* Cartões */

.nivora-elevadores .nv-card {
  background: linear-gradient(145deg, #12243b, #0d1b2e) !important;
  color: #e5edf8 !important;
  border: 1px solid #263f5c;
  border-radius: 17px;
  padding: 20px;
  margin: 0 0 18px;
  box-shadow: 0 8px 24px rgba(0,0,0,.15);
  min-width: 0;
}

.nivora-elevadores .nv-item {
  background: #0c1b30 !important;
  color: #e5edf8 !important;
  border: 1px solid #294563;
  border-radius: 13px;
  padding: 16px;
  margin-top: 12px;
  min-width: 0;
}

.nivora-elevadores .nv-heading {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 0 0 16px;
}

.nivora-elevadores .nv-heading svg,
.nivora-elevadores .nv-icon {
  color: #20bde5;
  flex-shrink: 0;
}

/* Campos */

.nivora-elevadores .nv-field {
  display: grid;
  gap: 7px;
  min-width: 0;
}

.nivora-elevadores label {
  color: #dcecff;
  font-size: 14px;
  font-weight: 600;
}

.nivora-elevadores input,
.nivora-elevadores select,
.nivora-elevadores textarea {
  width: 100%;
  padding: 12px 13px;
  background: #09172a !important;
  color: #f1f6ff !important;
  border: 1px solid #304968;
  border-radius: 10px;
  font-size: 14px;
  outline: none;
}

.nivora-elevadores input:focus,
.nivora-elevadores select:focus,
.nivora-elevadores textarea:focus {
  border-color: #20bde5;
  box-shadow: 0 0 0 3px rgba(32,189,229,.12);
}

.nivora-elevadores input::placeholder,
.nivora-elevadores textarea::placeholder {
  color: #7187a3;
}

.nivora-elevadores select option {
  background: #102139;
  color: #f1f6ff;
}

/* Botões */

.nivora-elevadores .nv-primary {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 13px 17px;
  border: 0;
  border-radius: 11px;
  background: linear-gradient(135deg, #0878e8, #05b9d4);
  color: white;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  transition: opacity .2s, transform .2s;
}

.nivora-elevadores .nv-primary:hover {
  transform: translateY(-1px);
  opacity: .92;
}

.nivora-elevadores .nv-secondary {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 11px 14px;
  border: 1px solid #345170;
  border-radius: 10px;
  background: #172c46;
  color: #dcecff;
  font-weight: 600;
  cursor: pointer;
}

.nivora-elevadores button:disabled {
  opacity: .5;
  cursor: not-allowed;
}

/* Estados */

.nivora-elevadores .nv-error {
  background: #451e2a;
  border: 1px solid #a94358;
  color: #ffd5dc;
  padding: 13px;
  border-radius: 10px;
  margin-bottom: 16px;
}

.nivora-elevadores .nv-success {
  background: #123b39;
  border: 1px solid #168b80;
  color: #b9fff1;
  padding: 13px;
  border-radius: 10px;
  margin-bottom: 16px;
}

.nivora-elevadores .nv-status {
  display: inline-flex;
  padding: 6px 11px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
}

.nivora-elevadores .nv-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
  gap: 11px;
  margin-top: 18px;
}

.nivora-elevadores .nv-summary-item {
  background: #09172a !important;
  border: 1px solid #263f5c;
  padding: 13px;
  border-radius: 11px;
  min-width: 0;
}

.nivora-elevadores .nv-summary-item strong {
  display: block;
  color: #20bde5;
  font-size: 11px;
  text-transform: uppercase;
  margin-bottom: 7px;
}

.nivora-elevadores .nv-summary-item span {
  color: #f1f6ff;
  overflow-wrap: anywhere;
  font-size: 14px;
}

.nivora-elevadores .nv-divider {
  height: 1px;
  background: #29415d;
  margin: 18px 0;
}

/* Pesquisa */

.nivora-elevadores .nv-search {
  position: relative;
  margin: 15px 0;
}

.nivora-elevadores .nv-search input {
  padding-left: 42px;
  padding-right: 42px;
}

.nivora-elevadores .nv-search-icon {
  position: absolute;
  left: 13px;
  top: 14px;
  color: #829bb8;
}

.nivora-elevadores .nv-clear {
  position: absolute;
  right: 9px;
  top: 9px;
  border: 0;
  background: transparent;
  color: #aabbd1;
  padding: 7px;
  cursor: pointer;
}

/* Fotos */

.nivora-elevadores .nv-photo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 12px;
  margin-top: 13px;
}

.nivora-elevadores .nv-photo {
  background: #09172a !important;
  border: 1px solid #304968;
  border-radius: 11px;
  padding: 9px;
  min-width: 0;
}

.nivora-elevadores .nv-photo img {
  width: 100%;
  height: 125px;
  object-fit: cover;
  border-radius: 7px;
}

.nivora-elevadores .nv-photo-name {
  font-size: 12px;
  overflow-wrap: anywhere;
}

/* Emergências */

.nivora-elevadores .nv-emergency {
  background: #451e2a;
  border: 1px solid #a94358;
  color: #ffd5dc;
  padding: 13px;
  border-radius: 10px;
  margin-top: 12px;
}

.nivora-elevadores .nv-muted {
  color: #829bb8;
  font-size: 13px;
}

.nivora-elevadores .nv-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

/* Organização compacta da carteira, no padrão da área Clientes */
.nivora-elevadores .nv-elevators-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 13px;
  margin-top: 12px;
}

.nivora-elevadores .nv-elevator-card {
  background: #12243b;
  border: 1px solid #294563;
  border-radius: 14px;
  padding: 16px;
  min-width: 0;
}

.nivora-elevadores .nv-elevator-card .nv-summary {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 13px;
}

.nivora-elevadores .nv-elevator-card .nv-summary-item {
  padding: 10px;
}

.nivora-elevadores .nv-elevator-card .nv-summary-item strong {
  font-size: 10px;
}

.nivora-elevadores .nv-elevator-card .nv-summary-item span {
  font-size: 12px;
}

/* Ordens de manutenção em grupos recolhidos */
.nivora-elevadores .nv-orders-card {
  padding-bottom: 16px;
}

.nivora-elevadores .nv-order-filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(170px, .65fr);
  gap: 10px;
  margin: 14px 0;
}

.nivora-elevadores .nv-order-date {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0 10px;
  border: 1px solid #304968;
  border-radius: 10px;
  background: #09172a;
  color: #829bb8;
}

.nivora-elevadores .nv-order-date input {
  min-width: 0;
  padding: 10px 2px;
  border: 0;
  box-shadow: none;
  background: transparent !important;
}

.nivora-elevadores .nv-order-date input::-webkit-calendar-picker-indicator {
  filter: invert(1);
}

.nivora-elevadores .nv-clear-date {
  border: 0;
  background: transparent;
  color: #20bde5;
  font-size: 11px;
  white-space: nowrap;
}

.nivora-elevadores .nv-order-group {
  border: 1px solid #294563;
  border-radius: 11px;
  overflow: hidden;
  margin-top: 9px;
  background: #0c1b30;
}

.nivora-elevadores .nv-order-group-toggle {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 0;
  background: #12243b;
  color: #e5edf8;
  font-weight: 700;
  text-align: left;
}

.nivora-elevadores .nv-order-group-meta {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #8fa8c4;
}

.nivora-elevadores .nv-order-group-meta svg {
  transition: transform .18s ease;
}

.nivora-elevadores .nv-order-group-meta svg.is-open {
  transform: rotate(180deg);
}

.nivora-elevadores .nv-order-list {
  padding: 0 10px 10px;
}

.nivora-elevadores .nv-order-item {
  padding: 12px 4px;
  border-bottom: 1px solid #294563;
}

.nivora-elevadores .nv-order-item:last-child {
  border-bottom: 0;
}

.nivora-elevadores .nv-order-item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.nivora-elevadores .nv-order-status {
  color: #9fd7ee;
  font-size: 11px;
  font-weight: 700;
  background: #15364d;
  border-radius: 20px;
  padding: 4px 8px;
}

.nivora-elevadores .nv-order-item-details {
  display: grid;
  gap: 6px;
  margin-top: 8px;
  color: #aabbd1;
  font-size: 12px;
}

.nivora-elevadores .nv-order-item-details span {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-wrap: anywhere;
}

@media(max-width:520px) {
  .nivora-elevadores .nv-order-filters {
    grid-template-columns: 1fr;
  }
}

@media(max-width:420px) {
  .nivora-elevadores .nv-elevator-card .nv-summary {
    grid-template-columns: 1fr 1fr;
  }
}

@media(max-width:600px) {
  .nivora-elevadores .nv-card {
    padding: 15px;
    border-radius: 14px;
  }

  .nivora-elevadores .nv-topline {
    align-items: flex-start;
  }

  .nivora-elevadores .nv-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
`;

function formatarData(data: string) {
  return new Date(data).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function normalizar(valor: string) {
  return valor.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function nomeTipo(valor: string | null) {
  if (valor === "passenger") return "Passageiros";
  if (valor === "cargo") return "Carga";
  return "Não informado";
}

function nomeStatus(valor: string) {
  const nomes: Record<string, string> = {
    operational: "Em operação",
    unavailable: "Indisponível",
    under_review: "Em análise",
    unknown: "Não verificado",
    open: "Aberta",
    in_progress: "Em andamento",
    completed: "Concluída",
    cancelled: "Cancelada",
    preventive: "Preventiva",
    corrective: "Corretiva"
  };

  return nomes[valor] || valor;
}

function classificarPrioridade(tipo: string): PrioridadeOcorrencia {
  const valor = normalizar(tipo);

  if (valor === "passageiro preso") return "P1";

  if (
    valor === "parada do elevador" ||
    valor === "falta de energia"
  ) return "P2";

  if (
    valor === "falha intermitente" ||
    valor === "problema na porta" ||
    valor === "problema de nivelamento"
  ) return "P3";

  return "P4";
}

function nomePrioridade(prioridade: PrioridadeOcorrencia) {
  const nomes: Record<PrioridadeOcorrencia, string> = {
    P1: "P1 – Emergência",
    P2: "P2 – Alta",
    P3: "P3 – Média",
    P4: "P4 – Baixa"
  };

  return nomes[prioridade] || "P4 – Baixa";
}

function corPrioridade(prioridade: PrioridadeOcorrencia) {
  const cores: Record<
    PrioridadeOcorrencia,
    { background: string; color: string; border: string }
  > = {
    P1: { background: "#fee2e2", color: "#991b1b", border: "#fca5a5" },
    P2: { background: "#ffedd5", color: "#9a3412", border: "#fdba74" },
    P3: { background: "#fef3c7", color: "#92400e", border: "#fcd34d" },
    P4: { background: "#dbeafe", color: "#1e40af", border: "#93c5fd" }
  };

  return cores[prioridade] || cores.P4;
}

function corStatus(valor: string) {
  if (valor === "operational" || valor === "completed") {
    return { background: "#dcfce7", color: "#166534" };
  }

  if (valor === "unavailable" || valor === "cancelled") {
    return { background: "#fee2e2", color: "#991b1b" };
  }

  return { background: "#fef3c7", color: "#92400e" };
}

function escaparHTML(valor: string) {
  return valor.replace(/[&<>"']/g, caractere => {
    const entidades: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entidades[caractere];
  });
}

function EtiquetaPrioridade({
  prioridade
}: {
  prioridade: PrioridadeOcorrencia;
}) {
  const cores = corPrioridade(prioridade);

  return (
    <span style={{
      display: "inline-block",
      padding: "6px 11px",
      borderRadius: "20px",
      border: `1px solid ${cores.border}`,
      background: cores.background,
      color: cores.color,
      fontSize: "12px",
      fontWeight: 800
    }}>
      {nomePrioridade(prioridade)}
    </span>
  );
}

export default function Elevadores() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [elevadores, setElevadores] = useState<Elevador[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);

  const [clienteId, setClienteId] = useState("");
  const [identificacao, setIdentificacao] = useState("");
  const [tipo, setTipo] = useState("passenger");
  const [fabricante, setFabricante] = useState("");
  const [modelo, setModelo] = useState("");
  const [numeroSerie, setNumeroSerie] = useState("");
  const [status, setStatus] = useState("unknown");

  const [pesquisa, setPesquisa] = useState("");
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [pesquisaOrdens, setPesquisaOrdens] = useState("");
  const [dataOrdem, setDataOrdem] = useState("");
  const [categoriaOrdemAberta, setCategoriaOrdemAberta] = useState<string | null>(null);
  const [elevadorSelecionado, setElevadorSelecionado] =
    useState<Elevador | null>(null);

  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [ordens, setOrdens] = useState<OrdemManutencao[]>([]);

  const [tipoOcorrencia, setTipoOcorrencia] =
    useState("Falha intermitente");
  const [descricaoOcorrencia, setDescricaoOcorrencia] = useState("");
  const [fotosSelecionadas, setFotosSelecionadas] = useState<File[]>([]);
  const [ocorrenciaAberta, setOcorrenciaAberta] =
    useState<Ocorrencia | null>(null);
  const [fotosDaOcorrencia, setFotosDaOcorrencia] =
    useState<FotoOcorrencia[]>([]);

  const [carregandoFotos, setCarregandoFotos] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [carregandoFicha, setCarregandoFicha] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvandoOcorrencia, setSalvandoOcorrencia] = useState(false);

  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  function nomeCliente(id: string) {
    return clientes.find(cliente => cliente.id === id)?.name ||
      "Cliente não encontrado";
  }

  const elevadoresFiltrados = useMemo(() => {
    const termo = normalizar(pesquisa);
    if (!termo) return elevadores;

    return elevadores.filter(elevador => {
      const dados = [
        elevador.identification,
        nomeCliente(elevador.client_id),
        elevador.manufacturer || "",
        elevador.model || "",
        elevador.serial_number || ""
      ];

      return dados.some(valor => normalizar(valor).includes(termo));
    });
  }, [elevadores, clientes, pesquisa]);

  async function carregarDados() {
    const db = database;

    if (!db) {
      setErro("Banco de dados não configurado.");
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const {
        data: { user },
        error: userError
      } = await db.auth.getUser();

      if (userError || !user) {
        throw new Error("Usuário não autenticado.");
      }

      const { data: vinculo, error: vinculoError } = await db
        .from("company_members")
        .select("company_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (vinculoError) throw vinculoError;

      if (!vinculo) {
        throw new Error("Este usuário ainda não está vinculado a uma empresa.");
      }

      setCompanyId(vinculo.company_id);

      const { data: clientesData, error: clientesError } = await db
        .from("clients")
        .select("id, name")
        .eq("company_id", vinculo.company_id)
        .order("name");

      if (clientesError) throw clientesError;
      setClientes((clientesData || []) as Cliente[]);

      const { data: elevadoresData, error: elevadoresError } = await db
        .from("elevators")
        .select(
          "id, client_id, identification, elevator_type, manufacturer, model, serial_number, status"
        )
        .eq("company_id", vinculo.company_id)
        .order("created_at", { ascending: false });

      if (elevadoresError) throw elevadoresError;
      setElevadores((elevadoresData || []) as Elevador[]);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Não foi possível carregar os elevadores.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  async function abrirFicha(elevador: Elevador) {
    const db = database;
    if (!db || !companyId) return;

    setElevadorSelecionado(elevador);
    setOcorrencias([]);
    setOrdens([]);
    setOcorrenciaAberta(null);
    setErro("");
    setMensagem("");
    setCarregandoFicha(true);

    try {
      const [eventosResult, ordensResult] = await Promise.all([
        db.from("technical_events")
          .select(
            "id, event_type, description, priority, created_by, created_by_name, created_at"
          )
          .eq("company_id", companyId)
          .eq("elevator_id", elevador.id)
          .order("created_at", { ascending: false }),

        db.from("maintenance_orders")
          .select(
            "id, technician_id, type, status, title, description, urgency, scheduled_at, created_at"
          )
          .eq("company_id", companyId)
          .eq("elevator_id", elevador.id)
          .order("created_at", { ascending: false })
      ]);

      if (eventosResult.error) throw eventosResult.error;
      if (ordensResult.error) throw ordensResult.error;

      setOcorrencias(
        (eventosResult.data || []).map(evento => ({
          ...evento,
          priority:
            (evento.priority as PrioridadeOcorrencia) ||
            classificarPrioridade(evento.event_type)
        })) as Ocorrencia[]
      );

      setOrdens((ordensResult.data || []) as OrdemManutencao[]);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Não foi possível carregar o histórico técnico.");
    } finally {
      setCarregandoFicha(false);
    }
  }

  async function abrirDetalhesOcorrencia(ocorrencia: Ocorrencia) {
    const db = database;
    if (!db || !companyId || !elevadorSelecionado) return;

    setOcorrenciaAberta(ocorrencia);
    setFotosDaOcorrencia([]);
    setErro("");
    setCarregandoFotos(true);

    try {
      const pasta =
        `${companyId}/${elevadorSelecionado.id}/${ocorrencia.id}`;

      const { data, error } = await db.storage
        .from(BUCKET_FOTOS)
        .list(pasta);

      if (error) throw error;

      const arquivos = (data || []).filter(
        arquivo => arquivo.name && !arquivo.name.startsWith(".")
      );

      const fotos = await Promise.all(
        arquivos.map(async arquivo => {
          const caminho = `${pasta}/${arquivo.name}`;

          const { data: urlData, error: urlError } = await db.storage
            .from(BUCKET_FOTOS)
            .createSignedUrl(caminho, 3600);

          if (urlError) throw urlError;

          return { name: arquivo.name, url: urlData.signedUrl };
        })
      );

      setFotosDaOcorrencia(fotos);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Não foi possível carregar as fotos.");
    } finally {
      setCarregandoFotos(false);
    }
  }

  function adicionarFotos(arquivos: FileList | null) {
    if (!arquivos) return;

    const novasFotos = Array.from(arquivos);
    const fotosValidas: File[] = [];
    const avisos: string[] = [];

    for (const foto of novasFotos) {
      if (!foto.type.startsWith("image/")) {
        avisos.push(`${foto.name}: arquivo não é uma imagem.`);
        continue;
      }

      if (foto.size > TAMANHO_MAXIMO) {
        avisos.push(`${foto.name}: ultrapassa o limite de 5 MB.`);
        continue;
      }

      fotosValidas.push(foto);
    }

    setFotosSelecionadas(anteriores => {
      const espacoDisponivel = MAX_FOTOS - anteriores.length;
      const fotosParaAdicionar = fotosValidas.slice(0, espacoDisponivel);

      if (fotosValidas.length > espacoDisponivel) {
        avisos.push("O limite é de 5 fotos por ocorrência.");
      }

      return [...anteriores, ...fotosParaAdicionar];
    });

    setErro(avisos.length ? avisos.join(" ") : "");
  }

  function removerFoto(indice: number) {
    setFotosSelecionadas(anteriores =>
      anteriores.filter((_, i) => i !== indice)
    );
    setErro("");
  }

  async function registrarOcorrencia(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const db = database;

    if (!db || !companyId || !elevadorSelecionado) {
      setErro("Não foi possível identificar o elevador.");
      return;
    }

    if (!descricaoOcorrencia.trim()) {
      setErro("Descreva a ocorrência.");
      return;
    }

    setSalvandoOcorrencia(true);
    setErro("");
    setMensagem("");

    try {
      const {
        data: { user },
        error: userError
      } = await db.auth.getUser();

      if (userError || !user) {
        throw new Error("Não foi possível identificar o usuário.");
      }

      const metadata = user.user_metadata || {};
      const nomeUsuario =
        metadata.full_name ||
        metadata.name ||
        metadata.nome ||
        user.email ||
        "Usuário sem nome cadastrado";

      const prioridade = classificarPrioridade(tipoOcorrencia);

      const { data: evento, error } = await db
        .from("technical_events")
        .insert({
          company_id: companyId,
          client_id: elevadorSelecionado.client_id,
          elevator_id: elevadorSelecionado.id,
          event_type: tipoOcorrencia,
          description: descricaoOcorrencia.trim(),
          priority: prioridade,
          created_by: user.id,
          created_by_name: nomeUsuario
        })
        .select("id")
        .single();

      if (error) throw error;

      let falhasUpload = 0;

      for (let i = 0; i < fotosSelecionadas.length; i++) {
        const foto = fotosSelecionadas[i];
        const extensao = foto.name.split(".").pop() || "jpg";
        const nomeArquivo =
          `${Date.now()}-${i}.${extensao.replace(/[^a-zA-Z0-9]/g, "")}`;

        const caminho =
          `${companyId}/${elevadorSelecionado.id}/${evento.id}/${nomeArquivo}`;

        const { error: uploadError } = await db.storage
          .from(BUCKET_FOTOS)
          .upload(caminho, foto, {
            contentType: foto.type,
            upsert: false
          });

        if (uploadError) falhasUpload++;
      }

      setDescricaoOcorrencia("");
      setTipoOcorrencia("Falha intermitente");
      setFotosSelecionadas([]);

      const inputFotos = document.getElementById(
        "fotos-ocorrencia"
      ) as HTMLInputElement | null;

      if (inputFotos) inputFotos.value = "";

      setMensagem(
        falhasUpload > 0
          ? `Ocorrência registrada com prioridade ${prioridade}, mas ${falhasUpload} foto(s) não puderam ser enviadas.`
          : `Ocorrência registrada com prioridade ${prioridade} e fotos salvas com sucesso!`
      );

      await abrirFicha(elevadorSelecionado);
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Não foi possível registrar a ocorrência.");
    } finally {
      setSalvandoOcorrencia(false);
    }
  }

  async function gerarPDF(ocorrencia: Ocorrencia) {
    const db = database;

    if (!db || !companyId || !elevadorSelecionado) {
      setErro("Banco de dados ou elevador não disponível.");
      return;
    }

    const janela = window.open("", "_blank");

    if (!janela) {
      setErro("Permita a abertura de janelas para gerar o relatório.");
      return;
    }

    const prioridade =
      ocorrencia.priority || classificarPrioridade(ocorrencia.event_type);

    const cores = corPrioridade(prioridade);

    janela.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Relatório de ocorrência - NIVORA</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            color: #172033;
            padding: 32px;
            line-height: 1.5;
          }
          h1 { color: #12345a; }
          h2 {
            border-bottom: 1px solid #ddd;
            padding-bottom: 6px;
            margin-top: 28px;
          }
          .linha { margin: 8px 0; }
          .prioridade {
            display: inline-block;
            padding: 7px 12px;
            border-radius: 20px;
            border: 1px solid ${cores.border};
            background: ${cores.background};
            color: ${cores.color};
            font-weight: bold;
          }
          .descricao {
            white-space: pre-wrap;
            border: 1px solid #ddd;
            padding: 14px;
            border-radius: 8px;
          }
          .fotos {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
          }
          .fotos img {
            width: 100%;
            max-height: 300px;
            object-fit: contain;
            border: 1px solid #ddd;
          }
          .rodape {
            margin-top: 40px;
            font-size: 12px;
            color: #666;
          }
          button {
            padding: 12px 18px;
            background: #12345a;
            color: white;
            border: 0;
            border-radius: 8px;
            cursor: pointer;
            margin-bottom: 20px;
          }
          @media print {
            button { display: none; }
            body { padding: 0; }
          }
        </style>
      </head>
      <body>
        <button onclick="window.print()">Imprimir / Salvar como PDF</button>
        <h1>NIVORA</h1>
        <p>A memória técnica de cada elevador.</p>
        <h2>Relatório de ocorrência</h2>
        <div class="linha"><strong>Elevador:</strong>
          ${escaparHTML(elevadorSelecionado.identification)}</div>
        <div class="linha"><strong>Cliente:</strong>
          ${escaparHTML(nomeCliente(elevadorSelecionado.client_id))}</div>
        <div class="linha"><strong>Fabricante:</strong>
          ${escaparHTML(elevadorSelecionado.manufacturer || "Não informado")}</div>
        <div class="linha"><strong>Modelo:</strong>
          ${escaparHTML(elevadorSelecionado.model || "Não informado")}</div>
        <div class="linha"><strong>Número de série:</strong>
          ${escaparHTML(elevadorSelecionado.serial_number || "Não informado")}</div>
        <h2>Dados da ocorrência</h2>
        <div class="linha"><strong>Tipo:</strong>
          ${escaparHTML(ocorrencia.event_type)}</div>
        <div class="linha"><strong>Prioridade:</strong>
          <span class="prioridade">${escaparHTML(nomePrioridade(prioridade))}</span>
        </div>
        <div class="linha"><strong>Registrado por:</strong>
          ${escaparHTML(ocorrencia.created_by_name || "Não identificado (registro antigo)")}</div>
        <div class="linha"><strong>Data:</strong>
          ${escaparHTML(formatarData(ocorrencia.created_at))}</div>
        <div class="descricao">${escaparHTML(ocorrencia.description)}</div>
        <h2>Fotos e evidências</h2>
        <div id="fotos" class="fotos">Carregando fotos...</div>
        <div class="rodape">
          Documento gerado pelo NIVORA.
          <br />A prioridade é uma classificação organizacional e não substitui avaliação técnica ou atendimento de emergência.
          <br />Data de emissão: ${escaparHTML(new Date().toLocaleString("pt-BR"))}
        </div>
      </body>
      </html>
    `);

    janela.document.close();

    try {
      const pasta =
        `${companyId}/${elevadorSelecionado.id}/${ocorrencia.id}`;

      const { data, error } = await db.storage
        .from(BUCKET_FOTOS)
        .list(pasta);

      if (error) throw error;

      const arquivos = (data || []).filter(
        arquivo => arquivo.name && !arquivo.name.startsWith(".")
      );

      const fotos = await Promise.all(
        arquivos.map(async arquivo => {
          const { data: urlData, error: urlError } = await db.storage
            .from(BUCKET_FOTOS)
            .createSignedUrl(`${pasta}/${arquivo.name}`, 3600);

          if (urlError) throw urlError;
          return urlData.signedUrl;
        })
      );

      const areaFotos = janela.document.getElementById("fotos");

      if (areaFotos) {
        areaFotos.innerHTML = fotos.length
          ? fotos.map(url =>
              `<img src="${url}" alt="Foto da ocorrência" />`
            ).join("")
          : "Nenhuma foto anexada.";
      }
    } catch {
      const areaFotos = janela.document.getElementById("fotos");

      if (areaFotos) {
        areaFotos.textContent =
          "Não foi possível carregar as fotos desta ocorrência.";
      }
    }
  }

  async function cadastrarElevador(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const db = database;

    if (!db || !companyId) {
      setErro("Não foi possível identificar a empresa.");
      return;
    }

    if (!clienteId) {
      setErro("Selecione o cliente responsável pelo elevador.");
      return;
    }

    if (!identificacao.trim()) {
      setErro("Informe a identificação do elevador.");
      return;
    }

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const { error } = await db.from("elevators").insert({
        company_id: companyId,
        client_id: clienteId,
        identification: identificacao.trim(),
        elevator_type: tipo,
        manufacturer: fabricante.trim() || null,
        model: modelo.trim() || null,
        serial_number: numeroSerie.trim() || null,
        status
      });

      if (error) throw error;

      setClienteId("");
      setIdentificacao("");
      setTipo("passenger");
      setFabricante("");
      setModelo("");
      setNumeroSerie("");
      setStatus("unknown");

      setMensagem("Elevador cadastrado com sucesso!");
      await carregarDados();
    } catch (error) {
      setErro(error instanceof Error
        ? error.message
        : "Não foi possível cadastrar o elevador.");
    } finally {
      setSalvando(false);
    }
  }

  const mensagens = (
    <>
      {erro && <div className="nv-error">{erro}</div>}
      {mensagem && <div className="nv-success">{mensagem}</div>}
    </>
  );

  if (elevadorSelecionado) {
    const elevador = elevadorSelecionado;
    const statusCores = corStatus(elevador.status);

    return (
      <section className="module-page nivora-elevadores">
        <style>{estilos}</style>

        <button
          className="nv-secondary"
          onClick={() => {
            if (ocorrenciaAberta) {
              setOcorrenciaAberta(null);
              setFotosDaOcorrencia([]);
            } else {
              setElevadorSelecionado(null);
            }

            setErro("");
            setMensagem("");
          }}
        >
          <ArrowLeft size={18} />
          {ocorrenciaAberta ? "Voltar ao histórico" : "Voltar aos elevadores"}
        </button>

        <div className="nv-card" style={{ marginTop: 18 }}>
          <div className="nv-heading">
            <Building2 size={30} />
            <div>
              <h2 style={{ margin: 0 }}>{elevador.identification}</h2>
              <small>Ficha técnica do equipamento</small>
            </div>
          </div>

          <span
            className="nv-status"
            style={{
              background: statusCores.background,
              color: statusCores.color
            }}
          >
            {nomeStatus(elevador.status)}
          </span>

          <div className="nv-summary">
            <div className="nv-summary-item">
              <strong>Cliente</strong>
              <span>{nomeCliente(elevador.client_id)}</span>
            </div>
            <div className="nv-summary-item">
              <strong>Tipo</strong>
              <span>{nomeTipo(elevador.elevator_type)}</span>
            </div>
            <div className="nv-summary-item">
              <strong>Fabricante</strong>
              <span>{elevador.manufacturer || "Não informado"}</span>
            </div>
            <div className="nv-summary-item">
              <strong>Modelo</strong>
              <span>{elevador.model || "Não informado"}</span>
            </div>
            <div className="nv-summary-item">
              <strong>Número de série</strong>
              <span>{elevador.serial_number || "Não informado"}</span>
            </div>
          </div>
        </div>

        {mensagens}

        {ocorrenciaAberta ? (
          <div className="nv-card">
            <div className="nv-heading">
              <FileText size={21} />
              <h3 style={{ margin: 0 }}>Detalhes da ocorrência</h3>
            </div>

            <p><strong>Tipo:</strong> {ocorrenciaAberta.event_type}</p>
            <p><strong>Prioridade:</strong></p>
            <EtiquetaPrioridade prioridade={ocorrenciaAberta.priority} />

            <p style={{ marginTop: 15 }}>
              <strong>Registrado por:</strong>{" "}
              {ocorrenciaAberta.created_by_name ||
                "Não identificado (registro antigo)"}
            </p>

            {ocorrenciaAberta.priority === "P1" && (
              <div className="nv-emergency">
                <strong>Emergência:</strong> acione imediatamente a equipe
                responsável e os serviços de emergência quando necessário.
                O registro no NIVORA não substitui o atendimento.
              </div>
            )}

            <p>
              <strong>Data:</strong> {formatarData(ocorrenciaAberta.created_at)}
            </p>

            <div className="nv-divider" />
            <h4>Descrição</h4>
            <p style={{ whiteSpace: "pre-wrap" }}>
              {ocorrenciaAberta.description}
            </p>

            <div className="nv-divider" />
            <h4 className="nv-heading">
              <Image size={19} />
              Fotos e evidências
            </h4>

            {carregandoFotos ? (
              <p>Carregando fotos...</p>
            ) : fotosDaOcorrencia.length === 0 ? (
              <p>Nenhuma foto anexada a esta ocorrência.</p>
            ) : (
              <div className="nv-photo-grid">
                {fotosDaOcorrencia.map(foto => (
                  <a
                    key={foto.name}
                    href={foto.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img
                      src={foto.url}
                      alt="Foto da ocorrência"
                      style={{
                        width: "100%",
                        height: 155,
                        objectFit: "cover",
                        borderRadius: 10
                      }}
                    />
                  </a>
                ))}
              </div>
            )}

            <button
              className="nv-primary"
              onClick={() => gerarPDF(ocorrenciaAberta)}
              style={{ marginTop: 20 }}
            >
              <Download size={18} />
              Gerar relatório para PDF
            </button>
          </div>
        ) : (
          <>
            <div className="nv-card">
              <div className="nv-heading">
                <AlertTriangle size={21} />
                <h3 style={{ margin: 0 }}>Registrar ocorrência</h3>
              </div>

              <p>
                Registre problemas relatados ou observados, inclusive
                falhas intermitentes.
              </p>

              <form
                onSubmit={registrarOcorrencia}
                style={{ display: "grid", gap: 16 }}
              >
                <div className="nv-field">
                  <label>Tipo da ocorrência *</label>
                  <select
                    value={tipoOcorrencia}
                    onChange={event => setTipoOcorrencia(event.target.value)}
                    required
                  >
                    <option value="Falha intermitente">Falha intermitente</option>
                    <option value="Parada do elevador">Parada do elevador</option>
                    <option value="Falta de energia">Falta de energia</option>
                    <option value="Passageiro preso">Passageiro preso</option>
                    <option value="Problema na porta">Problema na porta</option>
                    <option value="Ruído ou vibração">Ruído ou vibração</option>
                    <option value="Problema de nivelamento">Problema de nivelamento</option>
                    <option value="Relato de passageiro">Relato de passageiro</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>

                <div className="nv-field">
                  <label>Prioridade automática</label>
                  <div>
                    <EtiquetaPrioridade
                      prioridade={classificarPrioridade(tipoOcorrencia)}
                    />
                  </div>
                  <small>
                    A prioridade será salva no banco de dados. Ela não
                    substitui a avaliação da equipe responsável.
                  </small>

                  {classificarPrioridade(tipoOcorrencia) === "P1" && (
                    <div className="nv-emergency">
                      <strong>Emergência:</strong> acione imediatamente
                      a equipe responsável e os serviços de emergência
                      quando necessário. Não aguarde apenas o registro
                      no aplicativo.
                    </div>
                  )}
                </div>

                <div className="nv-field">
                  <label>Descrição da ocorrência *</label>
                  <textarea
                    style={{ minHeight: 120, resize: "vertical" }}
                    value={descricaoOcorrencia}
                    onChange={event =>
                      setDescricaoOcorrencia(event.target.value)
                    }
                    placeholder="Descreva o que aconteceu, quando foi percebido e as informações relatadas..."
                    required
                  />
                </div>

                <div className="nv-field">
                  <label>
                    <Camera size={17} style={{ verticalAlign: "middle" }} />{" "}
                    Fotos da ocorrência
                  </label>

                  <input
                    id="fotos-ocorrencia"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={event => {
                      adicionarFotos(event.target.files);
                      event.target.value = "";
                    }}
                  />

                  <small>
                    Até 5 imagens por ocorrência, com limite de 5 MB cada.
                  </small>

                  {fotosSelecionadas.length > 0 && (
                    <>
                      <strong>
                        Fotos selecionadas ({fotosSelecionadas.length}/5)
                      </strong>

                      <div className="nv-photo-grid">
                        {fotosSelecionadas.map((foto, indice) => (
                          <div
                            key={`${foto.name}-${indice}`}
                            className="nv-photo"
                          >
                            <img
                              src={URL.createObjectURL(foto)}
                              alt={foto.name}
                            />
                            <p className="nv-photo-name">{foto.name}</p>
                            <button
                              type="button"
                              className="nv-secondary"
                              style={{ width: "100%" }}
                              onClick={() => removerFoto(indice)}
                            >
                              <Trash2 size={15} />
                              Remover foto
                            </button>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <button
                  className="nv-primary"
                  type="submit"
                  disabled={salvandoOcorrencia || carregandoFicha}
                >
                  <Save size={18} />
                  {salvandoOcorrencia
                    ? "Registrando ocorrência e fotos..."
                    : "Salvar ocorrência"}
                </button>
              </form>
            </div>

            {carregandoFicha ? (
              <div className="nv-card">Carregando histórico técnico...</div>
            ) : (
              <>
                <div className="nv-card">
                  <div className="nv-heading">
                    <History size={21} />
                    <h3 style={{ margin: 0 }}>Histórico de ocorrências</h3>
                  </div>

                  {ocorrencias.length === 0 ? (
                    <p>Nenhuma ocorrência registrada para este elevador.</p>
                  ) : (
                    <>
                      <p>Total de ocorrências: {ocorrencias.length}</p>

                      {ocorrencias.map(ocorrencia => (
                        <div
                          className="nv-item nv-clickable"
                          key={ocorrencia.id}
                          onClick={() => abrirDetalhesOcorrencia(ocorrencia)}
                        >
                          <strong style={{ color: "#f1f6ff" }}>
                            {ocorrencia.event_type}
                          </strong>

                          <div style={{ marginTop: 9 }}>
                            <EtiquetaPrioridade
                              prioridade={ocorrencia.priority}
                            />
                          </div>

                          <p>
                            <strong>Registrado por:</strong>{" "}
                            {ocorrencia.created_by_name ||
                              "Não identificado (registro antigo)"}
                          </p>

                          <p>{ocorrencia.description}</p>
                          <small>{formatarData(ocorrencia.created_at)}</small>

                          <p style={{
                            color: "#20bde5",
                            display: "flex",
                            alignItems: "center",
                            gap: 7
                          }}>
                            <Eye size={16} />
                            Abrir ocorrência e visualizar fotos
                          </p>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <div className="nv-card nv-orders-card">
                  <div className="nv-heading">
                    <ClipboardList size={21} />
                    <div>
                      <h3 style={{ margin: 0 }}>Ordens de manutenção</h3>
                      <small>{ordens.length} ordem(ns) registrada(s)</small>
                    </div>
                  </div>

                  {ordens.length === 0 ? (
                    <p>Nenhuma ordem de manutenção registrada.</p>
                  ) : (
                    <>
                      <div className="nv-order-filters">
                        <div className="nv-search" style={{ margin: 0 }}>
                          <Search size={18} className="nv-search-icon" />
                          <input
                            value={pesquisaOrdens}
                            onChange={event => setPesquisaOrdens(event.target.value)}
                            placeholder="Pesquisar ordem, descrição, situação..."
                          />
                          {pesquisaOrdens && (
                            <button
                              type="button"
                              className="nv-clear"
                              onClick={() => setPesquisaOrdens("")}
                              aria-label="Limpar pesquisa"
                            >
                              <X size={18} />
                            </button>
                          )}
                        </div>
                        <div className="nv-order-date">
                          <CalendarDays size={17} />
                          <input
                            type="date"
                            aria-label="Filtrar ordens pela data de criação"
                            value={dataOrdem}
                            onChange={event => setDataOrdem(event.target.value)}
                          />
                          {dataOrdem && (
                            <button
                              type="button"
                              className="nv-clear-date"
                              onClick={() => setDataOrdem("")}
                            >
                              Limpar data
                            </button>
                          )}
                        </div>
                      </div>

                      {(() => {
                        const termo = normalizar(pesquisaOrdens);
                        const ordensFiltradas = ordens.filter(ordem => {
                          const data = new Date(ordem.created_at);
                          const dataLocal = [
                            data.getFullYear(),
                            String(data.getMonth() + 1).padStart(2, "0"),
                            String(data.getDate()).padStart(2, "0")
                          ].join("-");
                          const correspondeData = !dataOrdem || dataLocal === dataOrdem;
                          const texto = [
                            ordem.title,
                            ordem.description || "",
                            ordem.type,
                            ordem.status,
                            ordem.urgency
                          ].join(" ");
                          return correspondeData &&
                            (!termo || normalizar(texto).includes(termo));
                        });

                        const grupos = [
                          { id: "corrective", titulo: "Corretivas", tipos: ["corrective", "corretiva"] },
                          { id: "preventive", titulo: "Preventivas", tipos: ["preventive", "preventiva"] },
                          { id: "part_replacement", titulo: "Troca de peça", tipos: ["part_replacement", "troca de peca", "troca de peça"] }
                        ].map(grupo => ({
                          ...grupo,
                          itens: ordensFiltradas.filter(ordem =>
                            grupo.tipos.includes(normalizar(ordem.type))
                          )
                        }));

                        const conhecidas = grupos.flatMap(grupo => grupo.itens.map(ordem => ordem.id));
                        const outras = ordensFiltradas.filter(ordem => !conhecidas.includes(ordem.id));
                        const secoes = [
                          ...grupos,
                          ...(outras.length ? [{ id: "other", titulo: "Outras ordens", itens: outras }] : [])
                        ];

                        return (
                          <>
                            <p className="nv-muted">
                              Exibindo {ordensFiltradas.length} de {ordens.length} ordem(ns)
                            </p>

                            {secoes.map(grupo => (
                              <div className="nv-order-group" key={grupo.id}>
                                <button
                                  type="button"
                                  className="nv-order-group-toggle"
                                  aria-expanded={categoriaOrdemAberta === grupo.id}
                                  onClick={() => setCategoriaOrdemAberta(
                                    atual => atual === grupo.id ? null : grupo.id
                                  )}
                                >
                                  <span>{grupo.titulo}</span>
                                  <span className="nv-order-group-meta">
                                    {grupo.itens.length}
                                    <ChevronDown
                                      size={18}
                                      className={categoriaOrdemAberta === grupo.id ? "is-open" : ""}
                                    />
                                  </span>
                                </button>

                                {categoriaOrdemAberta === grupo.id && (
                                  <div className="nv-order-list">
                                    {grupo.itens.length === 0 ? (
                                      <p className="nv-muted">Nenhuma ordem nesta categoria com os filtros atuais.</p>
                                    ) : grupo.itens.map(ordem => (
                                      <article className="nv-order-item" key={ordem.id}>
                                        <div className="nv-order-item-top">
                                          <strong>{ordem.title}</strong>
                                          <span className="nv-order-status">{nomeStatus(ordem.status)}</span>
                                        </div>
                                        <div className="nv-order-item-details">
                                          <span>Urgência: {ordem.urgency}</span>
                                          {ordem.description && <span>{ordem.description}</span>}
                                          {ordem.technician_id && (
                                            <span><UserRound size={14} /> Técnico vinculado</span>
                                          )}
                                          {ordem.scheduled_at && (
                                            <span><CalendarDays size={14} /> Agendada: {formatarData(ordem.scheduled_at)}</span>
                                          )}
                                          <small>Criada em: {formatarData(ordem.created_at)}</small>
                                        </div>
                                      </article>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                            {ordensFiltradas.length === 0 && (
                              <p>Nenhuma ordem encontrada para os filtros informados.</p>
                            )}
                          </>
                        );
                      })()}
                    </>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </section>
    );
  }

  return (
    <section className="module-page nivora-elevadores">
      <style>{estilos}</style>

      <div className="nv-heading">
        <Building2 size={32} />
        <div>
          <h2 style={{ margin: 0 }}>Cadastro de elevadores</h2>
          <small>Gestão e histórico técnico dos equipamentos</small>
        </div>
      </div>

      {mensagens}

      <div className="nv-card">
        <div className="nv-topline">
          <div>
            <div className="nv-heading" style={{ margin: 0 }}>
              <PlusCircle size={21} />
              <h3 style={{ margin: 0 }}>Novo elevador</h3>
            </div>
            <p className="nv-muted" style={{ margin: "6px 0 0" }}>
              Cadastre um equipamento e vincule ao cliente responsável.
            </p>
          </div>

          <button
            type="button"
            className={mostrarFormulario ? "nv-secondary" : "nv-primary"}
            style={{ width: "auto" }}
            onClick={() => {
              setMostrarFormulario(valor => !valor);
              setErro("");
              setMensagem("");
            }}
          >
            {mostrarFormulario ? <X size={17} /> : <PlusCircle size={17} />}
            {mostrarFormulario ? "Fechar formulário" : "Cadastrar elevador"}
          </button>
        </div>

        {mostrarFormulario && (
          clientes.length === 0 && !carregando ? (
            <p style={{ marginTop: 16 }}>
              Cadastre primeiro um cliente no módulo CONNECT para poder
              vincular um elevador.
            </p>
          ) : (
            <form
              onSubmit={cadastrarElevador}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 15,
                marginTop: 20,
                paddingTop: 18,
                borderTop: "1px solid #29415d"
              }}
            >
              <div className="nv-field">
                <label>Cliente responsável *</label>
                <select
                  value={clienteId}
                  onChange={event => setClienteId(event.target.value)}
                  required
                >
                  <option value="">Selecione um cliente</option>
                  {clientes.map(cliente => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nv-field">
                <label>Identificação do elevador *</label>
                <input
                  value={identificacao}
                  onChange={event => setIdentificacao(event.target.value)}
                  placeholder="Ex.: Elevador social 01"
                  required
                />
              </div>

              <div className="nv-field">
                <label>Tipo de elevador</label>
                <select
                  value={tipo}
                  onChange={event => setTipo(event.target.value)}
                >
                  <option value="passenger">Passageiros</option>
                  <option value="cargo">Carga</option>
                </select>
              </div>

              <div className="nv-field">
                <label>Fabricante</label>
                <input
                  value={fabricante}
                  onChange={event => setFabricante(event.target.value)}
                  placeholder="Fabricante"
                />
              </div>

              <div className="nv-field">
                <label>Modelo</label>
                <input
                  value={modelo}
                  onChange={event => setModelo(event.target.value)}
                  placeholder="Modelo do elevador"
                />
              </div>

              <div className="nv-field">
                <label>Número de série</label>
                <input
                  value={numeroSerie}
                  onChange={event => setNumeroSerie(event.target.value)}
                  placeholder="Número de série"
                />
              </div>

              <div className="nv-field">
                <label>Estado atual</label>
                <select
                  value={status}
                  onChange={event => setStatus(event.target.value)}
                >
                  <option value="unknown">Não verificado</option>
                  <option value="operational">Em operação</option>
                  <option value="unavailable">Indisponível</option>
                  <option value="under_review">Em análise</option>
                </select>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <button
                  className="nv-primary"
                  type="submit"
                  disabled={salvando || carregando || !companyId}
                >
                  <Save size={18} />
                  {salvando ? "Salvando..." : "Cadastrar elevador"}
                </button>
              </div>
            </form>
          )
        )}
      </div>

      <div className="nv-card">
        <div className="nv-topline">
          <div className="nv-heading" style={{ margin: 0 }}>
            <Building2 size={21} />
            <h3 style={{ margin: 0 }}>Elevadores cadastrados</h3>
          </div>

          <button
            className="nv-secondary"
            onClick={carregarDados}
            disabled={carregando}
          >
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>

        <div className="nv-search">
          <Search size={18} className="nv-search-icon" />
          <input
            value={pesquisa}
            onChange={event => setPesquisa(event.target.value)}
            placeholder="Pesquisar elevador, cliente, fabricante, modelo ou série..."
          />

          {pesquisa && (
            <button
              type="button"
              className="nv-clear"
              onClick={() => setPesquisa("")}
              aria-label="Limpar pesquisa"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {carregando ? (
          <p>Carregando elevadores...</p>
        ) : elevadores.length === 0 ? (
          <p>Nenhum elevador cadastrado nesta empresa.</p>
        ) : elevadoresFiltrados.length === 0 ? (
          <p>Nenhum elevador encontrado para essa pesquisa.</p>
        ) : (
          <>
            <p className="nv-muted">
              Exibindo {elevadoresFiltrados.length} de {elevadores.length} elevadores
            </p>

            <div className="nv-elevators-grid">
              {elevadoresFiltrados.map(elevador => {
              const cores = corStatus(elevador.status);

              return (
                <article className="nv-elevator-card" key={elevador.id}>
                  <div className="nv-topline">
                    <strong style={{ color: "#f1f6ff", fontSize: 16 }}>
                      {elevador.identification}
                    </strong>

                    <span
                      className="nv-status"
                      style={{
                        background: cores.background,
                        color: cores.color
                      }}
                    >
                      {nomeStatus(elevador.status)}
                    </span>
                  </div>

                  <div className="nv-summary">
                    <div className="nv-summary-item">
                      <strong>Cliente</strong>
                      <span>{nomeCliente(elevador.client_id)}</span>
                    </div>
                    <div className="nv-summary-item">
                      <strong>Tipo</strong>
                      <span>{nomeTipo(elevador.elevator_type)}</span>
                    </div>
                    <div className="nv-summary-item">
                      <strong>Fabricante</strong>
                      <span>{elevador.manufacturer || "Não informado"}</span>
                    </div>
                    <div className="nv-summary-item">
                      <strong>Modelo</strong>
                      <span>{elevador.model || "Não informado"}</span>
                    </div>
                  </div>

                  <button
                    className="nv-primary"
                    onClick={() => abrirFicha(elevador)}
                    style={{ marginTop: 14 }}
                  >
                    <FileText size={18} />
                    Abrir ficha técnica
                  </button>
              </article>
              );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
