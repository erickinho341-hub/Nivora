
import { useState } from "react";
import type {
  Technician,
  TechnicianPresence,
  MaintenanceOrder
} from "../lib/nivora";

import {
  addItem,
  getCollection,
  removeItem,
  getTechnicianPresence
} from "../lib/storage";

const EMPRESA_DEMO = "empresa-demo";
const COLECAO = "tecnicos";

const formularioInicial = {
  nome: "",
  codigo: "",
  telefone: "",
  email: "",
  registro: "",
  admissao: "",
  regiao: "",
  especialidades: "",
  certificacoes: "",
  disponivel: true,
  status: "active" as Technician["status"]
};

export default function Tecnicos() {
  const [tecnicos, setTecnicos] = useState<Technician[]>(
    () => getCollection<Technician>(COLECAO, EMPRESA_DEMO)
  );

  const [form, setForm] = useState(formularioInicial);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const [presencas] = useState<TechnicianPresence[]>(
    () => getTechnicianPresence(EMPRESA_DEMO)
  );

  const ordens = getCollection<MaintenanceOrder>(
    "ordens",
    EMPRESA_DEMO
  );

  function atualizarCampo(campo: string, valor: string | boolean) {
    setForm(atual => ({
      ...atual,
      [campo]: valor
    }));
  }

  function limparFormulario() {
    setForm(formularioInicial);
    setEditandoId(null);
  }

  function salvarTecnico() {
    if (!form.nome.trim()) {
      alert("Informe o nome do técnico.");
      return;
    }

    const dados: Technician = {
      id: editandoId || crypto.randomUUID(),
      companyId: EMPRESA_DEMO,
      name: form.nome.trim(),
      phone: form.telefone.trim(),
      qualifications: form.especialidades
        .split(",")
        .map(item => item.trim())
        .filter(Boolean),
      available: form.disponivel,
      code: form.codigo.trim(),
      email: form.email.trim(),
      professionalRegistration: form.registro.trim(),
      admissionDate: form.admissao,
      serviceRegion: form.regiao.trim(),
      certifications: form.certificacoes
        .split(",")
        .map(item => item.trim())
        .filter(Boolean),
      status: form.status
    };

    if (editandoId) {
      removeItem(COLECAO, EMPRESA_DEMO, editandoId);
    }

    const atualizados = addItem(
      COLECAO,
      EMPRESA_DEMO,
      dados
    );

    setTecnicos(atualizados);
    limparFormulario();

    alert(editandoId
      ? "Cadastro atualizado."
      : "Técnico cadastrado."
    );
  }

  function editarTecnico(tecnico: Technician) {
    setEditandoId(tecnico.id);

    setForm({
      nome: tecnico.name || "",
      codigo: tecnico.code || "",
      telefone: tecnico.phone || "",
      email: tecnico.email || "",
      registro: tecnico.professionalRegistration || "",
      admissao: tecnico.admissionDate || "",
      regiao: tecnico.serviceRegion || "",
      especialidades: tecnico.qualifications?.join(", ") || "",
      certificacoes: tecnico.certifications?.join(", ") || "",
      disponivel: tecnico.available,
      status: tecnico.status || "active"
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function excluirTecnico(id: string) {
    if (!confirm("Deseja excluir este cadastro?")) return;

    removeItem(COLECAO, EMPRESA_DEMO, id);

    setTecnicos(lista =>
      lista.filter(tecnico => tecnico.id !== id)
    );

    if (editandoId === id) {
      limparFormulario();
    }
  }

  function obterStatus(tecnico: Technician) {
    const presenca = presencas.find(
      item => item.technicianId === tecnico.id
    );

    if (!presenca?.isOnline) {
      return {
        texto: "Desconectado",
        cor: "#808080"
      };
    }

    if (presenca.availability === "busy") {
      return {
        texto: "Em atendimento",
        cor: "#e5a000"
      };
    }

    if (presenca.availability === "available") {
      return {
        texto: "Disponível",
        cor: "#16a34a"
      };
    }

    return {
      texto: "Indisponível",
      cor: "#dc2626"
    };
  }

  function contarAtendimentos(tecnicoId: string) {
    return ordens.filter(ordem =>
      ordem.technicianId === tecnicoId &&
      ["pending", "assigned", "in_progress"].includes(ordem.status)
    ).length;
  }

  function formatarData(data: string | null | undefined) {
    if (!data) return "Sem registro";

    const dataValida = new Date(data);

    if (Number.isNaN(dataValida.getTime())) {
      return "Sem registro";
    }

    return dataValida.toLocaleString("pt-BR");
  }

  const disponiveis = tecnicos.filter(
    tecnico => obterStatus(tecnico).texto === "Disponível"
  ).length;

  const conectados = tecnicos.filter(
    tecnico => obterStatus(tecnico).texto !== "Desconectado"
  ).length;

  return (
    <div className="module-page">
      <h2>NIVORA TECH</h2>

      <p>
        Gestão profissional, presença e acompanhamento da equipe.
      </p>

      <h3>Painel de equipe</h3>

      <div className="card">
        <strong>Total de técnicos: {tecnicos.length}</strong>
        <p>Conectados: {conectados}</p>
        <p>Disponíveis: {disponiveis}</p>
        <p>Desconectados: {tecnicos.length - conectados}</p>
      </div>

      <h3>Monitoramento da equipe</h3>

      {tecnicos.length === 0 && (
        <p>Cadastre técnicos para visualizar a equipe.</p>
      )}

      {tecnicos.map(tecnico => {
        const status = obterStatus(tecnico);
        const presenca = presencas.find(
          item => item.technicianId === tecnico.id
        );

        return (
          <div className="card" key={tecnico.id}>
            <strong>{tecnico.name}</strong>

            <p>
              <span
                style={{
                  display: "inline-block",
                  width: 11,
                  height: 11,
                  borderRadius: "50%",
                  backgroundColor: status.cor,
                  marginRight: 8
                }}
              />

              <strong style={{ color: status.cor }}>
                {status.texto}
              </strong>
            </p>

            <p>Código: {tecnico.code || "Não informado"}</p>

            <p>
              Última atividade:{" "}
              {formatarData(presenca?.lastSeenAt)}
            </p>

            <p>
              Atendimentos em andamento:{" "}
              {contarAtendimentos(tecnico.id)}
            </p>

            <p>
              Região: {tecnico.serviceRegion || "Não informada"}
            </p>

            <p>
              Especialidades:{" "}
              {tecnico.qualifications?.join(", ") || "Não informadas"}
            </p>
          </div>
        );
      })}

      <h3>
        {editandoId ? "Editar técnico" : "Cadastrar novo técnico"}
      </h3>

      <label>Nome completo</label>
      <input
        value={form.nome}
        onChange={e => atualizarCampo("nome", e.target.value)}
        placeholder="Nome completo"
      />

      <label>Código de identificação</label>
      <input
        value={form.codigo}
        onChange={e => atualizarCampo("codigo", e.target.value)}
        placeholder="Ex.: TEC-001"
      />

      <label>Telefone</label>
      <input
        value={form.telefone}
        onChange={e => atualizarCampo("telefone", e.target.value)}
        placeholder="Telefone de contato"
      />

      <label>E-mail</label>
      <input
        type="email"
        value={form.email}
        onChange={e => atualizarCampo("email", e.target.value)}
        placeholder="E-mail profissional"
      />

      <label>Registro profissional</label>
      <input
        value={form.registro}
        onChange={e => atualizarCampo("registro", e.target.value)}
        placeholder="Registro, se aplicável"
      />

      <label>Data de admissão</label>
      <input
        type="date"
        value={form.admissao}
        onChange={e => atualizarCampo("admissao", e.target.value)}
      />

      <label>Região de atendimento</label>
      <input
        value={form.regiao}
        onChange={e => atualizarCampo("regiao", e.target.value)}
        placeholder="Ex.: Montes Claros e região"
      />

      <label>Especialidades</label>
      <input
        value={form.especialidades}
        onChange={e => atualizarCampo("especialidades", e.target.value)}
        placeholder="Elétrica, mecânica, manutenção"
      />

      <label>Certificações e treinamentos</label>
      <input
        value={form.certificacoes}
        onChange={e => atualizarCampo("certificacoes", e.target.value)}
        placeholder="Separe os itens por vírgula"
      />

      <label>Situação profissional</label>
      <select
        value={form.status}
        onChange={e => atualizarCampo("status", e.target.value)}
      >
        <option value="active">Ativo</option>
        <option value="inactive">Inativo</option>
        <option value="on_leave">Afastado</option>
      </select>

      <label>Disponibilidade para atendimento</label>
      <select
        value={form.disponivel ? "sim" : "nao"}
        onChange={e =>
          atualizarCampo("disponivel", e.target.value === "sim")
        }
      >
        <option value="sim">Disponível</option>
        <option value="nao">Indisponível</option>
      </select>

      <button className="primary" onClick={salvarTecnico}>
        {editandoId ? "Salvar alterações" : "Cadastrar técnico"}
      </button>

      {editandoId && (
        <button onClick={limparFormulario}>
          Cancelar edição
        </button>
      )}

      <h3>Técnicos cadastrados ({tecnicos.length})</h3>

      {tecnicos.length === 0 && (
        <p>Nenhum técnico cadastrado ainda.</p>
      )}

      {tecnicos.map(tecnico => (
        <div className="card" key={tecnico.id}>
          <strong>{tecnico.name}</strong>

          <p>Código: {tecnico.code || "Não informado"}</p>
          <p>Telefone: {tecnico.phone || "Não informado"}</p>
          <p>E-mail: {tecnico.email || "Não informado"}</p>
          <p>
            Registro:{" "}
            {tecnico.professionalRegistration || "Não informado"}
          </p>
          <p>Admissão: {tecnico.admissionDate || "Não informada"}</p>
          <p>Região: {tecnico.serviceRegion || "Não informada"}</p>

          <p>
            Especialidades:{" "}
            {tecnico.qualifications?.join(", ") || "Não informadas"}
          </p>

          <p>
            Certificações:{" "}
            {tecnico.certifications?.join(", ") || "Não informadas"}
          </p>

          <p>
            Situação: {
              tecnico.status === "inactive"
                ? "Inativo"
                : tecnico.status === "on_leave"
                  ? "Afastado"
                  : "Ativo"
            }
          </p>

          <p>
            Disponibilidade cadastrada:{" "}
            {tecnico.available ? "Disponível" : "Indisponível"}
          </p>

          <button
            className="primary"
            onClick={() => editarTecnico(tecnico)}
          >
            Editar
          </button>

          <button onClick={() => excluirTecnico(tecnico.id)}>
            Excluir
          </button>
        </div>
      ))}
    </div>
  );
}
