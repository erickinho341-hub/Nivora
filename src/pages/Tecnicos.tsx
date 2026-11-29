
import { useEffect, useState } from "react";
import type {
  Technician,
  TechnicianPresence,
  MaintenanceOrder,
  TechnicianAvailability
} from "../lib/nivora";

import {
  getCollection,
  saveCollection
} from "../lib/storage";

import { database } from "../lib/database";

import {
  Camera,
  UserRound,
  Pencil,
  Trash2,
  RefreshCw
} from "lucide-react";

const COLECAO = "tecnicos";
const EMPRESA_ANTIGA = "empresa-demo";
const BUCKET = "nivora-tecnicos";
const MAX_FOTO_MB = 3;

const FORMATOS_FOTO = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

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

type TechnicianRow = {
  id: string;
  company_id: string;
  name: string;
  phone: string | null;
  qualifications: string[] | null;
  available: boolean;
  code: string | null;
  email: string | null;
  professional_registration: string | null;
  admission_date: string | null;
  service_region: string | null;
  certifications: string[] | null;
  status: "active" | "inactive" | "on_leave";
  photo_path: string | null;
};

type PresenceRow = {
  id: string;
  company_id: string;
  technician_id: string;
  is_online: boolean;
  availability: TechnicianAvailability;
  last_seen_at: string | null;
  availability_updated_at: string | null;
  active_order_id: string | null;
  location_permission: boolean;
};

function converterTecnico(row: TechnicianRow): Technician {
  return {
    id: row.id,
    companyId: row.company_id,
    name: row.name,
    phone: row.phone || "",
    qualifications: row.qualifications || [],
    available: row.available,
    code: row.code || "",
    email: row.email || "",
    professionalRegistration: row.professional_registration || "",
    admissionDate: row.admission_date || "",
    serviceRegion: row.service_region || "",
    certifications: row.certifications || [],
    status: row.status || "active",
    photoPath: row.photo_path
  };
}

function converterPresenca(row: PresenceRow): TechnicianPresence {
  return {
    id: row.id,
    companyId: row.company_id,
    technicianId: row.technician_id,
    isOnline: row.is_online,
    availability: row.availability,
    lastSeenAt: row.last_seen_at,
    availabilityUpdatedAt: row.availability_updated_at,
    activeOrderId: row.active_order_id,
    locationPermission: row.location_permission
  };
}

function uuidValido(valor: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(valor);
}

function formatarData(data: string | null | undefined) {
  if (!data) return "Sem registro";

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) {
    return "Sem registro";
  }

  return valor.toLocaleString("pt-BR");
}

