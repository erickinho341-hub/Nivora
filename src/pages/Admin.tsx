
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  Building2,
  Users,
  ShieldCheck,
  PlusCircle,
  RefreshCw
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
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [nome, setNome] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [endereco, setEndereco] = useState("");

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

  async function cadastrarEmpresa(event: FormEvent<HTMLFormElement>) {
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

    try {
      const { error } = await database
        .from("companies")
        .insert({
          name: nome.trim(),
          cnpj: cnpj.trim() || null,
          phone: telefone.trim() || null,
          email: email.trim() || null,
          address: endereco.trim() || null
        });

      if (error) throw error;

      setMensagem("Empresa cadastrada com sucesso!");

      setNome("");
      setCnpj("");
      setTelefone("");
      setEmail("");
      setEndereco("");

      setMostrarFormulario(false);

      await carregarEmpresas();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar a empresa."
      );
    } finally {
      setSalvando(false);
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
          onClick={() => {
            setErro("");
            setMensagem("");
            setMostrarFormulario(!mostrarFormulario);
          }}
        >
          <PlusCircle size={18} />
          {mostrarFormulario ? "Cancelar cadastro" : "Cadastrar empresa"}
        </button>

        {mostrarFormulario && (
          <form
            onSubmit={cadastrarEmpresa}
            style={{
              marginTop: "20px",
              display: "grid",
              gap: "14px"
            }}
          >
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
              {salvando ? "Salvando..." : "Salvar empresa"}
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
                <strong>{empresa.name}</strong>

                {empresa.cnpj && <p>CNPJ: {empresa.cnpj}</p>}
                {empresa.phone && <p>Telefone: {empresa.phone}</p>}
                {empresa.email && <p>E-mail: {empresa.email}</p>}
                {empresa.address && <p>Endereço: {empresa.address}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
