
import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays, ClipboardList, Plus, Layers, RefreshCw,
  Search, Users, Package, Trash2, ImagePlus, Video
} from "lucide-react";
import { database } from "../lib/database";
import EvidenciasManutencao from "./EvidenciasManutencao";

type Tecnico = { id: string; name: string };
type Elevador = { id: string; identification: string; client_id: string };
type Cliente = { id: string; name: string };

type Visita = {
  id: string;
  technician_id: string;
  elevator_id: string;
  scheduled_date: string | null;
  scheduled_time: string | null;
  frequency: string;
  status: string;
  instructions: string | null;
};

type ChecklistResultado = {
  id: string;
  plan_item_id: string;
  checklist_item_id: string;
  result: string;
  justification: string | null;
  observations: string | null;
  completed_at: string | null;
};

type ChecklistItem = {
  id: string;
  category: string;
  description: string;
};

type Peca = {
  id: string;
  plan_item_id: string;
  part_name: string;
  part_code: string | null;
  quantity: number;
  reason: string;
  notes: string | null;
  status: string;
};

type Aprovacao = {
  id: string;
  plan_item_id: string;
  decision: string;
  comments: string | null;
  reviewed_at: string;
};

type ContagemEvidencias = {
  fotos: number;
  videos: number;
};

const frequencias = ["Mensal", "Bimestral", "Trimestral", "Semestral", "Anual"];

const meses = [
  "Janeiro", "Fevereiro", "Março", "Abril",
  "Maio", "Junho", "Julho", "Agosto",
  "Setembro", "Outubro", "Novembro", "Dezembro"
];

function mensagemErro(error: unknown): string {
  if (error && typeof error === "object") {
    const item = error as {
      message?: string;
      details?: string;
      hint?: string;
      code?: string;
    };

    return [
      item.message,
      item.details ? `Detalhes: ${item.details}` : "",
      item.hint ? `Orientação: ${item.hint}` : "",
      item.code ? `Código: ${item.code}` : ""
    ].filter(Boolean).join(" | ");
  }

  return String(error);
}

function statusVisita(status: string) {
  const mapa: Record<string, string> = {
    scheduled: "Pendente",
    in_progress: "Em andamento",
    submitted: "Enviada pelo técnico",
    under_review: "Aguardando aprovação",
    approved: "Aprovada",
    returned: "Devolvida para correção",
    cancelled: "Cancelada"
  };

  return mapa[status] || status;
}

function corStatus(status: string) {
  const mapa: Record<string, string> = {
    scheduled: "#b45309",
    in_progress: "#1d4ed8",
    submitted: "#6d28d9",
    under_review: "#b45309",
    approved: "#15803d",
    returned: "#b91c1c",
    cancelled: "#91a9c1"
  };

  return mapa[status] || "#9bb1c7";
}

function statusPeca(status: string) {
  const mapa: Record<string, string> = {
    identified: "Identificada",
    awaiting_approval: "Aguardando aprovação",
    approved: "Aprovada",
    ordered: "Pedida",
    received: "Recebida",
    replacement_recorded: "Substituição registrada",
    completed: "Concluída",
    rejected: "Rejeitada"
  };

  return mapa[status] || status;
}

function resultadoChecklist(resultado: string) {
  const mapa: Record<string, string> = {
    performed: "Executado",
    not_performed: "Não executado",
    not_applicable: "Não aplicável"
  };

  return mapa[resultado] || resultado;
}

