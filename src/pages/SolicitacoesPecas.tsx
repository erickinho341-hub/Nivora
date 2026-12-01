
import { useEffect, useState } from "react";
import {
  Package,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Image as ImageIcon,
  User,
  Building2,
  Send
} from "lucide-react";
import { database } from "../lib/database";

type Solicitacao = {
  id: string;
  company_id: string;
  maintenance_order_id: string;
  part_name: string | null;
  quantity: number | null;
  defect_description: string | null;
  replacement_reason: string;
  status: string;
  photo_path: string;
  requested_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  decision_reason: string | null;
  created_at: string;
  photo_url?: string | null;
  order_title?: string;
  client_name?: string;
  elevator_name?: string;
  technician_name?: string;
};

type Ordem = {
  id: string;
  title: string;
  client_id: string;
  elevator_id: string;
  technician_id: string | null;
};

type Cliente = {
  id: string;
  name: string;
};

type Elevador = {
  id: string;
  identification: string;
};

type Tecnico = {
  id: string;
  name: string;
  user_id?: string;
};

function detalharErro(error: unknown): string {
  if (error instanceof Error) return error.message;

  if (typeof error === "object" && error !== null) {
    const item = error as {
      message?: string;
      details?: string;
      hint?: string;
      code?: string;
    };

    return [
      item.message || "Erro sem mensagem",
      item.code ? `Código: ${item.code}` : "",
      item.details ? `Detalhes: ${item.details}` : "",
      item.hint ? `Orientação: ${item.hint}` : ""
    ].filter(Boolean).join(" | ");
  }

  return String(error);
}

function nomeStatus(status: string) {
  const nomes: Record<string, string> = {
    pending: "Pendente",
    approved: "Aprovada",
    rejected: "Rejeitada",
    ordered: "Peça solicitada",
    received: "Peça recebida",
    replaced: "Peça substituída"
  };

  return nomes[status] || status;
}

function formatarData(data: string | null) {
  if (!data) return "Não informado";

  return new Date(data).toLocaleString("pt-BR");
}

