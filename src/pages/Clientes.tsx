
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { database } from "../lib/database";
import {
  Users,
  PlusCircle,
  RefreshCw,
  Building2,
  Save,
  Search,
  X,
  UserPlus,
  Mail,
  CircleCheck,
  Clock,
  Phone,
  MapPin,
  FileText,
  AlertCircle,
  CheckCircle2,
  UserRound,
  ChevronRight,
  ArrowLeft,
  Settings2,
  History,
  MessageCircle
} from "lucide-react";

interface Cliente {
  id: string;
  name: string;
  client_type: string;
  document: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  user_id: string | null;
}

interface ElevadorCliente {
  id: string; client_id: string; identification: string;
  elevator_type: string | null; manufacturer: string | null;
  model: string | null; serial_number: string | null; status: string | null;
}
interface OrdemCliente {
  id: string; client_id: string | null; elevator_id: string | null;
  title: string | null; type: string | null; status: string | null; created_at: string | null;
}

function normalizar(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const tema = {
  fundo: "#071426",
  painel: "#0d2038",
  painelClaro: "#112945",
  borda: "rgba(148, 180, 215, 0.16)",
  texto: "#f1f7ff",
  secundario: "#9bb0c8",
  azul: "#1688f8",
  ciano: "#35d5e8"
};

const cardStyle = {
  background: tema.painel,
  border: `1px solid ${tema.borda}`,
  borderRadius: "18px",
  padding: "20px",
  color: tema.texto,
  boxShadow: "0 12px 30px rgba(0,0,0,0.12)"
};

const campoStyle = {
  width: "100%",
  padding: "12px 13px",
  border: `1px solid ${tema.borda}`,
  borderRadius: "10px",
  marginTop: "7px",
  boxSizing: "border-box" as const,
  fontSize: "14px",
  background: "#091b30",
  color: tema.texto,
  outline: "none"
};

const botaoPrimario = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  padding: "12px 16px",
  border: 0,
  borderRadius: "10px",
  background: "linear-gradient(135deg, #0879ee, #16a6e8)",
  color: "#fff",
  fontWeight: 700,
  fontSize: "13px",
  cursor: "pointer"
};

const botaoSecundario = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  padding: "10px 13px",
  border: `1px solid ${tema.borda}`,
  borderRadius: "10px",
  background: tema.painelClaro,
  color: tema.texto,
  fontWeight: 600,
  fontSize: "12px",
  cursor: "pointer"
};