export default function Planejamento() {
  const hoje = new Date();

  const [companyId, setCompanyId] = useState("");
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [elevadores, setElevadores] = useState<Elevador[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);

  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [resultados, setResultados] = useState<ChecklistResultado[]>([]);
  const [itensChecklist, setItensChecklist] = useState<ChecklistItem[]>([]);
  const [pecas, setPecas] = useState<Peca[]>([]);
  const [aprovacoes, setAprovacoes] = useState<Aprovacao[]>([]);
  const [contagemEvidencias, setContagemEvidencias] =
    useState<Record<string, ContagemEvidencias>>({});

  const [tecnicoId, setTecnicoId] = useState("");

  const [mes, setMes] = useState(hoje.getMonth() + 1);
  const [ano, setAno] = useState(hoje.getFullYear());

  const [modo, setModo] = useState<"individual" | "lote">("individual");
  const [elevadorId, setElevadorId] = useState("");
  const [elevadoresSelecionados, setElevadoresSelecionados] = useState<string[]>([]);
  const [pesquisaElevador, setPesquisaElevador] = useState("");

  const [dataVisita, setDataVisita] = useState("");
  const [horarioVisita, setHorarioVisita] = useState("");
  const [frequencia, setFrequencia] = useState("Mensal");
  const [instrucoes, setInstrucoes] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [carregandoPainel, setCarregandoPainel] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);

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
        error: erroUsuario
      } = await database.auth.getUser();

      if (erroUsuario) throw erroUsuario;
      if (!user) throw new Error("Usuário não autenticado.");

      const { data: membro, error: erroMembro } = await database
        .from("company_members")
        .select("company_id, role")
        .eq("user_id", user.id)
        .in("role", ["administrator", "supervisor"])
        .limit(1)
        .maybeSingle();

      if (erroMembro) throw erroMembro;
      if (!membro) {
        throw new Error("Somente administradores e supervisores podem acessar o planejamento.");
      }

      setCompanyId(membro.company_id);

      const [rt, re, rc] = await Promise.all([
        database.from("technicians")
          .select("id, name")
          .eq("company_id", membro.company_id)
          .eq("status", "active")
          .order("name"),

        database.from("elevators")
          .select("id, identification, client_id")
          .eq("company_id", membro.company_id)
          .order("identification"),

        database.from("clients")
          .select("id, name")
          .eq("company_id", membro.company_id)
          .order("name")
      ]);

      if (rt.error) throw rt.error;
      if (re.error) throw re.error;
      if (rc.error) throw rc.error;

      setTecnicos(rt.data || []);
      setElevadores(re.data || []);
      setClientes(rc.data || []);

      if (!tecnicoId && rt.data?.length) {
        setTecnicoId(rt.data[0].id);
      }
    } catch (error) {
      setErro(`Erro ao carregar dados: ${mensagemErro(error)}`);
    } finally {
      setCarregando(false);
    }
  }

  async function carregarVisitas() {
    if (!database || !companyId) return;

    setCarregandoPainel(true);
    setErro("");

    try {
      const { data: planos, error: erroPlanos } = await database
        .from("maintenance_plans")
        .select("id")
        .eq("company_id", companyId)
        .eq("plan_month", mes)
        .eq("plan_year", ano);

      if (erroPlanos) throw erroPlanos;

      const idsPlanos = (planos || []).map(item => item.id);

      if (!idsPlanos.length) {
        setVisitas([]);
        setResultados([]);
        setItensChecklist([]);
        setPecas([]);
        setAprovacoes([]);
        setContagemEvidencias({});
        return;
      }

      const { data: lista, error: erroLista } = await database
        .from("maintenance_plan_items")
        .select("id, technician_id, elevator_id, scheduled_date, scheduled_time, frequency, status, instructions")
        .eq("company_id", companyId)
        .in("plan_id", idsPlanos)
        .order("scheduled_date", { ascending: true, nullsFirst: false });

      if (erroLista) throw erroLista;

      const listaVisitas = (lista || []) as Visita[];
      setVisitas(listaVisitas);

      const idsVisitas = listaVisitas.map(item => item.id);

      if (!idsVisitas.length) {
        setResultados([]);
        setItensChecklist([]);
        setPecas([]);
        setAprovacoes([]);
        setContagemEvidencias({});
        return;
      }

      const [rr, rp, ra, rm] = await Promise.all([
        database.from("maintenance_checklist_results")
          .select("*")
          .eq("company_id", companyId)
          .in("plan_item_id", idsVisitas),

        database.from("maintenance_parts")
          .select("*")
          .eq("company_id", companyId)
          .in("plan_item_id", idsVisitas),

        database.from("maintenance_approvals")
          .select("*")
          .eq("company_id", companyId)
          .in("plan_item_id", idsVisitas),

        database.from("maintenance_media")
          .select("plan_item_id, media_type")
          .eq("company_id", companyId)
          .in("plan_item_id", idsVisitas)
      ]);

      if (rr.error) throw rr.error;
      if (rp.error) throw rp.error;
      if (ra.error) throw ra.error;
      if (rm.error) throw rm.error;

      const listaResultados = (rr.data || []) as ChecklistResultado[];

      setResultados(listaResultados);
      setPecas((rp.data || []) as Peca[]);
      setAprovacoes((ra.data || []) as Aprovacao[]);

      const contagens: Record<string, ContagemEvidencias> = {};

      for (const visitaId of idsVisitas) {
        contagens[visitaId] = { fotos: 0, videos: 0 };
      }

      for (const item of rm.data || []) {
        if (!contagens[item.plan_item_id]) {
          contagens[item.plan_item_id] = { fotos: 0, videos: 0 };
        }

        if (item.media_type === "photo") {
          contagens[item.plan_item_id].fotos++;
        } else if (item.media_type === "video") {
          contagens[item.plan_item_id].videos++;
        }
      }

      setContagemEvidencias(contagens);

      const idsChecklist = [
        ...new Set(listaResultados.map(item => item.checklist_item_id))
      ];

      if (idsChecklist.length) {
        const { data, error } = await database
          .from("maintenance_checklist_items")
          .select("id, category, description")
          .in("id", idsChecklist);

        if (error) throw error;
        setItensChecklist((data || []) as ChecklistItem[]);
      } else {
        setItensChecklist([]);
      }
    } catch (error) {
      setErro(`Erro ao carregar acompanhamento: ${mensagemErro(error)}`);
    } finally {
      setCarregandoPainel(false);
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  useEffect(() => {
    if (companyId) void carregarVisitas();
  }, [companyId, mes, ano]);

  const visitasDoTecnico = visitas.filter(
    visita => visita.technician_id === tecnicoId
  );

  const elevadoresFiltrados = elevadores.filter(elevador => {
    const cliente = clientes.find(item => item.id === elevador.client_id)?.name || "";
    return `${elevador.identification} ${cliente}`
      .toLowerCase()
      .includes(pesquisaElevador.toLowerCase().trim());
  });

  function nomeCliente(clientId: string) {
    return clientes.find(item => item.id === clientId)?.name ||
      "Cliente não identificado";
  }

  function nomeElevador(id: string) {
    return elevadores.find(item => item.id === id)?.identification ||
      "Elevador não identificado";
  }

  function nomeChecklist(id: string) {
    const item = itensChecklist.find(checklist => checklist.id === id);
    return item ? `${item.category} — ${item.description}` : "Item de checklist";
  }

  function alternarElevador(id: string) {
    setElevadoresSelecionados(atual =>
      atual.includes(id)
        ? atual.filter(item => item !== id)
        : [...atual, id]
    );
  }

  function dataDentroDoMes(data: string) {
    const valor = new Date(`${data}T12:00:00`);
    return !Number.isNaN(valor.getTime()) &&
      valor.getMonth() + 1 === mes &&
      valor.getFullYear() === ano;
  }

  function existeConflito(elevador: string, data: string, horario: string) {
    if (!data) return false;

    return visitasDoTecnico.some(visita => {
      if (
        visita.elevator_id !== elevador ||
        visita.scheduled_date !== data ||
        visita.status === "cancelled"
      ) return false;

      if (horario && visita.scheduled_time) {
        return horario === visita.scheduled_time;
      }

      return true;
    });
  }

  async function obterOuCriarPlano(): Promise<string> {
    if (!database) throw new Error("Banco de dados não configurado.");

    const { data: existente, error: erroBusca } = await database
      .from("maintenance_plans")
      .select("id")
      .eq("company_id", companyId)
      .eq("technician_id", tecnicoId)
      .eq("plan_month", mes)
      .eq("plan_year", ano)
      .maybeSingle();

    if (erroBusca) throw erroBusca;
    if (existente) return existente.id;

    const {
      data: { user },
      error: erroUsuario
    } = await database.auth.getUser();

    if (erroUsuario) throw erroUsuario;

    const { data, error } = await database
      .from("maintenance_plans")
      .insert({
        company_id: companyId,
        technician_id: tecnicoId,
        plan_month: mes,
        plan_year: ano,
        status: "draft",
        created_by: user?.id || null
      })
      .select("id")
      .single();

    if (error) throw error;
    return data.id;
  }

  async function criarVisitas(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setMensagem("");

    if (!database || !companyId) {
      setErro("Não foi possível conectar ao banco de dados.");
      return;
    }

    if (!tecnicoId) {
      setErro("Selecione um técnico.");
      return;
    }

    const selecionados = modo === "individual"
      ? (elevadorId ? [elevadorId] : [])
      : elevadoresSelecionados;

    if (!selecionados.length) {
      setErro("Selecione pelo menos um elevador.");
      return;
    }

    if (dataVisita && !dataDentroDoMes(dataVisita)) {
      setErro("A data precisa pertencer ao mês do planejamento.");
      return;
    }

    if (horarioVisita && !dataVisita) {
      setErro("Informe a data quando preencher um horário.");
      return;
    }

    for (const id of selecionados) {
      if (existeConflito(id, dataVisita, horarioVisita)) {
        setErro("Já existe uma visita para esse elevador nessa data e horário, ou não há horário suficiente para distinguir o agendamento.");
        return;
      }
    }

    setSalvando(true);

    try {
      const planId = await obterOuCriarPlano();

      const registros = selecionados.map(id => ({
        company_id: companyId,
        plan_id: planId,
        technician_id: tecnicoId,
        elevator_id: id,
        scheduled_date: dataVisita || null,
        scheduled_time: horarioVisita || null,
        frequency: frequencia,
        status: "scheduled",
        instructions: instrucoes.trim() || null
      }));

      const { error } = await database
        .from("maintenance_plan_items")
        .insert(registros);

      if (error) throw error;

      setMensagem(
        registros.length === 1
          ? "Visita adicionada ao planejamento."
          : `${registros.length} visitas adicionadas ao planejamento.`
      );

      setElevadorId("");
      setElevadoresSelecionados([]);
      setPesquisaElevador("");
      setDataVisita("");
      setHorarioVisita("");
      setInstrucoes("");

      await carregarVisitas();
    } catch (error) {
      setErro(`Erro ao salvar planejamento: ${mensagemErro(error)}`);
    } finally {
      setSalvando(false);
    }
  }

  async function excluirVisita(visita: Visita) {
    if (!database || !companyId) return;

    if (visita.status !== "scheduled") {
      setErro("Só é possível excluir uma manutenção que ainda esteja pendente e não iniciada.");
      return;
    }

    const confirmar = window.confirm(
      "Deseja realmente excluir esta manutenção do planejamento? Essa ação não poderá ser desfeita."
    );

    if (!confirmar) return;

    setErro("");
    setMensagem("");
    setExcluindoId(visita.id);

    try {
      const [checklist, pecasRegistradas, historico, evidencias] = await Promise.all([
        database.from("maintenance_checklist_results")
          .select("id")
          .eq("company_id", companyId)
          .eq("plan_item_id", visita.id)
          .limit(1),

        database.from("maintenance_parts")
          .select("id")
          .eq("company_id", companyId)
          .eq("plan_item_id", visita.id)
          .limit(1),

        database.from("maintenance_approvals")
          .select("id")
          .eq("company_id", companyId)
          .eq("plan_item_id", visita.id)
          .limit(1),

        database.from("maintenance_media")
          .select("id")
          .eq("company_id", companyId)
          .eq("plan_item_id", visita.id)
          .limit(1)
      ]);

      if (checklist.error) throw checklist.error;
      if (pecasRegistradas.error) throw pecasRegistradas.error;
      if (historico.error) throw historico.error;
      if (evidencias.error) throw evidencias.error;

      if (
        (checklist.data || []).length ||
        (pecasRegistradas.data || []).length ||
        (historico.data || []).length ||
        (evidencias.data || []).length
      ) {
        throw new Error(
          "Esta manutenção já possui registros ou evidências. Para preservar o histórico, ela não pode ser excluída."
        );
      }

      const { data, error } = await database
        .from("maintenance_plan_items")
        .delete()
        .eq("id", visita.id)
        .eq("company_id", companyId)
        .eq("status", "scheduled")
        .select("id");

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error(
          "A manutenção não foi excluída. Ela pode ter sido iniciada ou alterada por outro usuário."
        );
      }

      setMensagem("Manutenção excluída do planejamento.");
      await carregarVisitas();
    } catch (error) {
      setErro(`Não foi possível excluir: ${mensagemErro(error)}`);
    } finally {
      setExcluindoId(null);
    }
  }

  function contarStatus(id: string, status: string) {
    return visitas.filter(
      visita => visita.technician_id === id && visita.status === status
    ).length;
  }

  function quantidadePecas(visitaId: string) {
    return pecas.filter(item => item.plan_item_id === visitaId).length;
  }

  function possuiPecaPendente(visitaId: string) {
    return pecas.some(item =>
      item.plan_item_id === visitaId &&
      ["identified", "awaiting_approval", "approved", "ordered"].includes(item.status)
    );
  }

  function quantidadeFotos(visitaId: string) {
    return contagemEvidencias[visitaId]?.fotos || 0;
  }

  function quantidadeVideos(visitaId: string) {
    return contagemEvidencias[visitaId]?.videos || 0;
  }

  const tecnicoSelecionado = tecnicos.find(item => item.id === tecnicoId);

  return (
    <div className="module-page">
      <div className="welcome">
        <span>NIVORA TECH</span>
        <h2>Planejamento mensal</h2>
        <p>Organize e acompanhe as manutenções de cada técnico.</p>
      </div>

      {erro && (
        <div className="card" style={{ color: "#ff9da9", overflowWrap: "anywhere" }}>
          {erro}
        </div>
      )}

      {mensagem && (
        <div className="card" style={{ color: "#82e6b2" }}>
          {mensagem}
        </div>
      )}

      <div className="card">
        <h3><CalendarDays size={20} /> Período do planejamento</h3>

        {carregando ? (
          <p>Carregando dados...</p>
        ) : (
          <>
            <label>Mês</label>
            <select value={mes} onChange={event => setMes(Number(event.target.value))}>
              {meses.map((nome, index) => (
                <option key={nome} value={index + 1}>{nome}</option>
              ))}
            </select>

            <label>Ano</label>
            <input
              type="number"
              min="2026"
              max="2100"
              value={ano}
              onChange={event => setAno(Number(event.target.value))}
            />
          </>
        )}
      </div>

      <div className="card">
        <h3><Users size={20} /> Acompanhamento da equipe</h3>
        <p>Selecione um técnico para visualizar suas manutenções.</p>

        {carregandoPainel && <p>Atualizando informações...</p>}

        {tecnicos.length === 0 ? (
          <p>Nenhum técnico ativo cadastrado.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {tecnicos.map(tecnico => {
              const total = visitas.filter(
                item => item.technician_id === tecnico.id
              ).length;

              const selecionado = tecnicoId === tecnico.id;

              return (
                <button
                  key={tecnico.id}
                  type="button"
                  onClick={() => setTecnicoId(tecnico.id)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: 14,
                    borderRadius: 10,
                    border: selecionado ? "2px solid #2563eb" : "1px solid #d1d5db",
                    background: selecionado ? "#123b5a" : "#0b1d30",
                    color: "#e4effa",
                    cursor: "pointer"
                  }}
                >
                  <strong>{tecnico.name}</strong>
                  <span style={{ display: "block", fontSize: 13, marginTop: 4 }}>
                    {total} manutenção(ões) no período
                  </span>
                  <span style={{ display: "block", fontSize: 12, marginTop: 5, color: "#91a9c1" }}>
                    {contarStatus(tecnico.id, "scheduled")} pendentes ·{" "}
                    {contarStatus(tecnico.id, "in_progress")} em andamento ·{" "}
                    {contarStatus(tecnico.id, "approved")} aprovadas
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="card">
        <h3><ClipboardList size={20} /> Manutenções do técnico</h3>

        {tecnicoSelecionado && (
          <p>Responsável: <strong>{tecnicoSelecionado.name}</strong></p>
        )}

        <button
          type="button"
          className="nav-button"
          onClick={() => void carregarVisitas()}
          disabled={carregandoPainel}
        >
          <RefreshCw size={16} /> Atualizar lista
        </button>

        <p style={{ fontSize: 12, color: "#91a9c1" }}>
          Toque em uma manutenção para abrir os detalhes. Deslize dentro da lista para ver as demais.
        </p>

        <div
          style={{
            height: 170,
            maxHeight: 170,
            overflowY: "auto",
            WebkitOverflowScrolling: "touch",
            overscrollBehaviorY: "contain",
            touchAction: "pan-y",
            display: "flex",
            flexDirection: "column",
            gap: 8,
            marginTop: 12,
            padding: "2px 5px 8px 2px",
            border: "1px solid rgba(117,163,204,.2)",
            borderRadius: 10,
            scrollbarWidth: "thin"
          }}
        >
          {!tecnicoId ? (
            <p>Selecione um técnico.</p>
          ) : visitasDoTecnico.length === 0 ? (
            <p style={{ padding: 10 }}>
              Nenhuma manutenção cadastrada para este técnico neste período.
            </p>
          ) : (
            visitasDoTecnico.map(visita => {
              const pecasVisita = pecas.filter(
                item => item.plan_item_id === visita.id
              );

              const resultadosVisita = resultados.filter(
                item => item.plan_item_id === visita.id
              );

              const aprovacoesVisita = aprovacoes.filter(
                item => item.plan_item_id === visita.id
              );

              const clienteId = elevadores.find(
                item => item.id === visita.elevator_id
              )?.client_id || "";

              const fotos = quantidadeFotos(visita.id);
              const videos = quantidadeVideos(visita.id);

              return (
                <details
                  key={visita.id}
                  style={{
                    border: "1px solid #d1d5db",
                    borderRadius: 10,
                    background: "#0b1d30",
                    overflow: "hidden",
                    flexShrink: 0
                  }}
                >
                  <summary
                    style={{
                      listStyle: "none",
                      cursor: "pointer",
                      padding: 12,
                      color: "#e4effa",
                      WebkitTapHighlightColor: "transparent",
                      userSelect: "none"
                    }}
                  >
                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8
                    }}>
                      <strong>{nomeElevador(visita.elevator_id)}</strong>
                      <span style={{
                        color: corStatus(visita.status),
                        fontSize: 12,
                        fontWeight: 700,
                        whiteSpace: "nowrap"
                      }}>
                        {statusVisita(visita.status)}
                      </span>
                    </div>

                    <small style={{ display: "block", color: "#91a9c1", marginTop: 5 }}>
                      {nomeCliente(clienteId)}
                    </small>

                    <div style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginTop: 9
                    }}>
                      <small style={{ color: "#9bb1c7" }}>
                        {visita.scheduled_date
                          ? new Date(`${visita.scheduled_date}T12:00:00`).toLocaleDateString("pt-BR")
                          : "Data a definir"}
                        {" · "}
                        {visita.scheduled_time || "Horário a definir"}
                      </small>

                      {possuiPecaPendente(visita.id) ? (
                        <span style={{
                          color: "#b91c1c",
                          background: "#fee2e2",
                          borderRadius: 20,
                          padding: "4px 8px",
                          fontSize: 11,
                          fontWeight: 700
                        }}>
                          <Package size={12} style={{ display: "inline", verticalAlign: "middle" }} /> Peça para trocar
                        </span>
                      ) : (
                        <span style={{ color: "#91a9c1", fontSize: 11 }}>
                          {quantidadePecas(visita.id) > 0
                            ? "Peças registradas"
                            : "Sem peças solicitadas"}
                        </span>
                      )}
                    </div>

                    <div style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 12,
                      marginTop: 8,
                      color: "#9bb1c7",
                      fontSize: 11
                    }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <ImagePlus size={13} />
                        {fotos} foto(s)
                      </span>

                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Video size={13} />
                        {videos} vídeo(s)
                      </span>
                    </div>
                  </summary>

                  <div style={{
                    borderTop: "1px solid rgba(117,163,204,.2)",
                    padding: 12,
                    background: "#0b1d30"
                  }}>
                    <p><strong>Frequência:</strong> {visita.frequency}</p>
                    <p><strong>Status:</strong> {statusVisita(visita.status)}</p>

                    {visita.instructions && (
                      <p><strong>Instruções:</strong> {visita.instructions}</p>
                    )}

                    <h4><ClipboardList size={16} /> Checklist ({resultadosVisita.length})</h4>

                    {resultadosVisita.length === 0 ? (
                      <p>Checklist ainda não preenchido.</p>
                    ) : (
                      resultadosVisita.map(resultado => (
                        <div key={resultado.id} style={{
                          padding: "8px 0",
                          borderTop: "1px solid rgba(117,163,204,.2)"
                        }}>
                          <strong>{nomeChecklist(resultado.checklist_item_id)}</strong>
                          <p>Resultado: {resultadoChecklist(resultado.result)}</p>
                          {resultado.justification && <p>Justificativa: {resultado.justification}</p>}
                          {resultado.observations && <p>Observações: {resultado.observations}</p>}
                          {resultado.completed_at && (
                            <small>
                              Registrado em: {new Date(resultado.completed_at).toLocaleString("pt-BR")}
                            </small>
                          )}
                        </div>
                      ))
                    )}

                    <h4><Package size={16} /> Peças ({pecasVisita.length})</h4>

                    {pecasVisita.length === 0 ? (
                      <p>Nenhuma peça solicitada.</p>
                    ) : (
                      pecasVisita.map(peca => (
                        <div key={peca.id} style={{
                          padding: "8px 0",
                          borderTop: "1px solid rgba(117,163,204,.2)"
                        }}>
                          <strong>{peca.part_name}</strong>
                          <p>Quantidade: {peca.quantity}</p>
                          {peca.part_code && <p>Código: {peca.part_code}</p>}
                          <p>Motivo: {peca.reason}</p>
                          <p>Status: {statusPeca(peca.status)}</p>
                          {peca.notes && <p>Observações: {peca.notes}</p>}
                        </div>
                      ))
                    )}

                    <EvidenciasManutencao
                      companyId={companyId}
                      visitaId={visita.id}
                    />

                    <h4>Histórico de aprovação ({aprovacoesVisita.length})</h4>

                    {aprovacoesVisita.length === 0 ? (
                      <p>Ainda não há decisão registrada.</p>
                    ) : (
                      aprovacoesVisita.map(aprovacao => (
                        <div key={aprovacao.id} style={{
                          padding: "8px 0",
                          borderTop: "1px solid rgba(117,163,204,.2)"
                        }}>
                          <strong>
                            {aprovacao.decision === "approved"
                              ? "Aprovado"
                              : "Devolvido para correção"}
                          </strong>
                          <p>
                            Data: {new Date(aprovacao.reviewed_at).toLocaleString("pt-BR")}
                          </p>
                          {aprovacao.comments && <p>Comentários: {aprovacao.comments}</p>}
                        </div>
                      ))
                    )}

                    {visita.status === "scheduled" && (
                      <button
                        type="button"
                        onClick={() => void excluirVisita(visita)}
                        disabled={excluindoId === visita.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 8,
                          width: "100%",
                          marginTop: 16,
                          padding: 12,
                          border: "1px solid #fecaca",
                          borderRadius: 8,
                          background: "#321d2a",
                          color: "#b91c1c",
                          fontWeight: 600,
                          cursor: "pointer"
                        }}
                      >
                        <Trash2 size={17} />
                        {excluindoId === visita.id
                          ? "Excluindo..."
                          : "Excluir manutenção"}
                      </button>
                    )}

                    {visita.status !== "scheduled" && (
                      <p style={{ color: "#91a9c1", fontSize: 12, marginTop: 14 }}>
                        Esta manutenção não pode ser excluída porque já saiu do estado pendente.
                      </p>
                    )}
                  </div>
                </details>
              );
            })
          )}
        </div>
      </div>

      <div className="card">
        <h3><Plus size={20} /> Adicionar visitas</h3>

        <label>Técnico responsável</label>
        <select
          value={tecnicoId}
          onChange={event => setTecnicoId(event.target.value)}
        >
          <option value="">Selecione um técnico</option>
          {tecnicos.map(tecnico => (
            <option key={tecnico.id} value={tecnico.id}>{tecnico.name}</option>
          ))}
        </select>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className={modo === "individual" ? "primary" : "nav-button"}
            onClick={() => setModo("individual")}
          >
            <Plus size={17} /> Individual
          </button>

          <button
            type="button"
            className={modo === "lote" ? "primary" : "nav-button"}
            onClick={() => setModo("lote")}
          >
            <Layers size={17} /> Em lote
          </button>
        </div>

        <form onSubmit={criarVisitas}>
          {modo === "individual" ? (
            <>
              <label>Elevador</label>
              <select
                value={elevadorId}
                onChange={event => setElevadorId(event.target.value)}
                required
              >
                <option value="">Selecione um elevador</option>
                {elevadores.map(elevador => (
                  <option key={elevador.id} value={elevador.id}>
                    {elevador.identification} — {nomeCliente(elevador.client_id)}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <p>Pesquise e selecione os elevadores desejados:</p>

              <div style={{ position: "relative", marginBottom: 12 }}>
                <Search size={19} style={{
                  position: "absolute",
                  left: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#91a9c1",
                  pointerEvents: "none"
                }} />

                <input
                  type="search"
                  value={pesquisaElevador}
                  onChange={event => setPesquisaElevador(event.target.value)}
                  placeholder="Pesquisar elevador ou cliente..."
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    paddingLeft: 40
                  }}
                />
              </div>

              <div style={{
                border: "1px solid #29445f",
                borderRadius: 10,
                maxHeight: 320,
                overflowY: "auto",
                background: "#0b1d30",
                padding: 8
              }}>
                {elevadoresFiltrados.length === 0 ? (
                  <p>Nenhum elevador encontrado.</p>
                ) : (
                  elevadoresFiltrados.map(elevador => {
                    const selecionado = elevadoresSelecionados.includes(elevador.id);

                    return (
                      <label key={elevador.id} style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: "13px 10px",
                        borderBottom: "1px solid rgba(117,163,204,.2)",
                        background: selecionado ? "#123b5a" : "#0b1d30",
                        color: "#e4effa",
                        cursor: "pointer"
                      }}>
                        <input
                          type="checkbox"
                          checked={selecionado}
                          onChange={() => alternarElevador(elevador.id)}
                          style={{ width: 20, height: 20, flexShrink: 0 }}
                        />
                        <span style={{ minWidth: 0 }}>
                          <strong style={{ display: "block" }}>
                            {elevador.identification || "Elevador sem identificação"}
                          </strong>
                          <small style={{ color: "#91a9c1" }}>
                            {nomeCliente(elevador.client_id)}
                          </small>
                        </span>
                      </label>
                    );
                  })
                )}
              </div>

              <p style={{ color: "#1e40af", fontWeight: 600 }}>
                {elevadoresSelecionados.length} elevador(es) selecionado(s).
              </p>

              <button
                type="button"
                className="nav-button"
                onClick={() => setElevadoresSelecionados(
                  elevadoresFiltrados.map(item => item.id)
                )}
                disabled={elevadoresFiltrados.length === 0}
              >
                Selecionar todos os resultados
              </button>

              <button
                type="button"
                className="nav-button"
                onClick={() => setElevadoresSelecionados([])}
                disabled={elevadoresSelecionados.length === 0}
              >
                Limpar seleção
              </button>
            </>
          )}

          <h4>Programação da visita</h4>

          <label>Data (opcional)</label>
          <input
            type="date"
            value={dataVisita}
            onChange={event => setDataVisita(event.target.value)}
          />

          <label>Horário (opcional)</label>
          <input
            type="time"
            value={horarioVisita}
            onChange={event => setHorarioVisita(event.target.value)}
          />

          <label>Frequência</label>
          <select
            value={frequencia}
            onChange={event => setFrequencia(event.target.value)}
          >
            {frequencias.map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>

          <label>Instruções para o técnico</label>
          <textarea
            value={instrucoes}
            onChange={event => setInstrucoes(event.target.value)}
            placeholder="Orientações para esta visita..."
            rows={4}
          />

          <button
            className="primary"
            type="submit"
            disabled={salvando || carregando}
          >
            {salvando
              ? "Salvando..."
              : modo === "individual"
                ? "Adicionar visita"
                : "Adicionar visitas selecionadas"}
          </button>
        </form>
      </div>
    </div>
  );
}
