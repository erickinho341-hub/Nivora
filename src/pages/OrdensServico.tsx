
import { useEffect, useState, type FormEvent } from "react";
import {
  ClipboardList,
  RefreshCw,
  Plus,
  AlertTriangle
} from "lucide-react";
import { database } from "../lib/database";

type Cliente = {
  id: string;
  name: string;
};

type Elevador = {
  id: string;
  identification: string;
  client_id: string;
};

type Tecnico = {
  id: string;
  name: string;
  status: string;
};

type Ordem = {
  id: string;
  client_id: string;
  elevator_id: string;
  technician_id: string | null;
  type: string;
  status: string;
  title: string;
  description: string | null;
  urgency: string;
  scheduled_at: string | null;
  created_at: string;
};

const formularioInicial = {
  tipo: "corrective",
  clienteId: "",
  elevadorId: "",
  tecnicoId: "",
  titulo: "",
  descricao: "",
  urgencia: "P2",
  agendamento: ""
};

function formatarData(data: string | null) {
  if (!data) return "Não agendada";

  return new Date(data).toLocaleString("pt-BR");
}

function nomeTipo(tipo: string) {
  if (tipo === "passenger_trapped") return "Passageiro preso";
  if (tipo === "corrective") return "Corretiva";
  return "Preventiva";
}

function nomeStatus(status: string) {
  const nomes: Record<string, string> = {
    pending: "Pendente",
    assigned: "Atribuída",
    in_progress: "Em andamento",
    completed: "Concluída",
    cancelled: "Cancelada"
  };

  return nomes[status] || status;
}

