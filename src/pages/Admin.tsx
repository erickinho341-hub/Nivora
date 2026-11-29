
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Building2,
  Users,
  ShieldCheck,
  PlusCircle,
  RefreshCw,
  Pencil,
  X,
  Save,
  Mail,
  UserPlus
} from "lucide-react";

import { database } from "../lib/database";

interface Empresa {
  id: string;
  name: string;
  cnpj: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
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

export default function Admin() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviandoConvite, setEnviandoConvite] = useState(false);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [empresaEditando, setEmpresaEditando] = useState<string | null>(null);
  const [empresaConvite, setEmpresaConvite] = useState<string | null>(null);

  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [nome, setNome] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [endereco, setEndereco] = useState("");

  const [nomeAdministrador, setNomeAdministrador] = useState("");
  const [emailAdministrador, setEmailAdministrador] = useState("");

  function limparFormulario() {
    setNome("");
    setCnpj("");
    setTelefone("");
    setEmail("");
    setEndereco("");
    setEmpresaEditando(null);
    setMostrarFormulario(false);
  }

  function limparConvite() {
    setNomeAdministrador("");
    setEmailAdministrador("");
    setEmpresaConvite(null);
  }

  async function carregarEmpresas() {
    if (!database) {
      setErro("Banco de dados não configurado.");
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const { data, error } = await database
        .from("companies")
        .select("id, name, cnpj, phone, email, address, created_at")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setEmpresas((data || []) as Empresa[]);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar as empresas."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarEmpresas();
  }, []);

  function iniciarEdicao(empresa: Empresa) {
    setErro("");
    setMensagem("");

    setNome(empresa.name);
    setCnpj(empresa.cnpj || "");
    setTelefone(empresa.phone || "");
    setEmail(empresa.email || "");
    setEndereco(empresa.address || "");

    setEmpresaEditando(empresa.id);
    setMostrarFormulario(true);
  }

  async function salvarEmpresa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!database) {
      setErro("Banco de dados não configurado.");
      return;
    }

    if (!nome.trim()) {
      setErro("Informe o nome da empresa.");
      return;
    }

    setSalvando(true);
    setErro("");
    setMensagem("");

    const dadosEmpresa = {
      name: nome.trim(),
      cnpj: cnpj.trim() || null,
      phone: telefone.trim() || null,
      email: email.trim() || null,
      address: endereco.trim() || null
    };

    try {
      if (empresaEditando) {
        const { data, error } = await database
          .from("companies")
          .update(dadosEmpresa)
          .eq("id", empresaEditando)
          .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
          throw new Error(
            "Nenhuma empresa foi alterada. Verifique sua permissão."
          );
        }

        setMensagem("Empresa atualizada com sucesso!");
      } else {
        const { error } = await database
          .from("companies")
          .insert(dadosEmpresa);

        if (error) throw error;

        setMensagem("Empresa cadastrada com sucesso!");
      }

      limparFormulario();
      await carregarEmpresas();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar os dados."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function enviarConvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!database || !empresaConvite) {
      setErro("Selecione uma empresa válida.");
      return;
    }

    if (!nomeAdministrador.trim() || !emailAdministrador.trim()) {
      setErro("Informe o nome e o e-mail do administrador.");
      return;
    }

    setEnviandoConvite(true);
    setErro("");
    setMensagem("");

    try {
      const { data, error } = await database.functions.invoke(
        "criar-administrador-empresa",
        {
          body: {
            company_id: empresaConvite,
            name: nomeAdministrador.trim(),
            email: emailAdministrador.trim().toLowerCase()
          }
        }
      );

      if (error) {
        throw new Error(
          "Não foi possível concluir o convite. Verifique a função no Supabase antes de tentar novamente."
        );
      }

      if (!data?.success) {
        throw new Error(
          data?.error || "O convite não foi concluído."
        );
      }

      setMensagem(
        `Solicitação de convite concluída para ${emailAdministrador.trim()}. Verifique o envio do e-mail.`
      );

      limparConvite();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o convite."
      );
    } finally {
      setEnviandoConvite(false);
    }
  }

  return (
    <section className="module-page">
      <ShieldCheck size={38} />

      <h2>NIVORA ADMIN</h2>

      <p>
        Administração geral da plataforma NIVORA.
      </p>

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

      <div className="card">
        <Building2 size={28} />

        <h3>Gestão de empresas</h3>

        <p>
          Cadastre e gerencie as empresas autorizadas
          a utilizar o NIVORA.
        </p>

        <button
          className="primary"
          disabled={salvando}
          onClick={() => {
            if (mostrarFormulario) {
              limparFormulario();
            } else {
              limparFormulario();
              setErro("");
              setMensagem("");
              setMostrarFormulario(true);
            }
          }}
        >
          {mostrarFormulario ? (
            <X size={18} />
          ) : (
            <PlusCircle size={18} />
          )}

          {mostrarFormulario ? "Cancelar" : "Cadastrar empresa"}
        </button>

        {mostrarFormulario && (
          <form
            onSubmit={salvarEmpresa}
            style={{
              marginTop: "20px",
              display: "grid",
              gap: "14px"
            }}
          >
            <h3>
              {empresaEditando ? "Editar empresa" : "Nova empresa"}
            </h3>

            <div>
              <label>Nome da empresa *</label>
              <input
                style={campoStyle}
                value={nome}
                onChange={event => setNome(event.target.value)}
                placeholder="Nome da empresa"
                required
              />
            </div>

            <div>
              <label>CNPJ</label>
              <input
                style={campoStyle}
                value={cnpj}
                onChange={event => setCnpj(event.target.value)}
                placeholder="00.000.000/0000-00"
              />
            </div>

            <div>
              <label>Telefone</label>
              <input
                style={campoStyle}
                value={telefone}
                onChange={event => setTelefone(event.target.value)}
                placeholder="Telefone da empresa"
              />
            </div>

            <div>
              <label>E-mail</label>
              <input
                style={campoStyle}
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="empresa@email.com"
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
              disabled={salvando}
            >
              <Save size={18} />
              {salvando
                ? "Salvando..."
                : empresaEditando
                  ? "Salvar alterações"
                  : "Salvar empresa"}
            </button>

            <button
              className="nav-button"
              type="button"
              disabled={salvando}
              onClick={limparFormulario}
            >
              Cancelar edição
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
          <Users size={28} />

          <button
            className="nav-button"
            onClick={carregarEmpresas}
            disabled={carregando}
          >
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>

        <h3>Empresas cadastradas</h3>

        {carregando ? (
          <p>Carregando empresas...</p>
        ) : empresas.length === 0 ? (
          <p>Ainda não existem empresas cadastradas.</p>
        ) : (
          <div style={{ display: "grid", gap: "12px" }}>
            {empresas.map(empresa => (
              <div
                key={empresa.id}
                style={{
                  padding: "14px",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    flexWrap: "wrap"
                  }}
                >
                  <strong>{empresa.name}</strong>

                  <button
                    className="nav-button"
                    onClick={() => iniciarEdicao(empresa)}
                  >
                    <Pencil size={16} />
                    Editar
                  </button>
                </div>

                {empresa.cnpj && <p>CNPJ: {empresa.cnpj}</p>}
                {empresa.phone && <p>Telefone: {empresa.phone}</p>}
                {empresa.email && <p>E-mail: {empresa.email}</p>}
                {empresa.address && <p>Endereço: {empresa.address}</p>}

                <button
                  className="primary"
                  style={{ marginTop: "12px" }}
                  onClick={() => {
                    setErro("");
                    setMensagem("");
                    setEmpresaConvite(empresa.id);
                    setNomeAdministrador("");
                    setEmailAdministrador("");
                  }}
                  disabled={enviandoConvite}
                >
                  <UserPlus size={18} />
                  Convidar administrador
                </button>

                {empresaConvite === empresa.id && (
                  <form
                    onSubmit={enviarConvite}
                    style={{
                      marginTop: "16px",
                      display: "grid",
                      gap: "14px"
                    }}
                  >
                    <h3>
                      <Mail size={18} />
                      Administrador de {empresa.name}
                    </h3>

                    <div>
                      <label>Nome do administrador *</label>
                      <input
                        style={campoStyle}
                        value={nomeAdministrador}
                        onChange={event =>
                          setNomeAdministrador(event.target.value)
                        }
                        placeholder="Nome completo"
                        maxLength={150}
                        required
                      />
                    </div>

                    <div>
                      <label>E-mail do administrador *</label>
                      <input
                        style={campoStyle}
                        type="email"
                        value={emailAdministrador}
                        onChange={event =>
                          setEmailAdministrador(event.target.value)
                        }
                        placeholder="administrador@email.com"
                        maxLength={254}
                        required
                      />
                    </div>

                    <button
                      className="primary"
                      type="submit"
                      disabled={enviandoConvite}
                    >
                      <Mail size={18} />
                      {enviandoConvite
                        ? "Processando convite..."
                        : "Enviar convite"}
                    </button>

                    <button
                      className="nav-button"
                      type="button"
                      disabled={enviandoConvite}
                      onClick={limparConvite}
                    >
                      <X size={16} />
                      Cancelar
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
