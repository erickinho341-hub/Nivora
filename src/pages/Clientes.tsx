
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
  Clock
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

const campoStyle = {
  width: "100%",
  padding: "12px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  marginTop: "6px",
  boxSizing: "border-box" as const,
  fontSize: "14px"
};

function normalizar(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("Condomínio");
  const [documento, setDocumento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [endereco, setEndereco] = useState("");

  const [pesquisa, setPesquisa] = useState("");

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

      const { data, error } = await database
        .from("clients")
        .select(
          "id, name, client_type, document, phone, email, address, user_id"
        )
        .eq("company_id", vinculo.company_id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setClientes((data || []) as Cliente[]);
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
      const { error } = await database
        .from("clients")
        .insert({
          company_id: companyId,
          name: nome.trim(),
          client_type: tipo,
          document: documento.trim() || null,
          phone: telefone.trim() || null,
          email: email.trim() || null,
          address: endereco.trim() || null
        });

      if (error) throw error;

      setNome("");
      setTipo("Condomínio");
      setDocumento("");
      setTelefone("");
      setEmail("");
      setEndereco("");

      setMensagem("Cliente cadastrado com sucesso!");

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
        "nivora-criar-acesso-cliente",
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
    <section className="module-page">
      <Users size={36} />

      <h2>Cadastro de clientes</h2>

      <p>
        Cadastre, pesquise e consulte os clientes atendidos pela sua empresa.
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
          Novo cliente
        </h3>

        <form
          onSubmit={cadastrarCliente}
          style={{
            display: "grid",
            gap: "14px"
          }}
        >
          <div>
            <label>Nome do cliente *</label>
            <input
              style={campoStyle}
              value={nome}
              onChange={event => setNome(event.target.value)}
              placeholder="Nome do condomínio ou empresa"
              required
            />
          </div>

          <div>
            <label>Tipo de cliente</label>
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
            <label>CPF ou CNPJ</label>
            <input
              style={campoStyle}
              value={documento}
              onChange={event => setDocumento(event.target.value)}
              placeholder="Documento"
            />
          </div>

          <div>
            <label>Telefone</label>
            <input
              style={campoStyle}
              value={telefone}
              onChange={event => setTelefone(event.target.value)}
              placeholder="Telefone"
            />
          </div>

          <div>
            <label>E-mail</label>
            <input
              style={campoStyle}
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              placeholder="E-mail"
            />
          </div>

          <div>
            <label>Endereço</label>
            <input
              style={campoStyle}
              value={endereco}
              onChange={event => setEndereco(event.target.value)}
              placeholder="Endereço completo"
            />
          </div>

          <button
            className="primary"
            type="submit"
            disabled={salvando || carregando || !companyId}
          >
            <Save size={18} />
            {salvando ? "Salvando..." : "Cadastrar cliente"}
          </button>
        </form>
      </div>

      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap"
          }}
        >
          <h3>
            <Building2 size={20} />
            Clientes cadastrados
          </h3>

          <button
            className="nav-button"
            onClick={() => void carregarClientes()}
            disabled={carregando}
          >
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>

        <div style={{ marginTop: "16px", position: "relative" }}>
          <Search
            size={19}
            style={{
              position: "absolute",
              left: "12px",
              top: "19px",
              color: "#64748b"
            }}
          />

          <input
            style={{
              ...campoStyle,
              paddingLeft: "40px",
              paddingRight: pesquisa ? "40px" : "12px"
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
                right: "8px",
                top: "12px",
                border: "none",
                background: "transparent",
                cursor: "pointer",
                padding: "8px"
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>

        {carregando ? (
          <p>Carregando clientes...</p>
        ) : clientes.length === 0 ? (
          <p>Nenhum cliente cadastrado nesta empresa.</p>
        ) : clientesFiltrados.length === 0 ? (
          <p>Nenhum cliente encontrado para essa pesquisa.</p>
        ) : (
          <>
            <p>
              Exibindo {clientesFiltrados.length} de {clientes.length} clientes
            </p>

            {clientesFiltrados.map(cliente => (
              <div className="card" key={cliente.id}>
                <strong>{cliente.name}</strong>
                <p>{cliente.client_type}</p>

                {cliente.document && (
                  <p>Documento: {cliente.document}</p>
                )}

                {cliente.phone && (
                  <p>Telefone: {cliente.phone}</p>
                )}

                {cliente.email && (
                  <p>
                    <Mail size={15} style={{ verticalAlign: "middle" }} />{" "}
                    {cliente.email}
                  </p>
                )}

                {cliente.address && (
                  <p>Endereço: {cliente.address}</p>
                )}

                <div
                  style={{
                    marginTop: "14px",
                    paddingTop: "12px",
                    borderTop: "1px solid #e5e7eb"
                  }}
                >
                  {cliente.user_id ? (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        color: "#15803d"
                      }}
                    >
                      <CircleCheck size={18} />
                      <strong>Acesso vinculado</strong>
                    </div>
                  ) : (
                    <>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          color: "#b45309",
                          marginBottom: "10px"
                        }}
                      >
                        <Clock size={18} />
                        <strong>Sem acesso ao portal</strong>
                      </div>

                      <button
                        type="button"
                        className="primary"
                        disabled={
                          !cliente.email?.trim() ||
                          criandoAcesso !== null
                        }
                        onClick={() => void criarAcesso(cliente)}
                      >
                        <UserPlus size={18} />
                        {criandoAcesso === cliente.id
                          ? "Criando acesso..."
                          : "Criar acesso ao portal"}
                      </button>

                      {!cliente.email?.trim() && (
                        <small
                          style={{
                            display: "block",
                            marginTop: "8px",
                            color: "#b45309"
                          }}
                        >
                          Cadastre um e-mail para liberar esta opção.
                        </small>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
