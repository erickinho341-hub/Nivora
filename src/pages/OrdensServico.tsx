
import { useEffect, useState, type FormEvent } from "react";
import {
  ClipboardList,
  RefreshCw,
  Plus,
  AlertTriangle,
  Package,
  Camera,
  Image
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

type SolicitacaoPeca = {
  id: string;
  maintenance_order_id: string;
  part_name: string;
  quantity: number;
  defect_description: string | null;
  replacement_reason: string | null;
  status: string | null;
  photo_path: string | null;
  photo_url?: string | null;
};

const formularioInicial = {
  tipo: "corrective",
  clienteId: "",
  elevadorId: "",
  tecnicoId: "",
  titulo: "",
  descricao: "",
  urgencia: "P2",
  agendamento: "",
  nomePeca: "",
  quantidade: "1",
  defeito: "",
  motivoSubstituicao: ""
};

function formatarData(data: string | null) {
  if (!data) return "Não agendada";
  return new Date(data).toLocaleString("pt-BR");
}

function nomeTipo(tipo: string) {
  if (tipo === "passenger_trapped") return "Passageiro preso";
  if (tipo === "part_replacement") return "Troca de peça";
  if (tipo === "corrective") return "Corretiva";
  return "Preventiva";
}

function nomeStatus(status: string) {
  const nomes: Record<string, string> = {
    pending: "Pendente",
    assigned: "Atribuída",
    in_progress: "Em andamento",
    completed: "Concluída",
    cancelled: "Cancelada",
    approved: "Aprovada",
    rejected: "Rejeitada"
  };

  return nomes[status] || status || "Não informado";
}

function detalharErro(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object" && error !== null) {
    const e = error as {
      message?: string;
      details?: string;
      hint?: string;
      code?: string;
    };

    return [
      e.message || "Erro sem mensagem",
      e.code ? `Código: ${e.code}` : "",
      e.details ? `Detalhes: ${e.details}` : "",
      e.hint ? `Orientação: ${e.hint}` : ""
    ].filter(Boolean).join(" | ");
  }

  return String(error);
}