export default function Tecnicos() {
  const [empresaId, setEmpresaId] = useState("");
  const [tecnicos, setTecnicos] = useState<Technician[]>([]);
  const [presencas, setPresencas] = useState<TechnicianPresence[]>([]);
  const [ordens, setOrdens] = useState<MaintenanceOrder[]>([]);

  const [form, setForm] = useState(formularioInicial);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const [fotoArquivo, setFotoArquivo] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState("");
  const [fotosSalvas, setFotosSalvas] = useState<Record<string, string>>({});

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    void carregarDados();
  }, []);

  useEffect(() => {
    return () => {
      if (fotoPreview) {
        URL.revokeObjectURL(fotoPreview);
      }
    };
  }, [fotoPreview]);

  function atualizarCampo(campo: string, valor: string | boolean) {
    setForm(atual => ({
      ...atual,
      [campo]: valor
    }));
  }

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

      if (erroUsuario || !user) {
        throw new Error("Usuário não autenticado.");
      }

      const { data: membro, error: erroMembro } = await db
        .from("company_members")
        .select("company_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (erroMembro) throw erroMembro;

      if (!membro?.company_id) {
        throw new Error("Nenhuma empresa está vinculada a este usuário.");
      }

      const idEmpresa = membro.company_id;
      setEmpresaId(idEmpresa);

      await migrarTecnicosAntigos(idEmpresa);

      const [
        resultadoTecnicos,
        resultadoPresencas
      ] = await Promise.all([
        db
          .from("technicians")
          .select("*")
          .eq("company_id", idEmpresa)
          .order("name", { ascending: true }),

        db
          .from("technician_presence")
          .select("*")
          .eq("company_id", idEmpresa)
      ]);

      if (resultadoTecnicos.error) {
        throw resultadoTecnicos.error;
      }

      if (resultadoPresencas.error) {
        throw resultadoPresencas.error;
      }

      const lista = (
        (resultadoTecnicos.data || []) as TechnicianRow[]
      ).map(converterTecnico);

      const listaPresencas = (
        (resultadoPresencas.data || []) as PresenceRow[]
      ).map(converterPresenca);

      setTecnicos(lista);
      setPresencas(listaPresencas);

      setOrdens(
        getCollection<MaintenanceOrder>("ordens", idEmpresa)
      );

      await carregarFotos(lista);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os técnicos."
      );
    } finally {
      setCarregando(false);
    }
  }

  async function migrarTecnicosAntigos(idEmpresa: string) {
    const db = database;
    if (!db) return;

    const antigos = getCollection<Technician>(
      COLECAO,
      EMPRESA_ANTIGA
    );

    if (antigos.length === 0) return;

    const atualizados: Technician[] = [];

    for (const antigo of antigos) {
      const id = uuidValido(antigo.id)
        ? antigo.id
        : crypto.randomUUID();

      const dados = {
        id,
        company_id: idEmpresa,
        name: antigo.name,
        phone: antigo.phone || "",
        qualifications: antigo.qualifications || [],
        available: antigo.available ?? true,
        code: antigo.code || null,
        email: antigo.email || null,
        professional_registration:
          antigo.professionalRegistration || null,
        admission_date: antigo.admissionDate || null,
        service_region: antigo.serviceRegion || null,
        certifications: antigo.certifications || [],
        status: antigo.status || "active",
        photo_path: antigo.photoPath || null
      };

      const { error } = await db
        .from("technicians")
        .insert(dados);

      if (error && error.code !== "23505") {
        throw error;
      }

      atualizados.push({
        ...antigo,
        id
      });
    }

    saveCollection(
      COLECAO,
      EMPRESA_ANTIGA,
      atualizados
    );
  }

  async function carregarFotos(lista: Technician[]) {
    const db = database;
    if (!db) return;

    const resultados: Record<string, string> = {};

    await Promise.all(
      lista.map(async tecnico => {
        if (!tecnico.photoPath) return;

        const { data, error } = await db.storage
          .from(BUCKET)
          .createSignedUrl(tecnico.photoPath, 3600);

        if (!error && data?.signedUrl) {
          resultados[tecnico.id] = data.signedUrl;
        }
      })
    );

    setFotosSalvas(resultados);
  }

  function selecionarFoto(arquivo?: File) {
    if (!arquivo) return;

    if (!FORMATOS_FOTO.includes(arquivo.type)) {
      setErro("Formato inválido. Utilize JPG, PNG ou WEBP.");
      return;
    }

    if (arquivo.size === 0) {
      setErro("O arquivo selecionado está vazio.");
      return;
    }

    if (arquivo.size > MAX_FOTO_MB * 1024 * 1024) {
      setErro("A foto deve ter no máximo 3 MB.");
      return;
    }

    setFotoArquivo(arquivo);
    setFotoPreview(URL.createObjectURL(arquivo));
    setErro("");
  }

  function limparFormulario() {
    setForm(formularioInicial);
    setEditandoId(null);
    setFotoArquivo(null);
    setFotoPreview("");
  }

  async function enviarFoto(
    tecnicoId: string,
    arquivo: File
  ): Promise<string> {
    const db = database;

    if (!db || !empresaId) {
      throw new Error("Banco de dados indisponível.");
    }

    const extensao =
      arquivo.name.split(".").pop()?.toLowerCase() || "jpg";

    const caminho =
      `${empresaId}/${tecnicoId}/${crypto.randomUUID()}.${extensao}`;

    const { error } = await db.storage
      .from(BUCKET)
      .upload(caminho, arquivo, {
        contentType: arquivo.type,
        upsert: false
      });

    if (error) throw error;

    return caminho;
  }

  async function salvarTecnico() {
    const db = database;

    if (!db || !empresaId) return;

    if (!form.nome.trim()) {
      setErro("Informe o nome do técnico.");
      return;
    }

    setSalvando(true);
    setErro("");
    setMensagem("");

    let caminhoFoto: string | null = null;

    try {
      const id = editandoId || crypto.randomUUID();

      const dados = {
        id,
        company_id: empresaId,
        name: form.nome.trim(),
        phone: form.telefone.trim(),
        email: form.email.trim() || null,
        code: form.codigo.trim() || null,
        professional_registration: form.registro.trim() || null,
        admission_date: form.admissao || null,
        service_region: form.regiao.trim() || null,
        qualifications: form.especialidades
          .split(",")
          .map(item => item.trim())
          .filter(Boolean),
        certifications: form.certificacoes
          .split(",")
          .map(item => item.trim())
          .filter(Boolean),
        available: form.disponivel,
        status: form.status || "active"
      };

      if (fotoArquivo) {
        caminhoFoto = await enviarFoto(id, fotoArquivo);
      }

      const dadosComFoto = {
        ...dados,
        ...(caminhoFoto ? { photo_path: caminhoFoto } : {})
      };

      const { error } = await db
        .from("technicians")
        .upsert(dadosComFoto, { onConflict: "id" });

      if (error) {
        if (caminhoFoto) {
          await db.storage.from(BUCKET).remove([caminhoFoto]);
        }

        throw error;
      }

      if (caminhoFoto && editandoId) {
        const antigo = tecnicos.find(
          item => item.id === editandoId
        );

        if (antigo?.photoPath) {
          await db.storage
            .from(BUCKET)
            .remove([antigo.photoPath]);
        }
      }

      limparFormulario();

      setMensagem(
        editandoId
          ? "Cadastro atualizado com sucesso."
          : "Técnico cadastrado com sucesso."
      );

      await carregarDados();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o técnico."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function removerFoto(tecnico: Technician) {
    const db = database;

    if (!db || !tecnico.photoPath) return;

    if (!confirm("Deseja remover a foto deste técnico?")) return;

    try {
      const { error } = await db
        .from("technicians")
        .update({ photo_path: null })
        .eq("id", tecnico.id)
        .eq("company_id", empresaId);

      if (error) throw error;

      await db.storage
        .from(BUCKET)
        .remove([tecnico.photoPath]);

      setMensagem("Foto removida.");
      await carregarDados();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível remover a foto."
      );
    }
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

    setFotoArquivo(null);
    setFotoPreview("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  async function excluirTecnico(tecnico: Technician) {
    const db = database;
    if (!db) return;

    if (!confirm(`Deseja excluir o cadastro de ${tecnico.name}?`)) {
      return;
    }

    try {
      const { error } = await db
        .from("technicians")
        .delete()
        .eq("id", tecnico.id)
        .eq("company_id", empresaId);

      if (error) throw error;

      if (tecnico.photoPath) {
        await db.storage
          .from(BUCKET)
          .remove([tecnico.photoPath]);
      }

      if (editandoId === tecnico.id) {
        limparFormulario();
      }

      setMensagem("Técnico excluído.");
      await carregarDados();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o técnico."
      );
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
    return ordens.filter((ordem: MaintenanceOrder) =>
      ordem.technicianId === tecnicoId &&
      ["pending", "assigned", "in_progress"].includes(ordem.status)
    ).length;
  }

  const disponiveis = tecnicos.filter(
    tecnico => obterStatus(tecnico).texto === "Disponível"
  ).length;

  const conectados = tecnicos.filter(
    tecnico => obterStatus(tecnico).texto !== "Desconectado"
  ).length;

  if (carregando) {
    return (
      <div className="module-page">
        <RefreshCw size={24} />
        <p>Carregando equipe...</p>
      </div>
    );
  }

  return (
    <div className="module-page">
      <h2>NIVORA TECH</h2>

      <p>
        Gestão profissional, presença e acompanhamento da equipe.
      </p>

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

      <h3>Painel de equipe</h3>

      <div className="card">
        <strong>Total de técnicos: {tecnicos.length}</strong>
        <p>Conectados: {conectados}</p>
        <p>Disponíveis: {disponiveis}</p>
        <p>Desconectados: {tecnicos.length - conectados}</p>
      </div>

      <h3>Monitoramento da equipe</h3>

      {tecnicos.length === 0 && (
        <p>Nenhum técnico cadastrado ainda.</p>
      )}

      {tecnicos.map(tecnico => {
        const status = obterStatus(tecnico);
        const presenca = presencas.find(
          item => item.technicianId === tecnico.id
        );

        return (
          <div className="card" key={tecnico.id}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 14
            }}>
              {fotosSalvas[tecnico.id] ? (
                <img
                  src={fotosSalvas[tecnico.id]}
                  alt={`Foto de ${tecnico.name}`}
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: "50%",
                    objectFit: "cover"
                  }}
                />
              ) : (
                <UserRound size={42} />
              )}

              <strong>{tecnico.name}</strong>
            </div>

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
              Disponibilidade:{" "}
              {presenca?.availability === "available"
                ? "Disponível"
                : presenca?.availability === "busy"
                  ? "Em atendimento"
                  : presenca?.availability === "unavailable"
                    ? "Indisponível"
                    : "Sem registro"}
            </p>
            <p>
              Atendimentos em andamento:{" "}
              {contarAtendimentos(tecnico.id)}
            </p>
            <p>Região: {tecnico.serviceRegion || "Não informada"}</p>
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

      <div className="card">
        <label>Foto do técnico</label>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          margin: "12px 0"
        }}>
          {fotoPreview ? (
            <img
              src={fotoPreview}
              alt="Prévia da foto"
              style={{
                width: 90,
                height: 90,
                borderRadius: "50%",
                objectFit: "cover"
              }}
            />
          ) : editandoId && fotosSalvas[editandoId] ? (
            <img
              src={fotosSalvas[editandoId]}
              alt="Foto atual"
              style={{
                width: 90,
                height: 90,
                borderRadius: "50%",
                objectFit: "cover"
              }}
            />
          ) : (
            <UserRound size={55} />
          )}

          <label className="nav-button" style={{ cursor: "pointer" }}>
            <Camera size={18} />
            Escolher foto
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={event =>
                selecionarFoto(event.target.files?.[0])
              }
            />
          </label>
        </div>

        <small>JPG, PNG ou WEBP. Máximo de 3 MB.</small>

        {editandoId &&
          tecnicos.find(item => item.id === editandoId)?.photoPath && (
            <button
              type="button"
              onClick={() => {
                const tecnico = tecnicos.find(
                  item => item.id === editandoId
                );

                if (tecnico) void removerFoto(tecnico);
              }}
            >
              Remover foto atual
            </button>
          )}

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
          onChange={e =>
            atualizarCampo("especialidades", e.target.value)
          }
          placeholder="Elétrica, mecânica, manutenção"
        />

        <label>Certificações e treinamentos</label>
        <input
          value={form.certificacoes}
          onChange={e =>
            atualizarCampo("certificacoes", e.target.value)
          }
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

        <button
          className="primary"
          onClick={salvarTecnico}
          disabled={salvando}
        >
          {salvando
            ? "Salvando..."
            : editandoId
              ? "Salvar alterações"
              : "Cadastrar técnico"}
        </button>

        {editandoId && (
          <button onClick={limparFormulario}>
            Cancelar edição
          </button>
        )}
      </div>

      <h3>Técnicos cadastrados ({tecnicos.length})</h3>

      {tecnicos.map(tecnico => (
        <div className="card" key={tecnico.id}>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 12
          }}>
            {fotosSalvas[tecnico.id] ? (
              <img
                src={fotosSalvas[tecnico.id]}
                alt={`Foto de ${tecnico.name}`}
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: "50%",
                  objectFit: "cover"
                }}
              />
            ) : (
              <UserRound size={38} />
            )}

            <strong>{tecnico.name}</strong>
          </div>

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
            <Pencil size={16} />
            Editar
          </button>

          <button onClick={() => excluirTecnico(tecnico)}>
            <Trash2 size={16} />
            Excluir
          </button>
        </div>
      ))}

      <button onClick={() => void carregarDados()}>
        <RefreshCw size={16} />
        Atualizar equipe
      </button>
    </div>
  );
}
