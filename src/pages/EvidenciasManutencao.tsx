
import { useEffect, useState, type ChangeEvent } from "react";
import {
  ImagePlus,
  Video,
  Trash2,
  RefreshCw,
  Upload
} from "lucide-react";
import { database } from "../lib/database";

type Evidencia = {
  id: string;
  company_id: string;
  plan_item_id: string;
  media_type: "photo" | "video";
  storage_path: string;
  original_file_name: string;
  mime_type: string;
  size_bytes: number;
  uploaded_by: string;
  created_at: string;
  url?: string;
};

type Props = {
  companyId: string;
  visitaId: string;
};

const BUCKET = "nivora-manutencoes";

const LIMITE_FOTO = 5 * 1024 * 1024;
const LIMITE_VIDEO = 25 * 1024 * 1024;
const DURACAO_MAXIMA = 30;

function formatarTamanho(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function mensagemErro(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    return String(error.message);
  }

  return String(error);
}

function verificarDuracaoVideo(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");

    video.preload = "metadata";

    video.onloadedmetadata = () => {
      const duracao = video.duration;
      URL.revokeObjectURL(url);
      resolve(duracao);
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(`Não foi possível ler o vídeo ${file.name}.`)
      );
    };

    video.src = url;
  });
}

export default function EvidenciasManutencao({
  companyId,
  visitaId
}: Props) {
  const [evidencias, setEvidencias] = useState<Evidencia[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);

  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function carregarEvidencias() {
    const client = database;

    if (!client || !companyId || !visitaId) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const { data, error } = await client
        .from("maintenance_media")
        .select("*")
        .eq("company_id", companyId)
        .eq("plan_item_id", visitaId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const registros = (data || []) as Evidencia[];

      const comUrls = await Promise.all(
        registros.map(async item => {
          const { data: arquivo, error: erroUrl } =
            await client.storage
              .from(BUCKET)
              .createSignedUrl(item.storage_path, 3600);

          if (erroUrl) {
            return {
              ...item,
              url: undefined
            };
          }

          return {
            ...item,
            url: arquivo.signedUrl
          };
        })
      );

      setEvidencias(comUrls);
    } catch (error) {
      setErro(
        `Erro ao carregar evidências: ${mensagemErro(error)}`
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarEvidencias();
  }, [companyId, visitaId]);

  async function validarArquivo(
    file: File
  ): Promise<"photo" | "video"> {
    const tiposFoto = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    const tiposVideo = [
      "video/mp4",
      "video/webm",
      "video/quicktime"
    ];

    if (tiposFoto.includes(file.type)) {
      if (file.size > LIMITE_FOTO) {
        throw new Error(
          `${file.name}: a foto ultrapassa o limite de 5 MB.`
        );
      }

      return "photo";
    }

    if (tiposVideo.includes(file.type)) {
      if (file.size > LIMITE_VIDEO) {
        throw new Error(
          `${file.name}: o vídeo ultrapassa o limite de 25 MB.`
        );
      }

      const duracao = await verificarDuracaoVideo(file);

      if (!Number.isFinite(duracao) || duracao <= 0) {
        throw new Error(
          `${file.name}: duração do vídeo inválida.`
        );
      }

      if (duracao > DURACAO_MAXIMA) {
        throw new Error(
          `${file.name}: o vídeo ultrapassa 30 segundos.`
        );
      }

      return "video";
    }

    throw new Error(
      `${file.name}: formato não permitido. Use JPG, PNG, WEBP, MP4, WEBM ou MOV.`
    );
  }

  async function enviarArquivos(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const client = database;
    const arquivos = Array.from(event.target.files || []);

    event.target.value = "";

    if (!client || !companyId || !visitaId || !arquivos.length) {
      return;
    }

    setErro("");
    setMensagem("");
    setEnviando(true);

    try {
      const {
        data: { user },
        error: erroUsuario
      } = await client.auth.getUser();

      if (erroUsuario) throw erroUsuario;

      if (!user) {
        throw new Error("Usuário não autenticado.");
      }

      let enviados = 0;

      for (const file of arquivos) {
        const tipo = await validarArquivo(file);

        const nomeSeguro = file.name
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-zA-Z0-9._-]/g, "_")
          .slice(-100);

        const caminho =
          `${companyId}/${visitaId}/${crypto.randomUUID()}-${nomeSeguro}`;

        const { error: erroUpload } = await client.storage
          .from(BUCKET)
          .upload(caminho, file, {
            contentType: file.type,
            upsert: false
          });

        if (erroUpload) throw erroUpload;

        const { error: erroRegistro } = await client
          .from("maintenance_media")
          .insert({
            company_id: companyId,
            plan_item_id: visitaId,
            media_type: tipo,
            storage_path: caminho,
            original_file_name: file.name,
            mime_type: file.type,
            size_bytes: file.size,
            uploaded_by: user.id
          });

        if (erroRegistro) {
          const { error: erroRemocao } = await client.storage
            .from(BUCKET)
            .remove([caminho]);

          if (erroRemocao) {
            throw new Error(
              `O registro falhou e o arquivo temporário não pôde ser removido: ${mensagemErro(erroRegistro)}`
            );
          }

          throw erroRegistro;
        }

        enviados++;
      }

      setMensagem(
        enviados === 1
          ? "Evidência enviada com sucesso."
          : `${enviados} evidências enviadas com sucesso.`
      );

      await carregarEvidencias();
    } catch (error) {
      setErro(`Erro no envio: ${mensagemErro(error)}`);
      await carregarEvidencias();
    } finally {
      setEnviando(false);
    }
  }

  async function excluirEvidencia(item: Evidencia) {
    const client = database;

    if (!client) {
      setErro("Banco de dados não configurado.");
      return;
    }

    const confirmar = window.confirm(
      `Deseja excluir o arquivo "${item.original_file_name}"?`
    );

    if (!confirmar) return;

    setErro("");
    setMensagem("");
    setExcluindoId(item.id);

    try {
      const { error: erroArquivo } = await client.storage
        .from(BUCKET)
        .remove([item.storage_path]);

      if (erroArquivo) throw erroArquivo;

      const { error: erroRegistro } = await client
        .from("maintenance_media")
        .delete()
        .eq("id", item.id)
        .eq("company_id", companyId)
        .eq("plan_item_id", visitaId);

      if (erroRegistro) throw erroRegistro;

      setMensagem("Evidência excluída.");

      await carregarEvidencias();
    } catch (error) {
      setErro(
        `Não foi possível excluir: ${mensagemErro(error)}`
      );
    } finally {
      setExcluindoId(null);
    }
  }

  return (
    <section className="nv-evidence-section" style={{ marginTop: 20 }}>
      <h4 style={{
        display: "flex",
        alignItems: "center",
        gap: 8
      }}>
        <ImagePlus size={18} />
        Fotos e vídeos ({evidencias.length})
      </h4>

      <p style={{
        color: "#64748b",
        fontSize: 12
      }}>
        Fotos até 5 MB. Vídeos até 25 MB e 30 segundos.
      </p>

      {erro && (
        <p style={{
          color: "#b91c1c",
          overflowWrap: "anywhere",
          fontSize: 13
        }}>
          {erro}
        </p>
      )}

      {mensagem && (
        <p style={{
          color: "#15803d",
          fontSize: 13
        }}>
          {mensagem}
        </p>
      )}

      <label style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 9,
        width: "100%",
        boxSizing: "border-box",
        padding: 13,
        marginTop: 12,
        borderRadius: 9,
        background: "#1d4ed8",
        color: "#ffffff",
        fontWeight: 600,
        cursor: enviando ? "wait" : "pointer",
        opacity: enviando ? 0.65 : 1
      }}>
        <Upload size={18} />

        {enviando
          ? "Enviando arquivos..."
          : "Adicionar fotos ou vídeos"}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
          multiple
          disabled={enviando}
          onChange={event => void enviarArquivos(event)}
          style={{ display: "none" }}
        />
      </label>

      <button
        type="button"
        onClick={() => void carregarEvidencias()}
        disabled={carregando || enviando}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          marginTop: 10,
          padding: "8px 10px",
          border: "1px solid #cbd5e1",
          borderRadius: 8,
          background: "#ffffff",
          color: "#334155",
          cursor: "pointer"
        }}
      >
        <RefreshCw size={15} />
        Atualizar evidências
      </button>

      {carregando ? (
        <p>Carregando evidências...</p>
      ) : evidencias.length === 0 ? (
        <p style={{
          color: "#64748b",
          fontSize: 13
        }}>
          Nenhuma foto ou vídeo registrado nesta manutenção.
        </p>
      ) : (
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
          gap: 10,
          marginTop: 14
        }}>
          {evidencias.map(item => (
            <div
              key={item.id}
              style={{
                minWidth: 0,
                border: "1px solid #e2e8f0",
                borderRadius: 9,
                padding: 8,
                background: "#ffffff"
              }}
            >
              {item.url ? (
                item.media_type === "photo" ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Abrir ${item.original_file_name}`}
                  >
                    <img
                      src={item.url}
                      alt={item.original_file_name}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: 115,
                        objectFit: "cover",
                        borderRadius: 6
                      }}
                    />
                  </a>
                ) : (
                  <video
                    src={item.url}
                    controls
                    playsInline
                    preload="metadata"
                    style={{
                      width: "100%",
                      height: 115,
                      objectFit: "contain",
                      background: "#0f172a",
                      borderRadius: 6
                    }}
                  />
                )
              ) : (
                <div style={{
                  height: 115,
                  display: "grid",
                  placeItems: "center",
                  color: "#64748b",
                  fontSize: 12
                }}>
                  Arquivo indisponível
                </div>
              )}

              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                marginTop: 7,
                color: "#475569",
                fontSize: 11
              }}>
                {item.media_type === "photo"
                  ? <ImagePlus size={13} />
                  : <Video size={13} />}

                {item.media_type === "photo" ? "Foto" : "Vídeo"}
                {" · "}
                {formatarTamanho(item.size_bytes)}
              </div>

              <p style={{
                fontSize: 11,
                overflowWrap: "anywhere",
                margin: "5px 0"
              }}>
                {item.original_file_name}
              </p>

              <small style={{
                color: "#64748b",
                fontSize: 10
              }}>
                {new Date(item.created_at).toLocaleString("pt-BR")}
              </small>

              <button
                type="button"
                onClick={() => void excluirEvidencia(item)}
                disabled={excluindoId === item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 5,
                  width: "100%",
                  marginTop: 8,
                  padding: 7,
                  border: "1px solid #fecaca",
                  borderRadius: 7,
                  background: "#fff1f2",
                  color: "#b91c1c",
                  fontSize: 11,
                  cursor: "pointer"
                }}
              >
                <Trash2 size={13} />

                {excluindoId === item.id
                  ? "Excluindo..."
                  : "Excluir"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
