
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
  Trash2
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

const campoStyle = {
  width: "100%",
  padding: "12px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  marginTop: "6px",
  boxSizing: "border-box" as const,
  fontSize: "14px"
};

function formatarData(data: string) {
  return new Date(data).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function normalizar(valor: string) {
  return valor
    .normalize("NFD")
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
  const tipoNormalizado = normalizar(tipo);

  if (tipoNormalizado === "passageiro preso") return "P1";

  if (
    tipoNormalizado === "parada do elevador" ||
    tipoNormalizado === "falta de energia"
  ) {
    return "P2";
  }

  if (
    tipoNormalizado === "falha intermitente" ||
    tipoNormalizado === "problema na porta" ||
    tipoNormalizado === "problema de nivelamento"
  ) {
    return "P3";
  }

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
    P1: {
      background: "#fee2e2",
      color: "#991b1b",
      border: "#fca5a5"
    },
    P2: {
      background: "#ffedd5",
      color: "#9a3412",
      border: "#fdba74"
    },
    P3: {
      background: "#fef3c7",
      color: "#92400e",
      border: "#fcd34d"
    },
    P4: {
      background: "#dbeafe",
      color: "#1e40af",
      border: "#93c5fd"
    }
  };

  return cores[prioridade] || cores.P4;
}

