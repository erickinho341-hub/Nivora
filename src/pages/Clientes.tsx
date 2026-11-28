
import { useState } from "react";

type Cliente = {
  id: number;
  nome: string;
  tipo: string;
  documento: string;
  telefone: string;
  email: string;
  endereco: string;
};

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("Condomínio");
  const [documento, setDocumento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [endereco, setEndereco] = useState("");

  function cadastrarCliente() {
    if (!nome.trim()) {
      alert("Informe o nome do cliente.");
      return;
    }

    const novoCliente: Cliente = {
      id: Date.now(),
      nome,
      tipo,
      documento,
      telefone,
      email,
      endereco
    };

    setClientes(lista => [...lista, novoCliente]);

    setNome("");
    setDocumento("");
    setTelefone("");
    setEmail("");
    setEndereco("");

    alert("Cliente cadastrado nesta sessão.");
  }

  return (
    <div className="module-page">
      <h2>Cadastro de clientes</h2>
      <p>Cadastre os clientes atendidos pela empresa.</p>

      <label>Nome do cliente</label>
      <input
        value={nome}
        onChange={e => setNome(e.target.value)}
        placeholder="Nome do condomínio ou empresa"
      />

      <label>Tipo de cliente</label>
      <select
        value={tipo}
        onChange={e => setTipo(e.target.value)}
      >
        <option>Condomínio</option>
        <option>Empresa</option>
        <option>Proprietário</option>
        <option>Outro</option>
      </select>

      <label>CPF ou CNPJ</label>
      <input
        value={documento}
        onChange={e => setDocumento(e.target.value)}
        placeholder="Documento"
      />

      <label>Telefone</label>
      <input
        value={telefone}
        onChange={e => setTelefone(e.target.value)}
        placeholder="Telefone"
      />

      <label>E-mail</label>
      <input
        value={email}
        onChange={e => setEmail(e.target.value)}
        placeholder="E-mail"
      />

      <label>Endereço</label>
      <input
        value={endereco}
        onChange={e => setEndereco(e.target.value)}
        placeholder="Endereço completo"
      />

      <button className="primary" onClick={cadastrarCliente}>
        Cadastrar cliente
      </button>

      <h3>Clientes cadastrados ({clientes.length})</h3>

      {clientes.map(cliente => (
        <div className="card" key={cliente.id}>
          <strong>{cliente.nome}</strong>
          <p>{cliente.tipo}</p>
          <p>{cliente.documento}</p>
          <p>{cliente.telefone}</p>
          <p>{cliente.email}</p>
          <p>{cliente.endereco}</p>
        </div>
      ))}
    </div>
  );
}