export default function OrdensServico() {
  const [empresaId, setEmpresaId] = useState("");
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [elevadores, setElevadores] = useState<Elevador[]>([]);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [ordens, setOrdens] = useState<Ordem[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoPeca[]>([]);

  const [form, setForm] = useState(formularioInicial);
  const [fotoPeca, setFotoPeca] = useState<File | null>(null);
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

      if (erroUsuario) throw erroUsuario;
      if (!user) throw new Error("Usuário não autenticado.");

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

      const listaOrdens = (resultadoOrdens.data || []) as Ordem[];

      setClientes(resultadoClientes.data || []);
      setElevadores(resultadoElevadores.data || []);
      setTecnicos(resultadoTecnicos.data || []);
      setOrdens(listaOrdens);

      if (listaOrdens.length === 0) {
        setSolicitacoes([]);
        return;
      }

      const idsOrdens = listaOrdens.map(ordem => ordem.id);

      const { data: pecas, error: erroPecas } = await db
        .from("maintenance_order_parts")
        .select(
          "id, maintenance_order_id, part_name, quantity, defect_description, replacement_reason, status, photo_path"
        )
        .eq("company_id", idEmpresa)
        .in("maintenance_order_id", idsOrdens);

      if (erroPecas) throw erroPecas;

      const listaPecas = await Promise.all(
        (pecas || []).map(async (peca) => {
          let photoUrl: string | null = null;

          if (peca.photo_path) {
            const { data: fotoAssinada } = await db.storage
              .from("nivora-ordens-pecas")
              .createSignedUrl(peca.photo_path, 3600);

            photoUrl = fotoAssinada?.signedUrl || null;
          }

          return {
            ...peca,
            photo_url: photoUrl
          };
        })
      );

      setSolicitacoes(listaPecas as SolicitacaoPeca[]);
    } catch (error) {
      setErro(`Erro ao carregar ordens: ${detalharErro(error)}`);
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

  function obterPecaDaOrdem(ordemId: string) {
    return solicitacoes.filter(
      item => item.maintenance_order_id === ordemId
    );
  }

  async function criarOrdem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const db = database;

    if (!db || !empresaId) {
      setErro("Banco de dados ou empresa não identificados. Atualize a tela.");
      return;
    }

    if (!form.clienteId || !form.elevadorId || !form.titulo.trim()) {
      setErro("Preencha o cliente, o elevador e o título.");
      return;
    }

    if (form.tipo === "passenger_trapped" && !form.tecnicoId) {
      setErro("Selecione o técnico responsável pelo atendimento.");
      return;
    }

    if (form.tipo === "part_replacement") {
      if (
        !form.nomePeca.trim() ||
        !form.defeito.trim() ||
        !form.motivoSubstituicao.trim()
      ) {
        setErro(
          "Informe o nome da peça, o defeito e o motivo da substituição."
        );
        return;
      }

      const quantidade = Number(form.quantidade);

      if (!Number.isFinite(quantidade) || quantidade <= 0) {
        setErro("Informe uma quantidade válida para a peça.");
        return;
      }

      if (fotoPeca && fotoPeca.size > 5 * 1024 * 1024) {
        setErro("A foto deve ter no máximo 5 MB.");
        return;
      }

      if (fotoPeca && !fotoPeca.type.startsWith("image/")) {
        setErro("O arquivo anexado precisa ser uma imagem.");
        return;
      }
    }

    setSalvando(true);
    setErro("");
    setMensagem("");

    let ordemCriada = false;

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

      const { data: novaOrdem, error: erroOrdem } = await db
        .from("maintenance_orders")
        .insert(dados)
        .select("id")
        .single();

      if (erroOrdem) throw erroOrdem;

      if (!novaOrdem) {
        throw new Error("Não foi possível obter o identificador da ordem.");
      }

      ordemCriada = true;

      if (form.tipo === "part_replacement") {
        const quantidade = Number(form.quantidade);

        const {
          data: { user },
          error: erroUsuario
        } = await db.auth.getUser();

        if (erroUsuario) throw erroUsuario;

        if (!user) {
          throw new Error("Não foi possível identificar o usuário solicitante.");
        }

        const { data: novaSolicitacao, error: erroSolicitacao } = await db
          .from("maintenance_order_parts")
          .insert({
            company_id: empresaId,
            maintenance_order_id: novaOrdem.id,
            part_name: form.nomePeca.trim(),
            quantity: quantidade,
            defect_description: form.defeito.trim(),
            replacement_reason: form.motivoSubstituicao.trim(),
            requested_by: user.id
          })
          .select("id")
          .single();

        if (erroSolicitacao) throw erroSolicitacao;

        if (!novaSolicitacao) {
          throw new Error("A solicitação da peça não retornou um identificador.");
        }

        if (fotoPeca) {
          const nomeSeguro = fotoPeca.name.replace(
            /[^a-zA-Z0-9._-]/g,
            "_"
          );

          const caminhoFoto =
            `${empresaId}/${novaOrdem.id}/${Date.now()}-${nomeSeguro}`;

          const { error: erroUpload } = await db.storage
            .from("nivora-ordens-pecas")
            .upload(caminhoFoto, fotoPeca, {
              upsert: false,
              contentType: fotoPeca.type
            });

          if (erroUpload) {
            setMensagem(
              "Solicitação registrada, mas a foto não foi enviada: " +
              detalharErro(erroUpload)
            );
          } else {
            const { error: erroAtualizacaoFoto } = await db
              .from("maintenance_order_parts")
              .update({ photo_path: caminhoFoto })
              .eq("id", novaSolicitacao.id)
              .eq("company_id", empresaId);

            if (erroAtualizacaoFoto) {
              setMensagem(
                "Solicitação registrada, mas não foi possível vincular a foto: " +
                detalharErro(erroAtualizacaoFoto)
              );
            }
          }
        }
      }

      setMensagem(atual => atual ||
        (form.tipo === "part_replacement"
          ? "Solicitação de troca de peça registrada com sucesso."
          : "Ordem de serviço criada com sucesso.")
      );

      setForm(formularioInicial);
      setFotoPeca(null);
      setMostrarFormulario(false);

      await carregarDados();
    } catch (error) {
      const detalhe = detalharErro(error);

      setErro(
        ordemCriada
          ? `A ordem foi criada, mas houve uma falha ao registrar os detalhes: ${detalhe}`
          : `Não foi possível criar a ordem: ${detalhe}`
      );

      if (ordemCriada) {
        await carregarDados();
      }
    } finally {
      setSalvando(false);
    }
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
        Abertura e acompanhamento de atendimentos, corretivas e solicitações de peças.
      </p>

      {erro && (
        <div className="card" style={{ color: "#dc2626" }}>
          <AlertTriangle size={18} />
          <p>{erro}</p>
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
        <p>
          Solicitações de troca de peças: {solicitacoes.length}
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
          <h3>Nova ordem de serviço</h3>

          <label>Tipo de atendimento</label>
          <select
            value={form.tipo}
            onChange={event => atualizarCampo("tipo", event.target.value)}
          >
            <option value="corrective">Manutenção corretiva</option>
            <option value="passenger_trapped">Passageiro preso</option>
            <option value="part_replacement">Troca de peça</option>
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

          {form.tipo === "part_replacement" && (
            <div className="card">
              <h3>
                <Package size={19} style={{ verticalAlign: "middle" }} />
                Dados da peça solicitada
              </h3>

              <label>Nome da peça</label>
              <input
                value={form.nomePeca}
                onChange={event => atualizarCampo("nomePeca", event.target.value)}
                placeholder="Ex.: Sensor, botoeira, contato..."
                required
              />

              <label>Quantidade</label>
              <input
                type="number"
                min="0.01"
                step="any"
                value={form.quantidade}
                onChange={event => atualizarCampo("quantidade", event.target.value)}
                required
              />

              <label>Defeito identificado</label>
              <textarea
                value={form.defeito}
                onChange={event => atualizarCampo("defeito", event.target.value)}
                rows={3}
                placeholder="Descreva o defeito identificado na peça."
                required
              />

              <label>Motivo da substituição</label>
              <textarea
                value={form.motivoSubstituicao}
                onChange={event => atualizarCampo("motivoSubstituicao", event.target.value)}
                rows={3}
                placeholder="Explique por que a substituição está sendo solicitada."
                required
              />

              <label>
                <Camera size={16} style={{ verticalAlign: "middle" }} />
                Foto da peça (opcional)
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={event => setFotoPeca(event.target.files?.[0] || null)}
              />

              {fotoPeca && (
                <p>
                  <Image size={15} style={{ verticalAlign: "middle" }} />
                  Arquivo selecionado: {fotoPeca.name}
                </p>
              )}

              <p style={{ fontSize: 12 }}>
                A foto deve ter até 5 MB. O arquivo será armazenado no
                espaço privado de documentos do NIVORA.
              </p>
            </div>
          )}

          <label>Título da ordem</label>
          <input
            value={form.titulo}
            onChange={event => atualizarCampo("titulo", event.target.value)}
            placeholder={
              form.tipo === "part_replacement"
                ? "Ex.: Solicitação de substituição de peça"
                : "Ex.: Elevador apresenta falha de funcionamento"
            }
            required
          />

          <label>Descrição complementar</label>
          <textarea
            value={form.descricao}
            onChange={event => atualizarCampo("descricao", event.target.value)}
            rows={4}
            placeholder="Informações adicionais sobre a ordem de serviço."
          />

          <button
            type="submit"
            className="primary"
            disabled={salvando}
          >
            {salvando
              ? "Registrando solicitação..."
              : form.tipo === "part_replacement"
                ? "Registrar solicitação de peça"
                : "Criar ordem de serviço"}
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

      {ordens.map(ordem => {
        const pecasDaOrdem = obterPecaDaOrdem(ordem.id);

        return (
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

            {ordem.description && <p>{ordem.description}</p>}

            {pecasDaOrdem.length > 0 && (
              <div className="card">
                <h4>
                  <Package size={17} style={{ verticalAlign: "middle" }} />
                  Solicitação de troca de peça
                </h4>

                {pecasDaOrdem.map(peca => (
                  <div key={peca.id}>
                    <p><strong>Peça:</strong> {peca.part_name}</p>
                    <p><strong>Quantidade:</strong> {peca.quantity}</p>
                    <p>
                      <strong>Defeito:</strong>{" "}
                      {peca.defect_description || "Não informado"}
                    </p>
                    <p>
                      <strong>Motivo:</strong>{" "}
                      {peca.replacement_reason || "Não informado"}
                    </p>
                    <p>
                      <strong>Status da solicitação:</strong>{" "}
                      {nomeStatus(peca.status || "")}
                    </p>

                    {peca.photo_url && (
                      <div style={{ marginTop: 10 }}>
                        <p><strong>Foto anexada:</strong></p>
                        <img
                          src={peca.photo_url}
                          alt={`Foto da peça ${peca.part_name}`}
                          style={{
                            maxWidth: "220px",
                            width: "100%",
                            borderRadius: "10px",
                            border: "1px solid #64748b"
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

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