const estilos = `
.nv-parts {
  color:#e7f2ff;
  width:100%;
  font-family:'DM Sans',sans-serif;
}
.nv-parts * { box-sizing:border-box; }
.nv-parts-header {
  padding:22px;
  margin-bottom:18px;
  border:1px solid rgba(83,174,222,.2);
  border-radius:15px;
  background:linear-gradient(135deg,#102a43,#0b1d30);
}
.nv-parts-header h3 {
  display:flex;
  align-items:center;
  gap:10px;
  margin:0 0 7px;
  color:#edf7ff;
  font-size:17px;
}
.nv-parts-header h3 svg { color:#65d5ff; }
.nv-parts-header p {
  margin:0;
  color:#91aac2;
  font-size:12px;
  line-height:1.6;
}
.nv-parts-stats {
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:11px;
  margin-bottom:18px;
}
.nv-parts-stat {
  padding:15px;
  border:1px solid rgba(117,163,204,.16);
  border-radius:12px;
  background:#0d2034;
}
.nv-parts-stat strong {
  display:block;
  color:#f1f8ff;
  font-size:25px;
}
.nv-parts-stat span {
  display:block;
  margin-top:5px;
  color:#91a9c1;
  font-size:11px;
}
.nv-parts-card {
  padding:19px;
  margin-bottom:14px;
  border:1px solid rgba(117,163,204,.17);
  border-radius:14px;
  background:#0d2034;
}
.nv-parts-card h4 {
  margin:0 0 12px;
  color:#edf6ff;
  font-size:14px;
}
.nv-parts-card p {
  margin:7px 0;
  color:#a8bdd1;
  font-size:12px;
  line-height:1.6;
  overflow-wrap:anywhere;
}
.nv-parts-card p strong { color:#dcecff; }
.nv-parts-card-top {
  display:flex;
  justify-content:space-between;
  align-items:flex-start;
  gap:12px;
  margin-bottom:13px;
}
.nv-parts-badge {
  display:inline-flex;
  align-items:center;
  gap:6px;
  padding:6px 9px;
  border-radius:20px;
  background:rgba(235,174,65,.12);
  color:#f4c66e;
  font-size:10px;
  font-weight:800;
  white-space:nowrap;
}
.nv-parts-badge.approved {
  background:rgba(37,178,119,.12);
  color:#83e7b5;
}
.nv-parts-badge.rejected {
  background:rgba(225,76,76,.12);
  color:#ffaaaa;
}
.nv-parts-badge.other {
  background:rgba(70,150,210,.13);
  color:#8bd7ff;
}
.nv-parts-photo {
  display:block;
  width:100%;
  max-width:260px;
  max-height:230px;
  object-fit:contain;
  margin-top:10px;
  border:1px solid rgba(117,163,204,.2);
  border-radius:10px;
  background:#091a2c;
}
.nv-parts-actions {
  display:flex;
  flex-wrap:wrap;
  gap:9px;
  margin-top:17px;
  padding-top:14px;
  border-top:1px solid rgba(117,163,204,.13);
}
.nv-parts-button {
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  min-height:39px;
  padding:9px 13px;
  border:1px solid transparent;
  border-radius:9px;
  cursor:pointer;
  font:700 11px 'DM Sans',sans-serif;
}
.nv-parts-button:disabled {
  opacity:.55;
  cursor:not-allowed;
}
.nv-parts-button.approve {
  color:#052116;
  background:linear-gradient(110deg,#8ae9b8,#37c987);
}
.nv-parts-button.reject {
  color:#ffe1e1;
  background:rgba(190,55,55,.15);
  border-color:rgba(238,104,104,.3);
}
.nv-parts-button.secondary {
  color:#a9c4dc;
  background:#10243a;
  border-color:#29445f;
}
.nv-parts-reason {
  width:100%;
  min-height:85px;
  padding:11px;
  margin-top:10px;
  color:#e8f3ff;
  background:#091a2c;
  border:1px solid #29445f;
  border-radius:9px;
  font:12px 'DM Sans',sans-serif;
  resize:vertical;
}
.nv-parts-reason:focus {
  outline:none;
  border-color:#42bde9;
  box-shadow:0 0 0 3px rgba(66,189,233,.12);
}
.nv-parts-alert {
  padding:12px 14px;
  margin-bottom:15px;
  border-radius:10px;
  font-size:12px;
  line-height:1.6;
  overflow-wrap:anywhere;
}
.nv-parts-alert.error {
  color:#ffb4b4;
  background:rgba(225,76,76,.1);
  border:1px solid rgba(225,76,76,.25);
}
.nv-parts-alert.success {
  color:#9aebbd;
  background:rgba(37,178,119,.1);
  border:1px solid rgba(37,178,119,.22);
}
.nv-parts-empty {
  padding:35px 20px;
  text-align:center;
  border:1px solid rgba(117,163,204,.16);
  border-radius:14px;
  background:#0d2034;
}
.nv-parts-empty svg {
  color:#62cffa;
  margin-bottom:10px;
}
.nv-parts-empty strong {
  display:block;
  color:#e7f2ff;
  font-size:13px;
}
.nv-parts-empty p {
  color:#8da6bf;
  font-size:11px;
}
.nv-parts-loading {
  display:flex;
  align-items:center;
  gap:10px;
  padding:25px;
  color:#9bbbd4;
  font-size:12px;
}
.nv-parts-decision {
  padding:11px;
  margin-top:12px;
  border-radius:9px;
  background:rgba(50,116,164,.1);
  border:1px solid rgba(94,165,211,.17);
}
.nv-parts-decision p { margin:5px 0; }
@media(max-width:600px) {
  .nv-parts-stats { grid-template-columns:1fr; }
  .nv-parts-card { padding:15px; }
  .nv-parts-card-top { flex-direction:column; }
  .nv-parts-actions { flex-direction:column; }
  .nv-parts-button { width:100%; }
}
`;