const tituloSecao = {
  display: "flex",
  alignItems: "center",
  gap: "9px",
  color: tema.texto,
  fontSize: "17px",
  fontWeight: 750,
  margin: "0 0 16px"
};

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [elevadores, setElevadores] = useState<ElevadorCliente[]>([]);
  const [ordens, setOrdens] = useState<OrdemCliente[]>([]);
  const [clienteSelecionado, setClienteSelecionado] = useState<string | null>(null);

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("Condomínio");
  const [documento, setDocumento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [endereco, setEndereco] = useState("");
  const [editandoClienteId, setEditandoClienteId] = useState<string | null>(null);

  const [pesquisa, setPesquisa] = useState("");
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [criandoAcesso, setCriandoAcesso] = useState<string | null>(null);

  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const clientesFiltrados = useMemo(() => {
    const termo = normalizar(pesquisa);

    if (!termo) return clientes;

    const termoDocumento = termo.replace(/\D/g, "");

    return clientes.filter(cliente => {
      const nomeCliente = normalizar(cliente.name);
      const documentoCliente = normalizar(cliente.document || "");
      const documentoNumerico = documentoCliente.replace(/\D/g, "");

      return (
        nomeCliente.includes(termo) ||
        documentoCliente.includes(termo) ||
        (
          termoDocumento.length > 0 &&
          documentoNumerico.includes(termoDocumento)
        )
      );
    });
  }, [clientes, pesquisa]);

  const clienteDetalhe = clientes.find(cliente => cliente.id === clienteSelecionado) || null;
  const elevadoresDoCliente = elevadores.filter(item => item.client_id === clienteSelecionado);
  const ordensDoCliente = ordens.filter(item => item.client_id === clienteSelecionado || elevadoresDoCliente.some(elevador => elevador.id === item.elevator_id)).slice(0, 8);

  const totalComAcesso = clientes.filter(cliente => cliente.user_id).length;
  const totalSemAcesso = clientes.length - totalComAcesso;

  async function carregarClientes() {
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

      const { data: vinculo, error: vinculoError } = await database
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

      const [clientesResult, elevadoresResult, ordensResult] = await Promise.all([
        database.from("clients")
          .select("id, name, client_type, document, phone, email, address, user_id")
          .eq("company_id", vinculo.company_id)
          .order("created_at", { ascending: false }),
        database.from("elevators")
          .select("id, client_id, identification, elevator_type, manufacturer, model, serial_number, status")
          .eq("company_id", vinculo.company_id)
          .order("identification"),
        database.from("maintenance_orders")
          .select("id, client_id, elevator_id, title, type, status, created_at")
          .eq("company_id", vinculo.company_id)
          .order("created_at", { ascending: false })
      ]);

      if (clientesResult.error) throw clientesResult.error;
      if (elevadoresResult.error) throw elevadoresResult.error;
      if (ordensResult.error) throw ordensResult.error;

      setClientes((clientesResult.data || []) as Cliente[]);
      setElevadores((elevadoresResult.data || []) as ElevadorCliente[]);
      setOrdens((ordensResult.data || []) as OrdemCliente[]);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os clientes."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarClientes();
  }, []);

  async function cadastrarCliente(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!database || !companyId) {
      setErro("Não foi possível identificar a empresa.");
      return;
    }

    if (!nome.trim()) {
      setErro("Informe o nome do cliente.");
      return;
    }

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const dadosCliente = {
        company_id: companyId,
        name: nome.trim(),
        client_type: tipo,
        document: documento.trim() || null,
        phone: telefone.trim() || null,
        email: email.trim() || null,
        address: endereco.trim() || null
      };

      const resultado = editandoClienteId
        ? await database.from("clients").update(dadosCliente).eq("id", editandoClienteId).eq("company_id", companyId)
        : await database.from("clients").insert(dadosCliente);
      const { error } = resultado;

      if (error) throw error;

      setNome("");
      setTipo("Condomínio");
      setDocumento("");
      setTelefone("");
      setEmail("");
      setEndereco("");
      setMostrarFormulario(false);
      setEditandoClienteId(null);

      setMensagem(editandoClienteId ? "Cadastro do cliente atualizado com sucesso!" : "Cliente cadastrado com sucesso!");

      await carregarClientes();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar o cliente."
      );
    } finally {
      setSalvando(false);
    }
  }

  function editarCliente(cliente: Cliente) {
    setEditandoClienteId(cliente.id);
    setNome(cliente.name || "");
    setTipo(cliente.client_type || "Condomínio");
    setDocumento(cliente.document || "");
    setTelefone(cliente.phone || "");
    setEmail(cliente.email || "");
    setEndereco(cliente.address || "");
    setMostrarFormulario(true);
    setClienteSelecionado(null);
    setErro("");
    setMensagem("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function compartilharInstrucoesWhatsApp(cliente: Cliente) {
    let telefone = (cliente.phone || "").replace(/\D/g, "");
    if (telefone.length === 10 || telefone.length === 11) telefone = `55${telefone}`;
    const mensagem = [
      `Olá, ${cliente.name}!`,
      "",
      cliente.user_id\n        ? "Seu acesso ao NIVORA CLIENT está disponível."\n        : "Estamos preparando seu acesso ao NIVORA CLIENT. O convite de ativação será enviado ao e-mail cadastrado.",
      "Acesse: https://erickinho341-hub.github.io/Nivora/",
      "",
      "Como começar:",
      "1. Entre com o e-mail informado no cadastro.",
      "2. Siga as instruções recebidas para definir sua senha, se solicitado.",
      "3. No portal, consulte os elevadores vinculados, chamados e histórico disponibilizado pela empresa de manutenção.",
      "4. Para dúvidas sobre informações técnicas ou atendimento, fale diretamente com a empresa responsável.",
      "",
      "Este portal é destinado à consulta e ao acompanhamento. Não substitui canais de emergência nem a assistência técnica."
    ].join("\n");
    const destino = telefone
      ? `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`
      : `https://wa.me/?text=${encodeURIComponent(mensagem)}`;
    window.open(destino, "_blank", "noopener,noreferrer");
  }

  async function criarAcesso(cliente: Cliente) {
    if (!database) {
      setErro("Banco de dados não configurado.");
      return;
    }

    if (!cliente.email?.trim()) {
      setErro(
        "Este cliente não possui e-mail cadastrado. Atualize o cadastro antes de criar o acesso."
      );
      return;
    }

    if (cliente.user_id) {
      setErro("Este cliente já possui uma conta vinculada.");
      return;
    }

    const confirmar = window.confirm(
      `Deseja criar o acesso ao NIVORA CLIENT para ${cliente.name}?\n\nO convite será enviado para ${cliente.email}.`
    );

    if (!confirmar) return;

    setCriandoAcesso(cliente.id);
    setErro("");
    setMensagem("");

    try {
      const {
        data: { session },
        error: sessionError
      } = await database.auth.getSession();

      if (sessionError) throw sessionError;

      if (!session?.access_token) {
        throw new Error(
          "Sua sessão expirou. Entre novamente no NIVORA."
        );
      }

      const { data, error } = await database.functions.invoke(
        "super-endpoint",
        {
          body: {
            client_id: cliente.id
          },
          headers: {
            Authorization: `Bearer ${session.access_token}`
          }
        }
      );

      if (error) {
        let detalhe = error.message;

        try {
          const contexto = (error as any).context;

          if (contexto && typeof contexto.json === "function") {
            const corpo = await contexto.json();
            detalhe = corpo.error || detalhe;
          }
        } catch {
          // Mantém a mensagem original.
        }

        throw new Error(detalhe);
      }

      if (!data?.success) {
        throw new Error(
          data?.error || "Não foi possível criar o acesso."
        );
      }

      setMensagem(
        data.message || "Convite enviado e acesso criado com sucesso!"
      );

      await carregarClientes();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível criar o acesso do cliente."
      );
    } finally {
      setCriandoAcesso(null);
    }
  }

  return (
    <section style={{ color: tema.texto, display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{
        padding: "22px",
        borderRadius: 18,
        border: "1px solid rgba(53,213,232,0.2)",
        background: "linear-gradient(115deg, rgba(15,65,111,0.9), rgba(10,35,61,0.96))"
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          color: tema.ciano,
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: 1.5
        }}>
          <Users size={18} />
          NIVORA CONNECT
        </div>

        <h2 style={{ fontSize: 23, margin: "10px 0 6px" }}>
          Gestão de clientes
        </h2>

        <p style={{ color: "#c0d5e9", fontSize: 13, margin: 0, lineHeight: 1.6 }}>
          Organize os cadastros e gerencie o acesso dos clientes ao portal NIVORA CLIENT.
        </p>
      </div>

      {erro && (
        <div style={{
          ...cardStyle,
          display: "flex",
          alignItems: "flex-start",
          gap: 10,
          borderColor: "rgba(251,113,133,0.4)",
          color: "#fda4af"
        }}>
          <AlertCircle size={19} />
          <span>{erro}</span>
        </div>
      )}

      {mensagem && (
        <div style={{
          ...cardStyle,
          display: "flex",
          alignItems: "center",
          gap: 10,
          borderColor: "rgba(74,222,128,0.35)",
          color: "#86efac"
        }}>
          <CheckCircle2 size={19} />
          <span>{mensagem}</span>
        </div>
      )}

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
        gap: 12
      }}>
        <div style={cardStyle}>
          <Users color={tema.ciano} size={22} />
          <div style={{ fontSize: 27, fontWeight: 800, marginTop: 13 }}>
            {carregando ? "—" : clientes.length}
          </div>
          <div style={{ color: tema.secundario, fontSize: 12 }}>
            Total de clientes
          </div>
        </div>

        <div style={cardStyle}>
          <CircleCheck color="#4ade80" size={22} />
          <div style={{ fontSize: 27, fontWeight: 800, marginTop: 13 }}>
            {carregando ? "—" : totalComAcesso}
          </div>
          <div style={{ color: tema.secundario, fontSize: 12 }}>
            Com acesso ao portal
          </div>
        </div>

        <div style={cardStyle}>
          <Clock color="#fbbf24" size={22} />
          <div style={{ fontSize: 27, fontWeight: 800, marginTop: 13 }}>
            {carregando ? "—" : totalSemAcesso}
          </div>
          <div style={{ color: tema.secundario, fontSize: 12 }}>
            Sem acesso ao portal
          </div>
        </div>
      </div>

      {clienteDetalhe && (
        <section style={{ ...cardStyle, borderColor: "rgba(53,213,232,.3)", background: "linear-gradient(135deg,#102b47,#0b1d32)", marginBottom: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button type="button" style={botaoSecundario} onClick={() => setClienteSelecionado(null)}><ArrowLeft size={15} /> Voltar à carteira</button>
            <span style={{ color: tema.ciano, fontSize: 10, fontWeight: 800, letterSpacing: 1.2 }}>FICHA DO CLIENTE</span>
          </div>
          <h2 style={{ margin: "18px 0 5px", fontSize: 24, color: tema.texto }}>{clienteDetalhe.name}</h2>
          <p style={{ margin: 0, color: tema.secundario, fontSize: 12 }}>{clienteDetalhe.client_type} · {clienteDetalhe.document || "Documento não informado"}</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, marginTop: 18 }}>
            {[
              { label: "Elevadores vinculados", value: elevadoresDoCliente.length },
              { label: "Ordens registradas", value: ordensDoCliente.length },
              { label: "Acesso ao portal", value: clienteDetalhe.user_id ? "Ativo" : "Não ativado" }
            ].map(item => <div key={item.label} style={{ padding: 14, borderRadius: 12, background: "rgba(4,15,28,.42)", border: "1px solid rgba(148,180,215,.12)" }}><div style={{ color: tema.secundario, fontSize: 10 }}>{item.label}</div><strong style={{ display: "block", marginTop: 7, color: tema.texto, fontSize: 22 }}>{item.value}</strong></div>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, marginTop: 17 }}>
            <div style={{ padding: 15, borderRadius: 12, background: "rgba(4,15,28,.3)" }}>
              <h4 style={{ margin: "0 0 10px", color: tema.texto, display: "flex", gap: 8, alignItems: "center" }}><UserRound size={16} color={tema.ciano}/> Contato</h4>
              <p style={{ margin: "6px 0", color: "#c4d4e5", fontSize: 12 }}>{clienteDetalhe.phone || "Telefone não informado"}</p>
              <p style={{ margin: "6px 0", color: "#c4d4e5", fontSize: 12, overflowWrap: "anywhere" }}>{clienteDetalhe.email || "E-mail não informado"}</p>
              <p style={{ margin: "6px 0", color: "#c4d4e5", fontSize: 12 }}>{clienteDetalhe.address || "Endereço não informado"}</p>
            </div>
            <div style={{ padding: 15, borderRadius: 12, background: "rgba(4,15,28,.3)" }}>
              <h4 style={{ margin: "0 0 10px", color: tema.texto, display: "flex", gap: 8, alignItems: "center" }}><Settings2 size={16} color={tema.ciano}/> Cadastro e acesso</h4>
              <p style={{ margin: "6px 0", color: "#c4d4e5", fontSize: 12 }}>Tipo: {clienteDetalhe.client_type}</p>
              <p style={{ margin: "6px 0", color: "#c4d4e5", fontSize: 12 }}>Documento: {clienteDetalhe.document || "Não informado"}</p>
              <p style={{ margin: "6px 0", color: "#c4d4e5", fontSize: 12 }}>Portal: {clienteDetalhe.user_id ? "Conta vinculada" : "Sem conta vinculada"}</p>
            </div>
          </div>
          <div style={{ marginTop: 20 }}>
            <h3 style={{ ...tituloSecao, fontSize: 15 }}><Building2 size={17} color={tema.ciano}/> Equipamentos do cliente</h3>
            {elevadoresDoCliente.length === 0 ? <p style={{ color: tema.secundario, fontSize: 12 }}>Nenhum elevador vinculado a este cliente.</p> : elevadoresDoCliente.map(elevador => (
              <article key={elevador.id} style={{ padding: 14, borderRadius: 12, background: "rgba(4,15,28,.35)", border: "1px solid rgba(148,180,215,.13)", marginTop: 9 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}><strong style={{ color: tema.texto, fontSize: 13 }}>{elevador.identification}</strong><span style={{ color: tema.ciano, fontSize: 10 }}>{elevador.status || "Situação não informada"}</span></div>
                <p style={{ margin: "8px 0 0", color: "#c4d4e5", fontSize: 11 }}>{[elevador.manufacturer, elevador.model].filter(Boolean).join(" ") || "Fabricante/modelo não informado"} · Tipo: {elevador.elevator_type || "Não informado"} · Série: {elevador.serial_number || "Não informada"}</p>
              </article>
            ))}
          </div>
          <div style={{ marginTop: 20 }}>
            <h3 style={{ ...tituloSecao, fontSize: 15 }}><History size={17} color={tema.ciano}/> Histórico recente de serviços</h3>
            {ordensDoCliente.length === 0 ? <p style={{ color: tema.secundario, fontSize: 12 }}>Ainda não há ordens de serviço vinculadas a este cliente.</p> : ordensDoCliente.map(ordem => (
              <div key={ordem.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "11px 0", borderBottom: "1px solid rgba(148,180,215,.1)" }}>
                <div><strong style={{ color: tema.texto, fontSize: 12 }}>{ordem.title || "Ordem de serviço"}</strong><div style={{ color: tema.secundario, fontSize: 10, marginTop: 4 }}>{ordem.created_at ? new Date(ordem.created_at).toLocaleDateString("pt-BR") : "Data não informada"} · {ordem.type || "Tipo não informado"}</div></div>
                <span style={{ color: tema.ciano, fontSize: 10 }}>{ordem.status || "Situação não informada"}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <div style={cardStyle}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap"
        }}>
          <div>
            <h3 style={{ ...tituloSecao, marginBottom: 5 }}>
              <PlusCircle color={tema.ciano} size={20} />
              {editandoClienteId ? "Editar cliente" : "Novo cliente"}
            </h3>
            <p style={{ ...textoSecundario, margin: 0 }}>
              {editandoClienteId ? "Atualize os dados do cadastro selecionado." : "Cadastre um condomínio, empresa ou proprietário."}
            </p>
          </div>

          <button
            type="button"
            style={mostrarFormulario ? botaoSecundario : botaoPrimario}
            onClick={() => {
              setMostrarFormulario(valor => !valor);
              setErro("");
              setMensagem("");
            }}
          >
            {mostrarFormulario ? <X size={17} /> : <PlusCircle size={17} />}
            {mostrarFormulario ? "Fechar formulário" : "Cadastrar cliente"}
          </button>
        </div>

        {mostrarFormulario && (
          <form
            onSubmit={cadastrarCliente}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 15,
              marginTop: 22,
              paddingTop: 20,
              borderTop: `1px solid ${tema.borda}`
            }}
          >
            <div>
              <label style={{ fontSize: 12, color: tema.secundario }}>
                Nome do cliente *
              </label>
              <input
                style={campoStyle}
                value={nome}
                onChange={event => setNome(event.target.value)}
                placeholder="Nome do condomínio ou empresa"
                required
              />
            </div>

            <div>
              <label style={{ fontSize: 12, color: tema.secundario }}>
                Tipo de cliente
              </label>
              <select
                style={campoStyle}
                value={tipo}
                onChange={event => setTipo(event.target.value)}
              >
                <option>Condomínio</option>
                <option>Empresa</option>
                <option>Proprietário</option>
                <option>Outro</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12, color: tema.secundario }}>
                CPF ou CNPJ
              </label>
              <input
                style={campoStyle}
                value={documento}
                onChange={event => setDocumento(event.target.value)}
                placeholder="Documento"
              />
            </div>

            <div>
              <label style={{ fontSize: 12, color: tema.secundario }}>
                WhatsApp do cliente (com DDD)
              </label>
              <input
                style={campoStyle}
                value={telefone}
                onChange={event => setTelefone(event.target.value)}
                placeholder="Ex.: (38) 99999-9999"
              />
            </div>

            <div>
              <label style={{ fontSize: 12, color: tema.secundario }}>
                E-mail
              </label>
              <input
                style={campoStyle}
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="E-mail"
              />
            </div>

            <div>
              <label style={{ fontSize: 12, color: tema.secundario }}>
                Endereço
              </label>
              <input
                style={campoStyle}
                value={endereco}
                onChange={event => setEndereco(event.target.value)}
                placeholder="Endereço completo"
              />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <button
                type="submit"
                style={{
                  ...botaoPrimario,
                  width: "100%",
                  opacity: salvando || carregando || !companyId ? 0.6 : 1
                }}
                disabled={salvando || carregando || !companyId}
              >
                <Save size={17} />
                {salvando ? "Salvando..." : editandoClienteId ? "Salvar alterações" : "Salvar cadastro"}
              </button>
            </div>
          </form>
        )}
      </div>

      <div style={cardStyle}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap"
        }}>
          <div>
            <h3 style={{ ...tituloSecao, marginBottom: 5 }}>
              <Building2 color={tema.ciano} size={20} />
              Clientes cadastrados
            </h3>
            <p style={{ ...textoSecundario, margin: 0 }}>
              Consulte os registros vinculados à sua empresa.
            </p>
          </div>

          <button
            type="button"
            style={botaoSecundario}
            onClick={() => void carregarClientes()}
            disabled={carregando}
          >
            <RefreshCw size={15} />
            Atualizar
          </button>
        </div>

        <div style={{ marginTop: 18, position: "relative" }}>
          <Search
            size={18}
            style={{
              position: "absolute",
              left: 13,
              top: 16,
              color: tema.secundario
            }}
          />

          <input
            style={{
              ...campoStyle,
              paddingLeft: 42,
              paddingRight: pesquisa ? 42 : 13
            }}
            value={pesquisa}
            onChange={event => setPesquisa(event.target.value)}
            placeholder="Pesquisar por nome, CPF ou CNPJ..."
          />

          {pesquisa && (
            <button
              type="button"
              aria-label="Limpar pesquisa"
              onClick={() => setPesquisa("")}
              style={{
                position: "absolute",
                right: 8,
                top: 8,
                border: 0,
                background: "transparent",
                color: tema.secundario,
                cursor: "pointer",
                padding: 8
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>

        <p style={{ ...textoSecundario, marginTop: 13 }}>
          {carregando
            ? "Carregando clientes..."
            : `Exibindo ${clientesFiltrados.length} de ${clientes.length} clientes`}
        </p>

        {carregando ? (
          <div style={{ padding: 25, textAlign: "center", color: tema.secundario }}>
            <RefreshCw size={22} />
            <p>Carregando registros...</p>
          </div>
        ) : clientes.length === 0 ? (
          <div style={{ padding: 25, textAlign: "center", color: tema.secundario }}>
            <Users size={28} />
            <p>Nenhum cliente cadastrado nesta empresa.</p>
          </div>
        ) : clientesFiltrados.length === 0 ? (
          <div style={{ padding: 25, textAlign: "center", color: tema.secundario }}>
            <Search size={28} />
            <p>Nenhum cliente encontrado para essa pesquisa.</p>
          </div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: 13,
            marginTop: 12
          }}>
            {clientesFiltrados.map(cliente => (
              <article
                key={cliente.id}
                style={{
                  background: tema.painelClaro,
                  border: `1px solid ${tema.borda}`,
                  borderRadius: 14,
                  padding: 16,
                  minWidth: 0
                }}
              >
                <div style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 11
                }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: 12,
                    background: "rgba(53,213,232,0.12)",
                    color: tema.ciano
                  }}>
                    <Building2 size={20} />
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong style={{
                      display: "block",
                      fontSize: 14,
                      overflowWrap: "anywhere"
                    }}>
                      {cliente.name}
                    </strong>
                    <span style={{
                      display: "inline-block",
                      marginTop: 6,
                      color: tema.ciano,
                      fontSize: 11,
                      fontWeight: 700
                    }}>
                      {cliente.client_type}
                    </span>
                  </div>
                </div>

                <div style={{
                  display: "grid",
                  gap: 9,
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: `1px solid ${tema.borda}`,
                  color: "#c4d4e5",
                  fontSize: 12
                }}>
                  {cliente.document && (
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <FileText size={15} color={tema.secundario} />
                      <span>Documento: {cliente.document}</span>
                    </div>
                  )}

                  {cliente.phone && (
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <Phone size={15} color={tema.secundario} />
                      <span>{cliente.phone}</span>
                    </div>
                  )}

                  {cliente.email && (
                    <div style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 0 }}>
                      <Mail size={15} color={tema.secundario} />
                      <span style={{ overflowWrap: "anywhere" }}>{cliente.email}</span>
                    </div>
                  )}

                  {cliente.address && (
                    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                      <MapPin size={15} color={tema.secundario} />
                      <span style={{ overflowWrap: "anywhere" }}>{cliente.address}</span>
                    </div>
                  )}
                </div>

                <div style={{
                  marginTop: 16,
                  paddingTop: 13,
                  borderTop: `1px solid ${tema.borda}`,
                  display: "grid",
                  gap: 9
                }}>
                  <button type="button" style={{ ...botaoSecundario, width: "100%" }} onClick={() => setClienteSelecionado(cliente.id)}>
                    <FileText size={15} /> Abrir ficha completa <ChevronRight size={15} />
                  </button>
                  <button type="button" style={{ ...botaoSecundario, width: "100%" }} onClick={() => editarCliente(cliente)}>
                    <Save size={15} /> Editar cadastro
                  </button>
                  {cliente.user_id ? (
                    <>
                      <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        color: "#86efac",
                        fontSize: 12,
                        fontWeight: 700
                      }}>
                        <CircleCheck size={17} />
                        Acesso vinculado ao portal
                      </div>

                    </>
                  ) : (
                    <>
                      <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        color: "#fbbf24",
                        fontSize: 12,
                        fontWeight: 700,
                        marginBottom: 11
                      }}>
                        <Clock size={17} />
                        Sem acesso ao portal
                      </div>

                      <button
                        type="button"
                        style={{
                          ...botaoPrimario,
                          width: "100%",
                          opacity: !cliente.email?.trim() || criandoAcesso !== null ? 0.55 : 1
                        }}
                        disabled={
                          !cliente.email?.trim() ||
                          criandoAcesso !== null
                        }
                        onClick={() => void criarAcesso(cliente)}
                      >
                        <UserPlus size={16} />
                        {criandoAcesso === cliente.id
                          ? "Criando acesso..."
                          : "Criar acesso ao portal"}
                        {criandoAcesso !== cliente.id && <ChevronRight size={15} />}
                      </button>

                      {!cliente.email?.trim() && (
                        <small style={{
                          display: "block",
                          marginTop: 9,
                          color: "#fbbf24",
                          fontSize: 11,
                          lineHeight: 1.5
                        }}>
                          Cadastre um e-mail para liberar esta opção.
                        </small>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    style={{ ...botaoSecundario, width: "100%", opacity: cliente.phone ? 1 : 0.5 }}
                    disabled={!cliente.phone}
                    onClick={() => compartilharInstrucoesWhatsApp(cliente)}
                  >
                    <MessageCircle size={16} color="#4ade80" />
                    {cliente.user_id ? "Enviar instruções pelo WhatsApp" : "Enviar convite pelo WhatsApp"}
                  </button>
                  {!cliente.phone && <small style={{ color: "#fbbf24", fontSize: 10 }}>Cadastre o WhatsApp para habilitar o envio.</small>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const textoSecundario = {
  color: tema.secundario,
  fontSize: 12,
  lineHeight: 1.6
};
