
import { useEffect, useState } from "react";
import { database } from "../lib/database";
import {
  CalendarDays,
  ClipboardList,
  Plus,
  Layers,
  RefreshCw
} from "lucide-react";

type Tecnico = {
  id: string;
  name: string;
};

type Elevador = {
  id: string;
  identification: string;
  client_id: string;
};

type Cliente = {
  id: string;
  name: string;
};

type Visita = {
  id: string;
  elevator_id: string;
  scheduled_date: string | null;
  scheduled_time: string | null;
  frequency: string;
  status: string;
  instructions: string | null;
};

const frequencias = [
  "Mensal",
  "Trimestral",
  "Semestral",
  "Anual"
];

const meses = [
  "Janeiro", "Fevereiro", "Março", "Abril",
  "Maio", "Junho", "Julho", "Agosto",
  "Setembro", "Outubro", "Novembro", "Dezembro"
];

export default function Planejamento() {
  const hoje = new Date();

  const [companyId, setCompanyId] = useState("");
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [elevadores, setElevadores] = useState<Elevador[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [visitas, setVisitas] = useState<Visita[]>([]);

  const [tecnicoId, setTecnicoId] = useState("");
  const [mes, setMes] = useState(hoje.getMonth() + 1);
  const [ano, setAno] = useState(hoje.getFullYear());

  const [modo, setModo] = useState<"individual" | "lote">("individual");
  const [elevadorId, setElevadorId] = useState("");
  const [elevadoresSelecionados, setElevadoresSelecionados] =
    useState<string[]>([]);

  const [dataVisita, setDataVisita] = useState("");
  const [horarioVisita, setHorarioVisita] = useState("");
  const [segundaData, setSegundaData] = useState("");
  const [segundoHorario, setSegundoHorario] = useState("");

  const [frequencia, setFrequencia] = useState("Mensal");
  const [instrucoes, setInstrucoes] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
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

      if (erroUsuario || !user) {
        throw new Error("Usuário não autenticado.");
      }

      const { data: membro, error: erroMembro } = await database
        .from("company_members")
        .select("company_id, role")
        .eq("user_id", user.id)
        .in("role", ["administrator", "supervisor"])
        .limit(1)
        .maybeSingle();

      if (erroMembro) throw erroMembro;

      if (!membro) {
        throw new Error(
          "Somente administradores e supervisores podem criar planejamentos."
        );
      }

      setCompanyId(membro.company_id);

      const [
        respostaTecnicos,
        respostaElevadores,
        respostaClientes
      ] = await Promise.all([
        database
          .from("technicians")
          .select("id, name")
          .eq("company_id", membro.company_id)
          .eq("status", "active")
          .order("name"),

        database
          .from("elevators")
          .select("id, identification, client_id")
          .eq("company_id", membro.company_id)
          .order("identification"),

        database
          .from("clients")
          .select("id, name")
          .eq("company_id", membro.company_id)
          .order("name")
      ]);

      if (respostaTecnicos.error) throw respostaTecnicos.error;
      if (respostaElevadores.error) throw respostaElevadores.error;
      if (respostaClientes.error) throw respostaClientes.error;

      setTecnicos(respostaTecnicos.data || []);
      setElevadores(respostaElevadores.data || []);
      setClientes(respostaClientes.data || []);

      if (!tecnicoId && respostaTecnicos.data?.length) {
        setTecnicoId(respostaTecnicos.data[0].id);
      }
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os dados."
      );
    } finally {
      setCarregando(false);
    }
  }

  async function carregarVisitas() {
    if (!database || !companyId || !tecnicoId) {
      setVisitas([]);
      return;
    }

    setErro("");

    try {
      const { data: plano, error: erroPlano } = await database
        .from("maintenance_plans")
        .select("id")
        .eq("company_id", companyId)
        .eq("technician_id", tecnicoId)
        .eq("plan_month", mes)
        .eq("plan_year", ano)
        .maybeSingle();

      if (erroPlano) throw erroPlano;

      if (!plano) {
        setVisitas([]);
        return;
      }

      const { data, error } = await database
        .from("maintenance_plan_items")
        .select(
          "id, elevator_id, scheduled_date, scheduled_time, frequency, status, instructions"
        )
        .eq("company_id", companyId)
        .eq("plan_id", plano.id)
        .order("scheduled_date", {
          ascending: true,
          nullsFirst: false
        });

      if (error) throw error;

      setVisitas(data || []);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar as visitas."
      );
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  useEffect(() => {
    if (companyId && tecnicoId) {
      void carregarVisitas();
    }
  }, [companyId, tecnicoId, mes, ano]);

  function alternarElevador(id: string) {
    setElevadoresSelecionados(atual =>
      atual.includes(id)
        ? atual.filter(item => item !== id)
        : [...atual, id]
    );
  }

  function nomeCliente(clientId: string) {
    return clientes.find(cliente => cliente.id === clientId)?.name ||
      "Cliente não identificado";
  }

  function nomeElevador(id: string) {
    return elevadores.find(item => item.id === id)?.identification ||
      "Elevador não identificado";
  }

  function dataDentroDoMes(data: string) {
    const valor = new Date(`${data}T12:00:00`);

    return (
      !Number.isNaN(valor.getTime()) &&
      valor.getMonth() + 1 === mes &&
      valor.getFullYear() === ano
    );
  }

  function existeConflito(
    elevador: string,
    data: string,
    horario: string
  ) {
    if (!data) return false;

    return visitas.some(visita => {
      if (
        visita.elevator_id !== elevador ||
        visita.scheduled_date !== data ||
        visita.status === "cancelled"
      ) {
        return false;
      }

      // Se os dois horários foram informados, horários diferentes
      // podem representar visitas distintas no mesmo dia.
      if (horario && visita.scheduled_time) {
        return horario === visita.scheduled_time;
      }

      // Sem horário suficiente para distinguir as visitas,
      // o sistema evita um possível agendamento duplicado.
      return true;
    });
  }

  async function obterOuCriarPlano(): Promise<string> {
    if (!database) {
      throw new Error("Banco de dados não configurado.");
    }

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
      data: { user }
    } = await database.auth.getUser();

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

  async function criarVisitas(
    event: React.FormEvent<HTMLFormElement>
  ) {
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

    const selecionados =
      modo === "individual"
        ? (elevadorId ? [elevadorId] : [])
        : elevadoresSelecionados;

    if (!selecionados.length) {
      setErro("Selecione pelo menos um elevador.");
      return;
    }

    if (dataVisita && !dataDentroDoMes(dataVisita)) {
      setErro("A primeira data precisa pertencer ao mês do planejamento.");
      return;
    }

    if (segundaData && !dataDentroDoMes(segundaData)) {
      setErro("A segunda data precisa pertencer ao mês do planejamento.");
      return;
    }

    if (
      dataVisita &&
      segundaData &&
      dataVisita === segundaData &&
      horarioVisita &&
      segundoHorario &&
      horarioVisita === segundoHorario
    ) {
      setErro("As duas visitas não podem ter a mesma data e horário.");
      return;
    }

    const datas = [
      { data: dataVisita, horario: horarioVisita },
      { data: segundaData, horario: segundoHorario }
    ].filter(item => item.data || item.horario);

    if (datas.some(item => !item.data && item.horario)) {
      setErro("Informe a data quando preencher um horário.");
      return;
    }

    for (const elevador of selecionados) {
      for (const item of datas) {
        if (
          item.data &&
          existeConflito(elevador, item.data, item.horario)
        ) {
          setErro(
            "Já existe uma visita nesse elevador para essa data e horário, ou não há horário suficiente para distinguir o agendamento."
          );
          return;
        }
      }
    }

    setSalvando(true);

    try {
      const planId = await obterOuCriarPlano();

      const programacoes =
        datas.length > 0
          ? datas
          : [{ data: "", horario: "" }];

      const registros = selecionados.flatMap(id =>
        programacoes.map(item => ({
          company_id: companyId,
          plan_id: planId,
          technician_id: tecnicoId,
          elevator_id: id,
          scheduled_date: item.data || null,
          scheduled_time: item.horario || null,
          frequency: frequencia,
          status: "scheduled",
          instructions: instrucoes.trim() || null
        }))
      );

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
      setDataVisita("");
      setHorarioVisita("");
      setSegundaData("");
      setSegundoHorario("");
      setInstrucoes("");

      await carregarVisitas();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o planejamento."
      );
    } finally {
      setSalvando(false);
    }
  }

  const tecnicoSelecionado = tecnicos.find(
    tecnico => tecnico.id === tecnicoId
  );

  return (
    <div className="module-page">
      <div className="welcome">
        <span>NIVORA TECH</span>
        <h2>Planejamento mensal</h2>
        <p>
          Organize as visitas de manutenção de cada técnico.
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

      <div className="card">
        <h3>
          <CalendarDays size={20} />
          Período e responsável
        </h3>

        {carregando ? (
          <p>Carregando dados...</p>
        ) : (
          <>
            <label>Técnico responsável</label>
            <select
              value={tecnicoId}
              onChange={event => setTecnicoId(event.target.value)}
            >
              <option value="">Selecione um técnico</option>
              {tecnicos.map(tecnico => (
                <option key={tecnico.id} value={tecnico.id}>
                  {tecnico.name}
                </option>
              ))}
            </select>

            <label>Mês</label>
            <select
              value={mes}
              onChange={event => setMes(Number(event.target.value))}
            >
              {meses.map((nome, index) => (
                <option key={nome} value={index + 1}>
                  {nome}
                </option>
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

            {tecnicoSelecionado && (
              <p>
                Planejamento de <strong>{tecnicoSelecionado.name}</strong>
              </p>
            )}
          </>
        )}
      </div>

      <div className="card">
        <h3>
          <Plus size={20} />
          Adicionar visitas
        </h3>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className={modo === "individual" ? "primary" : "nav-button"}
            onClick={() => setModo("individual")}
          >
            <Plus size={17} />
            Individual
          </button>

          <button
            type="button"
            className={modo === "lote" ? "primary" : "nav-button"}
            onClick={() => setModo("lote")}
          >
            <Layers size={17} />
            Em lote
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
                    {elevador.identification} —{" "}
                    {nomeCliente(elevador.client_id)}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <p>
                Selecione os elevadores que receberão as visitas.
              </p>

              <div
                style={{
                  display: "grid",
                  gap: 10,
                  maxHeight: 280,
                  overflowY: "auto",
                  padding: 8
                }}
              >
                {elevadores.map(elevador => (
                  <label
                    key={elevador.id}
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center"
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={elevadoresSelecionados.includes(elevador.id)}
                      onChange={() => alternarElevador(elevador.id)}
                    />
                    <span>
                      <strong>{elevador.identification}</strong>
                      <small style={{ display: "block" }}>
                        {nomeCliente(elevador.client_id)}
                      </small>
                    </span>
                  </label>
                ))}
              </div>

              <p>
                {elevadoresSelecionados.length} elevador(es) selecionado(s).
              </p>
            </>
          )}

          <h4>Primeira visita</h4>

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

          <h4>Segunda visita (opcional)</h4>

          <label>Data</label>
          <input
            type="date"
            value={segundaData}
            onChange={event => setSegundaData(event.target.value)}
          />

          <label>Horário</label>
          <input
            type="time"
            value={segundoHorario}
            onChange={event => setSegundoHorario(event.target.value)}
          />

          <label>Frequência</label>
          <select
            value={frequencia}
            onChange={event => setFrequencia(event.target.value)}
          >
            {frequencias.map(item => (
              <option key={item} value={item}>
                {item}
              </option>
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

      <div className="card">
        <h3>
          <ClipboardList size={20} />
          Visitas do planejamento
        </h3>

        <button
          className="nav-button"
          onClick={() => void carregarVisitas()}
          disabled={!tecnicoId}
        >
          <RefreshCw size={16} />
          Atualizar lista
        </button>

        {visitas.length === 0 ? (
          <p>Nenhuma visita cadastrada neste planejamento.</p>
        ) : (
          <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
            {visitas.map(visita => (
              <div
                key={visita.id}
                style={{
                  border: "1px solid #d1d5db",
                  borderRadius: 10,
                  padding: 12
                }}
              >
                <strong>{nomeElevador(visita.elevator_id)}</strong>

                <p>
                  Cliente:{" "}
                  {nomeCliente(
                    elevadores.find(
                      item => item.id === visita.elevator_id
                    )?.client_id || ""
                  )}
                </p>

                <p>
                  Data:{" "}
                  {visita.scheduled_date
                    ? new Date(
                        `${visita.scheduled_date}T12:00:00`
                      ).toLocaleDateString("pt-BR")
                    : "A definir"}
                </p>

                <p>
                  Horário: {visita.scheduled_time || "A definir"}
                </p>

                <p>Frequência: {visita.frequency}</p>
                <p>Status: {visita.status}</p>

                {visita.instructions && (
                  <p>Instruções: {visita.instructions}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