export default function OrdensServico() {
  const [empresaId, setEmpresaId] = useState("");
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [elevadores, setElevadores] = useState<Elevador[]>([]);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [ordens, setOrdens] = useState<Ordem[]>([]);

  const [form, setForm] = useState(formularioInicial);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    void carregarDados();
  }, []);

  async function carregarDados() {
    const db = database;

    if (!db) {
      setErro("Supabase não configurado.");
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const {
        data: { user },
        error: erroUsuario
      } = await db.auth.getUser();

      if (erroUsuario || !user) {
        throw new Error("Usuário não autenticado.");
      }

      const { data: membro, error: erroMembro } = await db
        .from("company_members")
        .select("company_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (erroMembro) throw erroMembro;

      if (!membro?.company_id) {
        throw new Error("Nenhuma empresa vinculada ao usuário.");
      }

      const idEmpresa = membro.company_id;
      setEmpresaId(idEmpresa);

      const [
        resultadoClientes,
        resultadoElevadores,
        resultadoTecnicos,
        resultadoOrdens
      ] = await Promise.all([
        db
          .from("clients")
          .select("id, name")
          .eq("company_id", idEmpresa)
          .order("name"),

        db
          .from("elevators")
          .select("id, identification, client_id")
          .eq("company_id", idEmpresa)
          .order("identification"),

        db
          .from("technicians")
          .select("id, name, status")
          .eq("company_id", idEmpresa)
          .eq("status", "active")
          .order("name"),

        db
          .from("maintenance_orders")
          .select("*")
          .eq("company_id", idEmpresa)
          .order("created_at", { ascending: false })
      ]);

      if (resultadoClientes.error) throw resultadoClientes.error;
      if (resultadoElevadores.error) throw resultadoElevadores.error;
      if (resultadoTecnicos.error) throw resultadoTecnicos.error;
      if (resultadoOrdens.error) throw resultadoOrdens.error;

      setClientes(resultadoClientes.data || []);
      setElevadores(resultadoElevadores.data || []);
      setTecnicos(resultadoTecnicos.data || []);
      setOrdens(resultadoOrdens.data || []);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar as ordens."
      );
    } finally {
      setCarregando(false);
    }
  }

  function atualizarCampo(campo: string, valor: string) {
    setForm(atual => ({
      ...atual,
      [campo]: valor,
      ...(campo === "tipo" && valor === "passenger_trapped"
        ? { urgencia: "P1" }
        : {}),
      ...(campo === "clienteId"
        ? { elevadorId: "" }
        : {})
    }));
  }

  const elevadoresDoCliente = elevadores.filter(
    elevador => elevador.client_id === form.clienteId
  );

  async function criarOrdem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const db = database;

    if (!db || !empresaId) return;

    if (!form.clienteId || !form.elevadorId || !form.titulo.trim()) {
      setErro("Preencha o cliente, o elevador e o título.");
      return;
    }

    if (form.tipo === "passenger_trapped" && !form.tecnicoId) {
      setErro("Selecione o técnico responsável pelo atendimento.");
      return;
    }

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const dados = {
        company_id: empresaId,
        client_id: form.clienteId,
        elevator_id: form.elevadorId,
        technician_id: form.tecnicoId || null,
        type: form.tipo,
        status: "pending",
        title: form.titulo.trim(),
        description: form.descricao.trim() || null,
        urgency: form.tipo === "passenger_trapped"
          ? "P1"
          : form.urgencia,
        scheduled_at: form.agendamento
          ? new Date(form.agendamento).toISOString()
          : null
      };

      const { error } = await db
        .from("maintenance_orders")
        .insert(dados);

      if (error) throw error;

      setMensagem("Ordem de serviço criada com sucesso.");
      setForm(formularioInicial);
      setMostrarFormulario(false);

      await carregarDados();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível criar a ordem."
      );
    } finally {
      setSalvando(false);
    }
  }

  function obterNomeCliente(id: string) {
    return clientes.find(item => item.id === id)?.name || "Cliente";
  }

  function obterNomeElevador(id: string) {
    return elevadores.find(item => item.id === id)?.identification || "Elevador";
  }

  function obterNomeTecnico(id: string | null) {
    if (!id) return "Aguardando designação";

    return tecnicos.find(item => item.id === id)?.name ||
      "Técnico não localizado";
  }

  if (carregando) {
    return (
      <div className="module-page">
        <RefreshCw size={24} />
        <p>Carregando ordens de serviço...</p>
      </div>
    );
  }

  return (
    <div className="module-page">
      <h2>Ordens de serviço</h2>

      <p>
        Abertura e acompanhamento de atendimentos corretivos.
      </p>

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

      <div className="card">
        <strong>Total de ordens: {ordens.length}</strong>
        <p>
          Pendentes:{" "}
          {ordens.filter(item => item.status === "pending").length}
        </p>
        <p>
          Em andamento:{" "}
          {ordens.filter(item => item.status === "in_progress").length}
        </p>
      </div>

      <button
        type="button"
        className="primary"
        onClick={() => setMostrarFormulario(valor => !valor)}
      >
        <Plus size={18} />
        {mostrarFormulario ? "Fechar formulário" : "Nova ordem de serviço"}
      </button>

      {mostrarFormulario && (
        <form className="card" onSubmit={criarOrdem}>
          <h3>Nova ordem</h3>

          <label>Tipo de atendimento</label>
          <select
            value={form.tipo}
            onChange={event => atualizarCampo("tipo", event.target.value)}
          >
            <option value="corrective">Manutenção corretiva</option>
            <option value="passenger_trapped">Passageiro preso</option>
          </select>

          {form.tipo === "passenger_trapped" && (
            <div className="card" style={{ color: "#dc2626" }}>
              <AlertTriangle size={20} />
              <strong>Atendimento de emergência — P1</strong>
              <p>
                Acione imediatamente a equipe responsável e os serviços
                de emergência quando necessário. O registro no NIVORA
                não substitui o atendimento de emergência.
              </p>
            </div>
          )}

          <label>Cliente</label>
          <select
            value={form.clienteId}
            onChange={event => atualizarCampo("clienteId", event.target.value)}
            required
          >
            <option value="">Selecione o cliente</option>
            {clientes.map(cliente => (
              <option key={cliente.id} value={cliente.id}>
                {cliente.name}
              </option>
            ))}
          </select>

          <label>Elevador</label>
          <select
            value={form.elevadorId}
            onChange={event => atualizarCampo("elevadorId", event.target.value)}
            required
            disabled={!form.clienteId}
          >
            <option value="">Selecione o elevador</option>
            {elevadoresDoCliente.map(elevador => (
              <option key={elevador.id} value={elevador.id}>
                {elevador.identification}
              </option>
            ))}
          </select>

          <label>Técnico responsável</label>
          <select
            value={form.tecnicoId}
            onChange={event => atualizarCampo("tecnicoId", event.target.value)}
            required={form.tipo === "passenger_trapped"}
          >
            <option value="">Aguardando designação</option>
            {tecnicos.map(tecnico => (
              <option key={tecnico.id} value={tecnico.id}>
                {tecnico.name}
              </option>
            ))}
          </select>

          {form.tipo === "corrective" && (
            <>
              <label>Prioridade</label>
              <select
                value={form.urgencia}
                onChange={event => atualizarCampo("urgencia", event.target.value)}
              >
                <option value="P2">P2 - Alta</option>
                <option value="P3">P3 - Normal</option>
                <option value="P4">P4 - Baixa</option>
              </select>
            </>
          )}

          {form.tipo === "corrective" && (
            <>
              <label>Agendamento (opcional)</label>
              <input
                type="datetime-local"
                value={form.agendamento}
                onChange={event => atualizarCampo("agendamento", event.target.value)}
              />
            </>
          )}

          <label>Título da ordem</label>
          <input
            value={form.titulo}
            onChange={event => atualizarCampo("titulo", event.target.value)}
            placeholder="Ex.: Elevador apresenta falha de funcionamento"
            required
          />

          <label>Descrição da ocorrência</label>
          <textarea
            value={form.descricao}
            onChange={event => atualizarCampo("descricao", event.target.value)}
            rows={4}
            placeholder="Descreva o problema relatado ou identificado."
          />

          <button
            type="submit"
            className="primary"
            disabled={salvando}
          >
            {salvando ? "Salvando ordem..." : "Criar ordem de serviço"}
          </button>
        </form>
      )}

      <h3>Histórico de ordens</h3>

      {ordens.length === 0 && (
        <div className="card">
          <ClipboardList size={28} />
          <p>Nenhuma ordem de serviço cadastrada.</p>
        </div>
      )}

      {ordens.map(ordem => (
        <div className="card" key={ordem.id}>
          <strong>{ordem.title}</strong>

          <p>Tipo: {nomeTipo(ordem.type)}</p>
          <p>Cliente: {obterNomeCliente(ordem.client_id)}</p>
          <p>Elevador: {obterNomeElevador(ordem.elevator_id)}</p>
          <p>Técnico: {obterNomeTecnico(ordem.technician_id)}</p>
          <p>Prioridade: {ordem.urgency}</p>
          <p>Status: {nomeStatus(ordem.status)}</p>
          <p>Abertura: {formatarData(ordem.created_at)}</p>
          <p>Agendamento: {formatarData(ordem.scheduled_at)}</p>

          {ordem.description && (
            <p>{ordem.description}</p>
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={() => void carregarDados()}
      >
        <RefreshCw size={16} />
        Atualizar ordens
      </button>
    </div>
  );
}
