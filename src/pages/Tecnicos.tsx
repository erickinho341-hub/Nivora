
import { useState } from "react";
import type { Technician } from "../lib/nivora";
import {
  addItem,
  getCollection,
  removeItem
} from "../lib/storage";

const EMPRESA_DEMO = "empresa-demo";
const COLECAO = "tecnicos";

export default function Tecnicos() {
  const [tecnicos, setTecnicos] = useState<Technician[]>(
    () => getCollection<Technician>(COLECAO, EMPRESA_DEMO)
  );

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [especialidades, setEspecialidades] = useState("");
  const [disponivel, setDisponivel] = useState(true);

  function cadastrarTecnico() {
    if (!nome.trim()) {
      alert("Informe o nome do técnico.");
      return;
    }

    const novoTecnico: Technician = {
      id: crypto.randomUUID(),
      companyId: EMPRESA_DEMO,
      name: nome.trim(),
      phone: telefone.trim(),
      qualifications: especialidades
        .split(",")
        .map(item => item.trim())
        .filter(Boolean),
      available: disponivel
    };

    const atualizados = addItem(
      COLECAO,
      EMPRESA_DEMO,
      novoTecnico
    );

    setTecnicos(atualizados);
    setNome("");
    setTelefone("");
    setEspecialidades("");
    setDisponivel(true);

    alert("Técnico cadastrado.");
  }

  function excluirTecnico(id: string) {
    if (!confirm("Deseja excluir este cadastro?")) return;

    removeItem(COLECAO, EMPRESA_DEMO, id);

    setTecnicos(lista =>
      lista.filter(tecnico => tecnico.id !== id)
    );
  }

  return (
    <div className="module-page">
      <h2>Gestão de técnicos</h2>

      <p>
        Cadastre e acompanhe os profissionais da empresa.
      </p>

      <label>Nome do técnico</label>
      <input
        value={nome}
        onChange={e => setNome(e.target.value)}
        placeholder="Nome completo"
      />

      <label>Telefone</label>
      <input
        value={telefone}
        onChange={e => setTelefone(e.target.value)}
        placeholder="Telefone de contato"
      />

      <label>Especialidades</label>
      <input
        value={especialidades}
        onChange={e => setEspecialidades(e.target.value)}
        placeholder="Ex.: elétrica, mecânica, manutenção"
      />

      <label>Disponibilidade</label>
      <select
        value={disponivel ? "sim" : "nao"}
        onChange={e => setDisponivel(e.target.value === "sim")}
      >
        <option value="sim">Disponível</option>
        <option value="nao">Indisponível</option>
      </select>

      <button className="primary" onClick={cadastrarTecnico}>
        Cadastrar técnico
      </button>

      <h3>Técnicos cadastrados ({tecnicos.length})</h3>

      {tecnicos.length === 0 && (
        <p>Nenhum técnico cadastrado ainda.</p>
      )}

      {tecnicos.map(tecnico => (
        <div className="card" key={tecnico.id}>
          <strong>{tecnico.name}</strong>
          <p>Telefone: {tecnico.phone || "Não informado"}</p>
          <p>
            Especialidades:{" "}
            {tecnico.qualifications.join(", ") || "Não informadas"}
          </p>
          <p>
            Situação: {tecnico.available ? "Disponível" : "Indisponível"}
          </p>

          <button
            className="primary"
            onClick={() => excluirTecnico(tecnico.id)}
          >
            Excluir cadastro
          </button>
        </div>
      ))}
    </div>
  );
}
