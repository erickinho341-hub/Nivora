
import { useCallback, useEffect, useState } from "react";
import { database } from "../lib/database";

type Alerta = {
  id: string;
  company_id: string;
  notification_id: string;
  technician_id: string;
  recipient_user_id: string;
  title: string;
  message: string;
  viewed_at: string | null;
  read_at: string | null;
  created_at: string;
  technicianName?: string;
  maintenanceTitle?: string;
};

export default function AlertasGestao() {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [usuarioId, setUsuarioId] = useState("");

  const carregarAlertas = useCallback(async () => {
    if (!database) {
      setErro("Conexão com o banco de dados indisponível.");
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const {
        data: { user },
        error: erroUsuario,
      } = await database.auth.getUser();

      if (erroUsuario || !user) {
        throw new Error("Não foi possível identificar o usuário conectado.");
      }

      setUsuarioId(user.id);

      const { data: vinculos, error: erroVinculos } = await database
        .from("company_members")
        .select("company_id, role")
        .eq("user_id", user.id)
        .in("role", ["administrator", "supervisor"]);

      if (erroVinculos) throw erroVinculos;

      const empresas = [...new Set((vinculos || []).map((v: any) => v.company_id))];

      if (empresas.length === 0) {
        setAlertas([]);
        setCarregando(false);
        return;
      }

      const { data: registros, error: erroAlertas } = await database
        .from("maintenance_manager_alerts")
        .select("*")
        .eq("recipient_user_id", user.id)
        .in("company_id", empresas)
        .order("created_at", { ascending: false });

      if (erroAlertas) throw erroAlertas;

      const lista = (registros || []) as Alerta[];

      const tecnicoIds = [...new Set(lista.map((a) => a.technician_id))];
      const notificacaoIds = [...new Set(lista.map((a) => a.notification_id))];

      let tecnicos: any[] = [];
      let notificacoes: any[] = [];

      if (tecnicoIds.length > 0) {
        const { data, error } = await database
          .from("technicians")
          .select("*")
          .in("id", tecnicoIds);

        if (error) throw error;
        tecnicos = data || [];
      }

      if (notificacaoIds.length > 0) {
        const { data, error } = await database
          .from("maintenance_notifications")
          .select("*")
          .in("id", notificacaoIds);

        if (error) throw error;
        notificacoes = data || [];
      }

      const resultado = lista.map((alerta) => {
        const tecnico = tecnicos.find((t) => t.id === alerta.technician_id);
        const notificacao = notificacoes.find(
          (n) => n.id === alerta.notification_id
        );

        return {
          ...alerta,
          technicianName:
            tecnico?.name ||
            tecnico?.full_name ||
            tecnico?.nome ||
            "Técnico",
          maintenanceTitle:
            notificacao?.title ||
            alerta.title ||
            "Manutenção corretiva",
        };
      });

      setAlertas(resultado);
    } catch (error: any) {
      console.error("Erro ao carregar alertas:", error);
      setErro(error.message || "Não foi possível carregar os alertas.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarAlertas();
  }, [carregarAlertas]);

  async function marcarComoLido(id: string) {
    if (!database || !usuarioId) return;

    const { error } = await database
      .from("maintenance_manager_alerts")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .eq("recipient_user_id", usuarioId);

    if (error) {
      setErro("Não foi possível marcar o alerta como lido.");
      return;
    }

    setAlertas((atuais) =>
      atuais.map((alerta) =>
        alerta.id === id
          ? { ...alerta, read_at: new Date().toISOString() }
          : alerta
      )
    );
  }

  const pendentes = alertas.filter((a) => !a.read_at).length;

  function formatarData(data: string) {
    return new Date(data).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <div style={styles.container}>
      <div style={styles.cabecalho}>
        <div>
          <h2 style={styles.titulo}>Alertas da equipe</h2>
          <p style={styles.subtitulo}>
            Acompanhe quando os técnicos visualizam as notificações de serviço.
          </p>
        </div>

        <button style={styles.botaoAtualizar} onClick={carregarAlertas}>
          Atualizar
        </button>
      </div>

      <div style={styles.resumo}>
        <div style={styles.resumoItem}>
          <span style={styles.numero}>{alertas.length}</span>
          <span style={styles.resumoTexto}>Total de alertas</span>
        </div>

        <div style={styles.resumoItem}>
          <span style={styles.numeroPendente}>{pendentes}</span>
          <span style={styles.resumoTexto}>Não lidos</span>
        </div>
      </div>

      {erro && <div style={styles.erro}>{erro}</div>}

      {carregando ? (
        <div style={styles.estado}>Carregando alertas...</div>
      ) : alertas.length === 0 ? (
        <div style={styles.vazio}>
          <div style={styles.iconeVazio}>🔔</div>
          <strong>Nenhum alerta registrado</strong>
          <p>
            Quando um técnico visualizar uma notificação de manutenção, o
            registro aparecerá aqui.
          </p>
        </div>
      ) : (
        <div style={styles.lista}>
          {alertas.map((alerta) => (
            <article
              key={alerta.id}
              style={{
                ...styles.card,
                borderLeft: alerta.read_at
                  ? "4px solid #64748b"
                  : "4px solid #2563eb",
              }}
            >
              <div style={styles.cardTopo}>
                <div style={styles.cardTituloArea}>
                  <strong style={styles.cardTitulo}>
                    {alerta.maintenanceTitle}
                  </strong>

                  {!alerta.read_at && (
                    <span style={styles.seloNovo}>Novo</span>
                  )}
                </div>

                <span style={styles.data}>
                  {formatarData(alerta.viewed_at || alerta.created_at)}
                </span>
              </div>

              <p style={styles.mensagem}>
                {alerta.technicianName} visualizou uma notificação de
                manutenção.
              </p>

              {alerta.message && (
                <p style={styles.detalhe}>{alerta.message}</p>
              )}

              <div style={styles.cardRodape}>
                <span style={styles.tecnico}>
                  Técnico: {alerta.technicianName}
                </span>

                {alerta.read_at ? (
                  <span style={styles.lido}>Alerta lido</span>
                ) : (
                  <button
                    style={styles.botaoLido}
                    onClick={() => marcarComoLido(alerta.id)}
                  >
                    Marcar como lido
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: "100%",
    maxWidth: "1100px",
    margin: "0 auto",
    padding: "20px",
    boxSizing: "border-box",
  },
  cabecalho: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    marginBottom: "22px",
  },
  titulo: {
    margin: 0,
    fontSize: "24px",
    color: "var(--text, #e2e8f0)",
  },
  subtitulo: {
    margin: "7px 0 0",
    color: "var(--muted, #94a3b8)",
    fontSize: "14px",
  },
  botaoAtualizar: {
    padding: "10px 16px",
    borderRadius: "9px",
    border: "1px solid var(--border, #334155)",
    background: "var(--card, #1e293b)",
    color: "var(--text, #e2e8f0)",
    cursor: "pointer",
    fontWeight: 600,
  },
  resumo: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
    gap: "12px",
    marginBottom: "22px",
  },
  resumoItem: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    padding: "17px",
    borderRadius: "12px",
    background: "var(--card, #1e293b)",
    border: "1px solid var(--border, #334155)",
  },
  numero: {
    fontSize: "27px",
    fontWeight: 800,
    color: "var(--text, #e2e8f0)",
  },
  numeroPendente: {
    fontSize: "27px",
    fontWeight: 800,
    color: "#f59e0b",
  },
  resumoTexto: {
    fontSize: "13px",
    color: "var(--muted, #94a3b8)",
  },
  erro: {
    padding: "13px",
    marginBottom: "15px",
    borderRadius: "9px",
    background: "#7f1d1d",
    color: "#fee2e2",
  },
  estado: {
    padding: "30px",
    textAlign: "center",
    color: "var(--muted, #94a3b8)",
  },
  vazio: {
    padding: "35px 20px",
    textAlign: "center",
    borderRadius: "12px",
    background: "var(--card, #1e293b)",
    border: "1px solid var(--border, #334155)",
    color: "var(--text, #e2e8f0)",
  },
  iconeVazio: {
    fontSize: "32px",
    marginBottom: "12px",
  },
  lista: {
    display: "flex",
    flexDirection: "column",
    gap: "13px",
  },
  card: {
    padding: "17px",
    borderRadius: "11px",
    background: "var(--card, #1e293b)",
    borderTop: "1px solid var(--border, #334155)",
    borderRight: "1px solid var(--border, #334155)",
    borderBottom: "1px solid var(--border, #334155)",
  },
  cardTopo: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
    flexWrap: "wrap",
  },
  cardTituloArea: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    flexWrap: "wrap",
  },
  cardTitulo: {
    color: "var(--text, #e2e8f0)",
    fontSize: "16px",
  },
  seloNovo: {
    padding: "4px 8px",
    borderRadius: "20px",
    background: "#1d4ed8",
    color: "#dbeafe",
    fontSize: "11px",
    fontWeight: 700,
  },
  data: {
    color: "var(--muted, #94a3b8)",
    fontSize: "12px",
  },
  mensagem: {
    color: "var(--text, #e2e8f0)",
    fontSize: "14px",
    margin: "14px 0 6px",
  },
  detalhe: {
    color: "var(--muted, #94a3b8)",
    fontSize: "13px",
    margin: "5px 0",
  },
  cardRodape: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
    marginTop: "15px",
    paddingTop: "12px",
    borderTop: "1px solid var(--border, #334155)",
  },
  tecnico: {
    color: "var(--muted, #94a3b8)",
    fontSize: "12px",
  },
  lido: {
    color: "#94a3b8",
    fontSize: "12px",
    fontWeight: 600,
  },
  botaoLido: {
    padding: "8px 12px",
    border: "none",
    borderRadius: "8px",
    background: "#2563eb",
    color: "#fff",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  },
};
