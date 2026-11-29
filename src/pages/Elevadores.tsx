
import { useEffect, useState } from "react";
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
  AlertTriangle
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

interface Ocorrencia {
  id: string;
  event_type: string;
  description: string;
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

  const [elevadorSelecionado, setElevadorSelecionado] =
    useState<Elevador | null>(null);

  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [ordens, setOrdens] = useState<OrdemManutencao[]>([]);

  const [tipoOcorrencia, setTipoOcorrencia] = useState(
    "Falha intermitente"
  );
  const [descricaoOcorrencia, setDescricaoOcorrencia] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [carregandoFicha, setCarregandoFicha] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvandoOcorrencia, setSalvandoOcorrencia] = useState(false);

  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function carregarDados() {
    if (!database) {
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
      } = await database.auth.getUser();

      if (userError || !user) {
        throw new Error("Usuário não autenticado.");
      }

      const { data: vinculo, error: vinculoError } =
        await database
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
        await database
          .from("clients")
          .select("id, name")
          .eq("company_id", vinculo.company_id)
          .order("name");

      if (clientesError) throw clientesError;

      setClientes((clientesData || []) as Cliente[]);

      const { data: elevadoresData, error: elevadoresError } =
        await database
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
    if (!database || !companyId) return;

    setElevadorSelecionado(elevador);
    setOcorrencias([]);
    setOrdens([]);
    setErro("");
    setMensagem("");
    setCarregandoFicha(true);

    try {
      const [eventosResult, ordensResult] = await Promise.all([
        database
          .from("technical_events")
          .select("id, event_type, description, created_at")
          .eq("company_id", companyId)
          .eq("elevator_id", elevador.id)
          .order("created_at", { ascending: false }),

        database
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

      setOcorrencias((eventosResult.data || []) as Ocorrencia[]);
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

  async function registrarOcorrencia(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!database || !companyId || !elevadorSelecionado) {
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
      const { error } = await database
        .from("technical_events")
        .insert({
          company_id: companyId,
          client_id: elevadorSelecionado.client_id,
          elevator_id: elevadorSelecionado.id,
          event_type: tipoOcorrencia,
          description: descricaoOcorrencia.trim()
        });

      if (error) throw error;

      setDescricaoOcorrencia("");
      setTipoOcorrencia("Falha intermitente");
      setMensagem("Ocorrência registrada com sucesso!");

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

  async function cadastrarElevador(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!database || !companyId) {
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
      const { error } = await database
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

  function nomeCliente(id: string) {
    return clientes.find(cliente => cliente.id === id)?.name
      || "Cliente não encontrado";
  }

  if (elevadorSelecionado) {
    const elevador = elevadorSelecionado;

    return (
      <section className="module-page">
        <button
          className="nav-button"
          onClick={() => {
            setElevadorSelecionado(null);
            setErro("");
            setMensagem("");
          }}
        >
          <ArrowLeft size={18} />
          Voltar aos elevadores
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
          <div
            style={{
              padding: "12px",
              marginBottom: "16px",
              borderRadius: "8px",
              background: "#fee2e2",
              color: "#991b1b"
            }}
          >
            {erro}
          </div>
        )}

        {mensagem && (
          <div
            style={{
              padding: "12px",
              marginBottom: "16px",
              borderRadius: "8px",
              background: "#dcfce7",
              color: "#166534"
            }}
          >
            {mensagem}
          </div>
        )}

        <div className="card">
          <h3>
            <AlertTriangle size={20} />
            Registrar ocorrência
          </h3>

          <p>
            Registre problemas relatados ou observados, inclusive
            falhas intermitentes que já desapareceram.
          </p>

          <form
            onSubmit={registrarOcorrencia}
            style={{
              display: "grid",
              gap: "14px"
            }}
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
                <option value="Problema na porta">Problema na porta</option>
                <option value="Ruído ou vibração">Ruído ou vibração</option>
                <option value="Problema de nivelamento">Problema de nivelamento</option>
                <option value="Relato de passageiro">Relato de passageiro</option>
                <option value="Outro">Outro</option>
              </select>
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
                onChange={event =>
                  setDescricaoOcorrencia(event.target.value)
                }
                placeholder="Descreva o que aconteceu, quando foi percebido e as informações relatadas..."
                required
              />
            </div>

            <button
              className="primary"
              type="submit"
              disabled={salvandoOcorrencia || carregandoFicha}
            >
              <Save size={18} />
              {salvandoOcorrencia
                ? "Registrando..."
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
                <p>Nenhuma ocorrência registrada para este elevador.</p>
              ) : (
                <>
                  <p>Total de ocorrências: {ocorrencias.length}</p>

                  {ocorrencias.map(ocorrencia => (
                    <div className="card" key={ocorrencia.id}>
                      <strong>{ocorrencia.event_type}</strong>
                      <p>{ocorrencia.description}</p>
                      <small>
                        {formatarData(ocorrencia.created_at)}
                      </small>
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
        <div
          style={{
            padding: "12px",
            marginBottom: "16px",
            borderRadius: "8px",
            background: "#fee2e2",
            color: "#991b1b"
          }}
        >
          {erro}
        </div>
      )}

      {mensagem && (
        <div
          style={{
            padding: "12px",
            marginBottom: "16px",
            borderRadius: "8px",
            background: "#dcfce7",
            color: "#166534"
          }}
        >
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
            style={{
              display: "grid",
              gap: "14px"
            }}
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
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px"
          }}
        >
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

        {carregando ? (
          <p>Carregando elevadores...</p>
        ) : elevadores.length === 0 ? (
          <p>Nenhum elevador cadastrado nesta empresa.</p>
        ) : (
          <>
            <p>Total de elevadores: {elevadores.length}</p>

            {elevadores.map(elevador => (
              <div className="card" key={elevador.id}>
                <strong>{elevador.identification}</strong>
                <p>Cliente: {nomeCliente(elevador.client_id)}</p>
                <p>Tipo: {nomeTipo(elevador.elevator_type)}</p>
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