function corStatus(valor: string) {
  if (valor === "operational" || valor === "completed") {
    return {
      background: "#dcfce7",
      color: "#166534"
    };
  }

  if (valor === "unavailable" || valor === "cancelled") {
    return {
      background: "#fee2e2",
      color: "#991b1b"
    };
  }

  return {
    background: "#fef3c7",
    color: "#92400e"
  };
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
    <span
      style={{
        display: "inline-block",
        padding: "6px 11px",
        borderRadius: "20px",
        border: `1px solid ${cores.border}`,
        background: cores.background,
        color: cores.color,
        fontSize: "13px",
        fontWeight: 700
      }}
    >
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

  const [elevadorSelecionado, setElevadorSelecionado] =
    useState<Elevador | null>(null);

  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [ordens, setOrdens] = useState<OrdemManutencao[]>([]);

  const [tipoOcorrencia, setTipoOcorrencia] = useState(
    "Falha intermitente"
  );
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
    return clientes.find(cliente => cliente.id === id)?.name
      || "Cliente não encontrado";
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

      const { data: vinculo, error: vinculoError } =
        await db
          .from("company_members")
          .select("company_id")
          .eq("user_id", user.id)
          .maybeSingle();

      if (vinculoError) throw vinculoError;

      if (!vinculo) {
        throw new Error(
          "Este usuário ainda não está vinculado a uma empresa."
        );
      }

      setCompanyId(vinculo.company_id);

      const { data: clientesData, error: clientesError } =
        await db
          .from("clients")
          .select("id, name")
          .eq("company_id", vinculo.company_id)
          .order("name");

      if (clientesError) throw clientesError;

      setClientes((clientesData || []) as Cliente[]);

      const { data: elevadoresData, error: elevadoresError } =
        await db
          .from("elevators")
          .select(
            "id, client_id, identification, elevator_type, manufacturer, model, serial_number, status"
          )
          .eq("company_id", vinculo.company_id)
          .order("created_at", { ascending: false });

      if (elevadoresError) throw elevadoresError;

      setElevadores((elevadoresData || []) as Elevador[]);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os elevadores."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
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
        db
          .from("technical_events")
          .select(
            "id, event_type, description, priority, created_by, created_by_name, created_at"
          )
          .eq("company_id", companyId)
          .eq("elevator_id", elevador.id)
          .order("created_at", { ascending: false }),

        db
          .from("maintenance_orders")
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
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar o histórico técnico."
      );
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

          const { data: urlData, error: urlError } =
            await db.storage
              .from(BUCKET_FOTOS)
              .createSignedUrl(caminho, 3600);

          if (urlError) throw urlError;

          return {
            name: arquivo.name,
            url: urlData.signedUrl
          };
        })
      );

      setFotosDaOcorrencia(fotos);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar as fotos."
      );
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

        if (uploadError) {
          falhasUpload++;
        }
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
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar a ocorrência."
      );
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
          const { data: urlData, error: urlError } =
            await db.storage
              .from(BUCKET_FOTOS)
              .createSignedUrl(
                `${pasta}/${arquivo.name}`,
                3600
              );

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
      const { error } = await db
        .from("elevators")
        .insert({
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
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar o elevador."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (elevadorSelecionado) {
    const elevador = elevadorSelecionado;

    return (
      <section className="module-page">
        <button
          className="nav-button"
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
          {ocorrenciaAberta
            ? "Voltar ao histórico"
            : "Voltar aos elevadores"}
        </button>

        <div className="card">
          <Building2 size={36} />
          <h2>{elevador.identification}</h2>

          <span
            style={{
              display: "inline-block",
              padding: "6px 10px",
              borderRadius: "20px",
              ...corStatus(elevador.status)
            }}
          >
            {nomeStatus(elevador.status)}
          </span>

          <p>Cliente: {nomeCliente(elevador.client_id)}</p>
          <p>Tipo: {nomeTipo(elevador.elevator_type)}</p>
          <p>Fabricante: {elevador.manufacturer || "Não informado"}</p>
          <p>Modelo: {elevador.model || "Não informado"}</p>
          <p>Número de série: {elevador.serial_number || "Não informado"}</p>
        </div>

        {erro && (
          <div style={{
            padding: "12px",
            marginBottom: "16px",
            borderRadius: "8px",
            background: "#fee2e2",
            color: "#991b1b"
          }}>
            {erro}
          </div>
        )}

        {mensagem && (
          <div style={{
            padding: "12px",
            marginBottom: "16px",
            borderRadius: "8px",
            background: "#dcfce7",
            color: "#166534"
          }}>
            {mensagem}
          </div>
        )}

        {ocorrenciaAberta ? (
          <div className="card">
            <h3>
              <FileText size={20} />
              Detalhes da ocorrência
            </h3>

            <p>
              <strong>Tipo:</strong> {ocorrenciaAberta.event_type}
            </p>

            <p><strong>Prioridade:</strong></p>

            <EtiquetaPrioridade
              prioridade={ocorrenciaAberta.priority}
            />

            <p style={{ marginTop: "14px" }}>
              <strong>Registrado por:</strong>{" "}
              {ocorrenciaAberta.created_by_name ||
                "Não identificado (registro antigo)"}
            </p>

            {ocorrenciaAberta.priority === "P1" && (
              <p style={{
                marginTop: "12px",
                padding: "12px",
                borderRadius: "8px",
                background: "#fee2e2",
                color: "#991b1b",
                fontWeight: 600
              }}>
                Emergência: acione imediatamente a equipe responsável
                e os serviços de emergência quando necessário.
                O registro no NIVORA não substitui o atendimento.
              </p>
            )}

            <p>
              <strong>Data:</strong> {formatarData(ocorrenciaAberta.created_at)}
            </p>

            <h4>Descrição</h4>

            <p style={{ whiteSpace: "pre-wrap" }}>
              {ocorrenciaAberta.description}
            </p>

            <h4>
              <Image size={18} />
              Fotos e evidências
            </h4>

            {carregandoFotos ? (
              <p>Carregando fotos...</p>
            ) : fotosDaOcorrencia.length === 0 ? (
              <p>Nenhuma foto anexada a esta ocorrência.</p>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: "12px"
              }}>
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
                        height: "150px",
                        objectFit: "cover",
                        borderRadius: "8px"
                      }}
                    />
                  </a>
                ))}
              </div>
            )}

            <button
              className="primary"
              onClick={() => gerarPDF(ocorrenciaAberta)}
              style={{ marginTop: "20px" }}
            >
              <Download size={18} />
              Gerar relatório em PDF
            </button>
          </div>
        ) : (
          <>
            <div className="card">
              <h3>
                <AlertTriangle size={20} />
                Registrar ocorrência
              </h3>

              <p>
                Registre problemas relatados ou observados,
                inclusive falhas intermitentes.
              </p>

              <form
                onSubmit={registrarOcorrencia}
                style={{ display: "grid", gap: "14px" }}
              >
                <div>
                  <label>Tipo da ocorrência *</label>

                  <select
                    style={campoStyle}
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

                <div>
                  <label>Prioridade automática</label>

                  <div style={{ marginTop: "8px" }}>
                    <EtiquetaPrioridade
                      prioridade={classificarPrioridade(tipoOcorrencia)}
                    />
                  </div>

                  <small style={{
                    display: "block",
                    marginTop: "8px",
                    color: "#64748b"
                  }}>
                    A prioridade será salva no banco de dados.
                    Ela não substitui a avaliação da equipe responsável.
                  </small>

                  {classificarPrioridade(tipoOcorrencia) === "P1" && (
                    <div style={{
                      marginTop: "10px",
                      padding: "12px",
                      borderRadius: "8px",
                      background: "#fee2e2",
                      color: "#991b1b"
                    }}>
                      <strong>Emergência:</strong> acione imediatamente
                      a equipe responsável e os serviços de emergência
                      quando necessário. Não aguarde apenas o registro
                      no aplicativo.
                    </div>
                  )}
                </div>

                <div>
                  <label>Descrição da ocorrência *</label>

                  <textarea
                    style={{
                      ...campoStyle,
                      minHeight: "120px",
                      resize: "vertical"
                    }}
                    value={descricaoOcorrencia}
                    onChange={event => setDescricaoOcorrencia(event.target.value)}
                    placeholder="Descreva o que aconteceu, quando foi percebido e as informações relatadas..."
                    required
                  />
                </div>

                <div>
                  <label>
                    <Camera size={17} />
                    Fotos da ocorrência
                  </label>

                  <input
                    id="fotos-ocorrencia"
                    type="file"
                    accept="image/*"
                    multiple
                    style={campoStyle}
                    onChange={event => {
                      adicionarFotos(event.target.files);
                      event.target.value = "";
                    }}
                  />

                  <small>
                    Você pode adicionar fotos em várias seleções.
                    Limite de 5 imagens, com até 5 MB cada.
                  </small>

                  {fotosSelecionadas.length > 0 && (
                    <div style={{ marginTop: "14px" }}>
                      <strong>
                        Fotos selecionadas ({fotosSelecionadas.length}/5)
                      </strong>

                      <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                        gap: "12px",
                        marginTop: "12px"
                      }}>
                        {fotosSelecionadas.map((foto, indice) => (
                          <div
                            key={`${foto.name}-${indice}`}
                            style={{
                              border: "1px solid #d1d5db",
                              borderRadius: "8px",
                              padding: "8px",
                              minWidth: 0
                            }}
                          >
                            <img
                              src={URL.createObjectURL(foto)}
                              alt={foto.name}
                              style={{
                                width: "100%",
                                height: "110px",
                                objectFit: "cover",
                                borderRadius: "6px"
                              }}
                            />

                            <p style={{
                              fontSize: "12px",
                              overflowWrap: "anywhere"
                            }}>
                              {foto.name}
                            </p>

                            <button
                              type="button"
                              onClick={() => removerFoto(indice)}
                              style={{
                                width: "100%",
                                padding: "8px",
                                border: "1px solid #fecaca",
                                borderRadius: "6px",
                                background: "#fee2e2",
                                color: "#991b1b",
                                cursor: "pointer",
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center",
                                gap: "6px"
                              }}
                            >
                              <Trash2 size={15} />
                              Remover foto
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  className="primary"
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
              <div className="card">
                Carregando histórico técnico...
              </div>
            ) : (
              <>
                <div className="card">
                  <h3>
                    <History size={20} />
                    Histórico de ocorrências
                  </h3>

                  {ocorrencias.length === 0 ? (
                    <p>
                      Nenhuma ocorrência registrada para este elevador.
                    </p>
                  ) : (
                    <>
                      <p>Total de ocorrências: {ocorrencias.length}</p>

                      {ocorrencias.map(ocorrencia => (
                        <div
                          className="card"
                          key={ocorrencia.id}
                          style={{ cursor: "pointer" }}
                          onClick={() =>
                            abrirDetalhesOcorrencia(ocorrencia)
                          }
                        >
                          <strong>{ocorrencia.event_type}</strong>

                          <div style={{ marginTop: "8px" }}>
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

                          <small>
                            {formatarData(ocorrencia.created_at)}
                          </small>

                          <p style={{
                            color: "#2563eb",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px"
                          }}>
                            <Eye size={16} />
                            Abrir ocorrência e visualizar fotos
                          </p>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <div className="card">
                  <h3>
                    <ClipboardList size={20} />
                    Ordens de manutenção
                  </h3>

                  {ordens.length === 0 ? (
                    <p>Nenhuma ordem de manutenção registrada.</p>
                  ) : (
                    <>
                      <p>Total de ordens: {ordens.length}</p>

                      {ordens.map(ordem => (
                        <div className="card" key={ordem.id}>
                          <strong>{ordem.title}</strong>
                          <p>Tipo: {nomeStatus(ordem.type)}</p>
                          <p>Situação: {nomeStatus(ordem.status)}</p>
                          <p>Urgência: {ordem.urgency}</p>

                          {ordem.description && (
                            <p>{ordem.description}</p>
                          )}

                          {ordem.technician_id && (
                            <p>
                              <UserRound size={15} />
                              Técnico vinculado à ordem
                            </p>
                          )}

                          {ordem.scheduled_at && (
                            <p>
                              <CalendarDays size={15} />
                              Agendamento: {formatarData(ordem.scheduled_at)}
                            </p>
                          )}

                          <small>
                            Criada em: {formatarData(ordem.created_at)}
                          </small>
                        </div>
                      ))}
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
    <section className="module-page">
      <Building2 size={36} />

      <h2>Cadastro de elevadores</h2>

      <p>
        Registre os elevadores e vincule cada equipamento
        ao cliente responsável.
      </p>

      {erro && (
        <div style={{
          padding: "12px",
          marginBottom: "16px",
          borderRadius: "8px",
          background: "#fee2e2",
          color: "#991b1b"
        }}>
          {erro}
        </div>
      )}

      {mensagem && (
        <div style={{
          padding: "12px",
          marginBottom: "16px",
          borderRadius: "8px",
          background: "#dcfce7",
          color: "#166534"
        }}>
          {mensagem}
        </div>
      )}

      <div className="card">
        <h3>
          <PlusCircle size={20} />
          Novo elevador
        </h3>

        {clientes.length === 0 && !carregando ? (
          <p>
            Cadastre primeiro um cliente no módulo CONNECT
            para poder vincular um elevador.
          </p>
        ) : (
          <form
            onSubmit={cadastrarElevador}
            style={{ display: "grid", gap: "14px" }}
          >
            <div>
              <label>Cliente responsável *</label>

              <select
                style={campoStyle}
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

            <div>
              <label>Identificação do elevador *</label>

              <input
                style={campoStyle}
                value={identificacao}
                onChange={event => setIdentificacao(event.target.value)}
                placeholder="Ex.: Elevador social 01"
                required
              />
            </div>

            <div>
              <label>Tipo de elevador</label>

              <select
                style={campoStyle}
                value={tipo}
                onChange={event => setTipo(event.target.value)}
              >
                <option value="passenger">Passageiros</option>
                <option value="cargo">Carga</option>
              </select>
            </div>

            <div>
              <label>Fabricante</label>

              <input
                style={campoStyle}
                value={fabricante}
                onChange={event => setFabricante(event.target.value)}
                placeholder="Fabricante"
              />
            </div>

            <div>
              <label>Modelo</label>

              <input
                style={campoStyle}
                value={modelo}
                onChange={event => setModelo(event.target.value)}
                placeholder="Modelo do elevador"
              />
            </div>

            <div>
              <label>Número de série</label>

              <input
                style={campoStyle}
                value={numeroSerie}
                onChange={event => setNumeroSerie(event.target.value)}
                placeholder="Número de série"
              />
            </div>

            <div>
              <label>Estado atual</label>

              <select
                style={campoStyle}
                value={status}
                onChange={event => setStatus(event.target.value)}
              >
                <option value="unknown">Não verificado</option>
                <option value="operational">Em operação</option>
                <option value="unavailable">Indisponível</option>
                <option value="under_review">Em análise</option>
              </select>
            </div>

            <button
              className="primary"
              type="submit"
              disabled={salvando || carregando || !companyId}
            >
              <Save size={18} />
              {salvando ? "Salvando..." : "Cadastrar elevador"}
            </button>
          </form>
        )}
      </div>

      <div className="card">
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap"
        }}>
          <h3>
            <Building2 size={20} />
            Elevadores cadastrados
          </h3>

          <button
            className="nav-button"
            onClick={carregarDados}
            disabled={carregando}
          >
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>

        <div style={{ position: "relative", margin: "14px 0" }}>
          <Search
            size={18}
            style={{
              position: "absolute",
              left: "12px",
              top: "18px"
            }}
          />

          <input
            style={{
              ...campoStyle,
              paddingLeft: "40px",
              paddingRight: "40px"
            }}
            value={pesquisa}
            onChange={event => setPesquisa(event.target.value)}
            placeholder="Pesquisar por elevador, cliente, fabricante, modelo ou série..."
          />

          {pesquisa && (
            <button
              type="button"
              onClick={() => setPesquisa("")}
              aria-label="Limpar pesquisa"
              style={{
                position: "absolute",
                right: "8px",
                top: "12px",
                border: 0,
                background: "transparent",
                cursor: "pointer"
              }}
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
            <p>
              Exibindo {elevadoresFiltrados.length} de {elevadores.length} elevadores
            </p>

            {elevadoresFiltrados.map(elevador => (
              <div className="card" key={elevador.id}>
                <strong>{elevador.identification}</strong>
                <p>Cliente: {nomeCliente(elevador.client_id)}</p>
                <p>Tipo: {nomeTipo(elevador.elevator_type)}</p>
                <p>Fabricante: {elevador.manufacturer || "Não informado"}</p>
                <p>Modelo: {elevador.model || "Não informado"}</p>
                <p>Estado: {nomeStatus(elevador.status)}</p>

                <button
                  className="primary"
                  onClick={() => abrirFicha(elevador)}
                  style={{ marginTop: "10px" }}
                >
                  <FileText size={18} />
                  Abrir ficha técnica
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