export default function SolicitacoesPecas() {
  const [solicitacoes, setSolicitacoes] = useState<Solicitacao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [empresaId, setEmpresaId] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [decisaoAberta, setDecisaoAberta] = useState<string | null>(null);
  const [justificativa, setJustificativa] = useState("");
  const [processandoId, setProcessandoId] = useState<string | null>(null);

  useEffect(() => {
    void carregarSolicitacoes();
  }, []);

  async function carregarSolicitacoes() {
    if (!database) {
      setErro("Supabase não configurado.");
      setCarregando(false);
      return;
    }

    setAtualizando(true);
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
        .limit(1)
        .maybeSingle();

      if (erroMembro) throw erroMembro;

      if (
        !membro?.company_id ||
        !["administrator", "supervisor"].includes(membro.role)
      ) {
        throw new Error(
          "Acesso permitido somente para administradores e supervisores."
        );
      }

      const idEmpresa = membro.company_id;
      setEmpresaId(idEmpresa);

      const { data: pecas, error: erroPecas } = await database
        .from("maintenance_order_parts")
        .select(
          "id, company_id, maintenance_order_id, part_name, quantity, defect_description, replacement_reason, status, photo_path, requested_by, reviewed_by, reviewed_at, decision_reason, created_at"
        )
        .eq("company_id", idEmpresa)
        .order("created_at", { ascending: false });

      if (erroPecas) throw erroPecas;

      const lista = (pecas || []) as Solicitacao[];

      if (lista.length === 0) {
        setSolicitacoes([]);
        return;
      }

      const idsOrdens = [...new Set(lista.map(item => item.maintenance_order_id))];
      const idsSolicitantes = [
        ...new Set(
          lista
            .map(item => item.requested_by)
            .filter((id): id is string => Boolean(id))
        )
      ];

      const { data: ordens, error: erroOrdens } = await database
        .from("maintenance_orders")
        .select("id, title, client_id, elevator_id, technician_id")
        .eq("company_id", idEmpresa)
        .in("id", idsOrdens);

      if (erroOrdens) throw erroOrdens;

      const listaOrdens = (ordens || []) as Ordem[];
      const idsClientes = [...new Set(listaOrdens.map(item => item.client_id))];
      const idsElevadores = [...new Set(listaOrdens.map(item => item.elevator_id))];
      const idsTecnicosDesignados = [
        ...new Set(
          listaOrdens
            .map(item => item.technician_id)
            .filter((id): id is string => Boolean(id))
        )
      ];

      const [
        clientesResult,
        elevadoresResult,
        tecnicosSolicitantesResult,
        tecnicosDesignadosResult
      ] = await Promise.all([
        idsClientes.length
          ? database.from("clients").select("id, name")
              .eq("company_id", idEmpresa).in("id", idsClientes)
          : Promise.resolve({ data: [], error: null }),

        idsElevadores.length
          ? database.from("elevators").select("id, identification")
              .eq("company_id", idEmpresa).in("id", idsElevadores)
          : Promise.resolve({ data: [], error: null }),

        idsSolicitantes.length
          ? database.from("technicians").select("id, name, user_id")
              .eq("company_id", idEmpresa).in("user_id", idsSolicitantes)
          : Promise.resolve({ data: [], error: null }),

        idsTecnicosDesignados.length
          ? database.from("technicians").select("id, name")
              .eq("company_id", idEmpresa).in("id", idsTecnicosDesignados)
          : Promise.resolve({ data: [], error: null })
      ]);

      if (clientesResult.error) throw clientesResult.error;
      if (elevadoresResult.error) throw elevadoresResult.error;
      if (tecnicosSolicitantesResult.error) throw tecnicosSolicitantesResult.error;
      if (tecnicosDesignadosResult.error) throw tecnicosDesignadosResult.error;

      const mapaOrdens = new Map(
        listaOrdens.map(item => [item.id, item])
      );
      const mapaClientes = new Map(
        ((clientesResult.data || []) as Cliente[]).map(item => [item.id, item.name])
      );
      const mapaElevadores = new Map(
        ((elevadoresResult.data || []) as Elevador[]).map(item => [item.id, item.identification])
      );
      const mapaTecnicosSolicitantes = new Map(
        ((tecnicosSolicitantesResult.data || []) as Tecnico[])
          .map(item => [item.user_id, item.name])
      );
      const mapaTecnicosDesignados = new Map(
        ((tecnicosDesignadosResult.data || []) as Tecnico[])
          .map(item => [item.id, item.name])
      );

      const listaCompleta = await Promise.all(
        lista.map(async item => {
          const ordem = mapaOrdens.get(item.maintenance_order_id);
          let photoUrl: string | null = null;

          if (item.photo_path) {
            const { data: foto, error: erroFoto } = await database!.storage
              .from("nivora-ordens-pecas")
              .createSignedUrl(item.photo_path, 3600);

            if (!erroFoto) {
              photoUrl = foto?.signedUrl || null;
            }
          }

          return {
            ...item,
            photo_url: photoUrl,
            order_title: ordem?.title || "Ordem não localizada",
            client_name: ordem
              ? mapaClientes.get(ordem.client_id) || "Cliente não localizado"
              : "Cliente não localizado",
            elevator_name: ordem
              ? mapaElevadores.get(ordem.elevator_id) || "Elevador não localizado"
              : "Elevador não localizado",
            technician_name: item.requested_by
              ? mapaTecnicosSolicitantes.get(item.requested_by) ||
                (ordem?.technician_id
                  ? mapaTecnicosDesignados.get(ordem.technician_id)
                  : null) ||
                "Solicitante não localizado"
              : "Solicitante não identificado"
          };
        })
      );

      listaCompleta.sort((a, b) => {
        if (a.status === "pending" && b.status !== "pending") return -1;
        if (a.status !== "pending" && b.status === "pending") return 1;
        return new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime();
      });

      setSolicitacoes(listaCompleta);
    } catch (error) {
      setErro(detalharErro(error));
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }

  async function analisarSolicitacao(
    solicitacaoId: string,
    decisao: "approved" | "rejected"
  ) {
    if (!database) return;

    if (decisao === "rejected" && !justificativa.trim()) {
      setErro("Informe a justificativa para rejeitar a solicitação.");
      return;
    }

    setProcessandoId(solicitacaoId);
    setErro("");
    setMensagem("");

    try {
      const { error: erroRpc } = await database.rpc(
        "nivora_analisar_solicitacao_peca",
        {
          p_request_id: solicitacaoId,
          p_decision: decisao,
          p_reason: justificativa.trim() || null
        }
      );

      if (erroRpc) throw erroRpc;

      setMensagem(
        decisao === "approved"
          ? "Solicitação aprovada com sucesso."
          : "Solicitação rejeitada. A justificativa foi registrada."
      );

      setDecisaoAberta(null);
      setJustificativa("");

      await carregarSolicitacoes();
    } catch (error) {
      setErro(`Não foi possível registrar a decisão: ${detalharErro(error)}`);
    } finally {
      setProcessandoId(null);
    }
  }

  const pendentes = solicitacoes.filter(item => item.status === "pending");
  const aprovadas = solicitacoes.filter(item => item.status === "approved");
  const rejeitadas = solicitacoes.filter(item => item.status === "rejected");

  if (carregando) {
    return (
      <>
        <style>{estilos}</style>
        <div className="nv-parts-loading">
          <RefreshCw size={18} />
          Carregando solicitações de peças...
        </div>
      </>
    );
  }

  return (
    <>
      <style>{estilos}</style>

      <div className="nv-parts">
        <section className="nv-parts-header">
          <h3>
            <Package size={21} />
            Gestão de solicitações de peças
          </h3>
          <p>
            Analise solicitações registradas pelos técnicos, consulte as
            informações e registre a decisão da gestão.
          </p>
        </section>

        {erro && (
          <div className="nv-parts-alert error">
            <AlertTriangle size={16} style={{ verticalAlign: "middle" }} />
            {" "}{erro}
          </div>
        )}

        {mensagem && (
          <div className="nv-parts-alert success">
            <CheckCircle2 size={16} style={{ verticalAlign: "middle" }} />
            {" "}{mensagem}
          </div>
        )}

        <div className="nv-parts-stats">
          <div className="nv-parts-stat">
            <strong>{solicitacoes.length}</strong>
            <span>Total de solicitações</span>
          </div>
          <div className="nv-parts-stat">
            <strong>{pendentes.length}</strong>
            <span>Aguardando análise</span>
          </div>
          <div className="nv-parts-stat">
            <strong>{aprovadas.length + rejeitadas.length}</strong>
            <span>Solicitações analisadas</span>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 14 }}>
          <button
            type="button"
            className="nv-parts-button secondary"
            onClick={() => void carregarSolicitacoes()}
            disabled={atualizando}
          >
            <RefreshCw size={15} />
            {atualizando ? "Atualizando..." : "Atualizar lista"}
          </button>
        </div>

        {solicitacoes.length === 0 ? (
          <div className="nv-parts-empty">
            <Package size={32} />
            <strong>Nenhuma solicitação encontrada</strong>
            <p>Quando um técnico registrar uma solicitação de peça, ela aparecerá aqui.</p>
          </div>
        ) : (
          solicitacoes.map(item => {
            const pendente = item.status === "pending";
            const rejeitando = decisaoAberta === item.id;

            return (
              <article className="nv-parts-card" key={item.id}>
                <div className="nv-parts-card-top">
                  <div>
                    <h4>{item.part_name || "Peça não identificada"}</h4>
                    <p>
                      <strong>Ordem:</strong> {item.order_title}
                    </p>
                  </div>

                  <span className={`nv-parts-badge ${
                    item.status === "approved"
                      ? "approved"
                      : item.status === "rejected"
                        ? "rejected"
                        : pendente
                          ? ""
                          : "other"
                  }`}>
                    {pendente ? <Clock size={13} /> : null}
                    {nomeStatus(item.status)}
                  </span>
                </div>

                <p>
                  <strong>Cliente:</strong> {item.client_name}
                </p>
                <p>
                  <strong>Elevador:</strong> {item.elevator_name}
                </p>
                <p>
                  <strong>Técnico solicitante:</strong> {item.technician_name}
                </p>
                <p>
                  <strong>Quantidade:</strong> {item.quantity ?? "Não informada"}
                </p>
                <p>
                  <strong>Defeito identificado:</strong>{" "}
                  {item.defect_description || "Não informado"}
                </p>
                <p>
                  <strong>Motivo da substituição:</strong>{" "}
                  {item.replacement_reason || "Não informado"}
                </p>
                <p>
                  <strong>Data da solicitação:</strong>{" "}
                  {formatarData(item.created_at)}
                </p>

                {item.photo_url && (
                  <div>
                    <p>
                      <ImageIcon size={15} style={{ verticalAlign: "middle" }} />
                      {" "}<strong>Foto anexada</strong>
                    </p>
                    <a
                      href={item.photo_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <img
                        className="nv-parts-photo"
                        src={item.photo_url}
                        alt={`Foto da peça ${item.part_name || ""}`}
                      />
                    </a>
                  </div>
                )}

                {!item.photo_url && item.photo_path && (
                  <p>
                    <ImageIcon size={14} style={{ verticalAlign: "middle" }} />
                    {" "}Foto cadastrada, mas não foi possível gerar o link de visualização.
                  </p>
                )}

                {!item.photo_path && (
                  <p>Não foi anexada foto à solicitação.</p>
                )}

                {!pendente && (
                  <div className="nv-parts-decision">
                    <p>
                      <strong>Data da análise:</strong>{" "}
                      {formatarData(item.reviewed_at)}
                    </p>
                    {item.decision_reason && (
                      <p>
                        <strong>Justificativa da decisão:</strong>{" "}
                        {item.decision_reason}
                      </p>
                    )}
                  </div>
                )}

                {pendente && (
                  <div className="nv-parts-actions">
                    <button
                      type="button"
                      className="nv-parts-button approve"
                      disabled={processandoId === item.id}
                      onClick={() => void analisarSolicitacao(item.id, "approved")}
                    >
                      <CheckCircle2 size={15} />
                      {processandoId === item.id ? "Processando..." : "Aprovar solicitação"}
                    </button>

                    <button
                      type="button"
                      className="nv-parts-button reject"
                      disabled={processandoId === item.id}
                      onClick={() => {
                        setErro("");
                        setDecisaoAberta(rejeitando ? null : item.id);
                        setJustificativa("");
                      }}
                    >
                      <XCircle size={15} />
                      Rejeitar solicitação
                    </button>

                    {rejeitando && (
                      <div style={{ width: "100%" }}>
                        <label htmlFor={`motivo-${item.id}`}>
                          Justificativa obrigatória da rejeição
                        </label>
                        <textarea
                          id={`motivo-${item.id}`}
                          className="nv-parts-reason"
                          value={justificativa}
                          onChange={event => setJustificativa(event.target.value)}
                          placeholder="Explique o motivo da rejeição..."
                          maxLength={1000}
                        />
                        <div className="nv-parts-actions">
                          <button
                            type="button"
                            className="nv-parts-button reject"
                            disabled={
                              processandoId === item.id ||
                              !justificativa.trim()
                            }
                            onClick={() => void analisarSolicitacao(item.id, "rejected")}
                          >
                            <Send size={14} />
                            Confirmar rejeição
                          </button>

                          <button
                            type="button"
                            className="nv-parts-button secondary"
                            onClick={() => {
                              setDecisaoAberta(null);
                              setJustificativa("");
                            }}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}

        {solicitacoes.length > 0 && (
          <p style={{ color: "#718ba5", fontSize: 10, marginTop: 16 }}>
            {aprovadas.length} aprovada(s), {rejeitadas.length} rejeitada(s)
            e {pendentes.length} pendente(s). Empresa: {empresaId ? "vinculada" : "não identificada"}.
          </p>
        )}
      </div>
    </>
  );
}
