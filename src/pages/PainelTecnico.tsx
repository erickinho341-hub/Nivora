
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Bell,
  CalendarDays,
  CircleCheck,
  Clock,
  RefreshCw,
  UserRound,
  Wrench
} from "lucide-react";
import { database } from "../lib/database";

type TechnicianAvailability = "available" | "unavailable" | "busy";

type TechnicianProfile = {
  id: string;
  name: string;
  company_id: string;
  photo_path: string | null;
};

type TechnicianPresence = {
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

type Registro = {
  id: string;
  [key: string]: any;
};

function mensagemErro(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error
  ) {
    return String((error as { message: unknown }).message);
  }

  if (error instanceof Error) return error.message;

  return String(error || "Erro desconhecido.");
}

export default function PainelTecnico({
  session,
  tecnico,
  onSair
}: {
  session: Session;
  tecnico: TechnicianProfile;
  onSair: () => Promise<void>;
}) {
  const [presenca, setPresenca] = useState<TechnicianPresence | null>(null);
  const [visitas, setVisitas] = useState<Registro[]>([]);
  const [ordens, setOrdens] = useState<Registro[]>([]);
  const [notificacoes, setNotificacoes] = useState<Registro[]>([]);
  const [elevadores, setElevadores] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const primeiroNome = tecnico.name.trim().split(/\s+/)[0];

  const carregarDados = useCallback(async () => {
    const db = database;

    if (!db) {
      setErro("Supabase não configurado.");
      setCarregando(false);
      return;
    }

    setCarregando(true);
    setErro("");

    try {
      const [
        presencaResult,
        visitasResult,
        ordensResult,
        notificacoesResult
      ] = await Promise.all([
        db.from("technician_presence")
          .select("*")
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .maybeSingle(),

        db.from("maintenance_plan_items")
          .select("*")
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .order("scheduled_date", { ascending: true }),

        db.from("maintenance_orders")
          .select("*")
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .eq("type", "corrective")
          .order("created_at", { ascending: false }),

        db.from("maintenance_notifications")
          .select("*")
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .is("read_at", null)
          .order("created_at", { ascending: false })
      ]);

      if (presencaResult.error) {
        throw new Error(
          "Erro ao consultar presença: " +
          mensagemErro(presencaResult.error)
        );
      }

      if (visitasResult.error) {
        throw new Error(
          "Erro ao consultar agenda preventiva: " +
          mensagemErro(visitasResult.error)
        );
      }

      if (ordensResult.error) {
        throw new Error(
          "Erro ao consultar ordens corretivas: " +
          mensagemErro(ordensResult.error)
        );
      }

      if (notificacoesResult.error) {
        throw new Error(
          "Erro ao consultar notificações: " +
          mensagemErro(notificacoesResult.error)
        );
      }

      setPresenca(presencaResult.data as TechnicianPresence | null);
      setVisitas(visitasResult.data || []);
      setOrdens(ordensResult.data || []);
      setNotificacoes(notificacoesResult.data || []);

      const ids = [
        ...new Set([
          ...(visitasResult.data || []).map(
            (item: Registro) => item.elevator_id
          ),
          ...(ordensResult.data || []).map(
            (item: Registro) => item.elevator_id
          )
        ].filter(Boolean))
      ];

      if (ids.length > 0) {
        const { data, error } = await db
          .from("elevators")
          .select("uuid, identification")
          .eq("company_id", tecnico.company_id)
          .in("uuid", ids);

        if (error) {
          throw new Error(
            "Erro ao consultar elevadores: " + mensagemErro(error)
          );
        }

        const mapa: Record<string, string> = {};

        (data || []).forEach((item: any) => {
          mapa[item.uuid] = item.identification || "Elevador";
        });

        setElevadores(mapa);
      } else {
        setElevadores({});
      }
    } catch (error) {
      console.error("NIVORA TECH - erro ao carregar painel:", error);
      setErro(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }, [tecnico.id, tecnico.company_id]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  async function atualizarPresenca() {
    const db = database;
    if (!db) return;

    const agora = new Date().toISOString();

    try {
      if (presenca) {
        const { data, error } = await db
          .from("technician_presence")
          .update({
            is_online: true,
            last_seen_at: agora
          })
          .eq("technician_id", tecnico.id)
          .eq("company_id", tecnico.company_id)
          .select("*")
          .single();

        if (error) throw error;
        setPresenca(data as TechnicianPresence);
      } else {
        const { data, error } = await db
          .from("technician_presence")
          .insert({
            company_id: tecnico.company_id,
            technician_id: tecnico.id,
            is_online: true,
            availability: "available",
            last_seen_at: agora,
            availability_updated_at: agora,
            active_order_id: null,
            location_permission: false
          })
          .select("*")
          .single();

        if (error) throw error;
        setPresenca(data as TechnicianPresence);
      }

      setMensagem("Presença atualizada.");
      setErro("");
    } catch (error) {
      setErro("Falha ao atualizar presença: " + mensagemErro(error));
    }
  }

  async function alterarDisponibilidade(
    valor: TechnicianAvailability
  ) {
    const db = database;

    if (!db || !presenca || valor === "busy") return;

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const agora = new Date().toISOString();

      const { data, error } = await db
        .from("technician_presence")
        .update({
          availability: valor,
          availability_updated_at: agora,
          is_online: true,
          last_seen_at: agora
        })
        .eq("technician_id", tecnico.id)
        .eq("company_id", tecnico.company_id)
        .select("*")
        .single();

      if (error) throw error;

      setPresenca(data as TechnicianPresence);
      setMensagem("Disponibilidade atualizada com sucesso.");
    } catch (error) {
      setErro(
        "Falha ao atualizar disponibilidade: " + mensagemErro(error)
      );
    } finally {
      setSalvando(false);
    }
  }

  async function abrirNotificacao(id: string) {
    const db = database;
    if (!db) return;

    setSalvando(true);
    setErro("");
    setMensagem("");

    try {
      const { error } = await db.rpc(
        "nivora_marcar_notificacao_visualizada",
        { p_notification_id: id }
      );

      if (error) throw error;

      setMensagem(
        "Notificação visualizada. A gestão será avisada."
      );

      await carregarDados();
    } catch (error) {
      setErro(
        "Não foi possível abrir a notificação: " +
        mensagemErro(error)
      );
    } finally {
      setSalvando(false);
    }
  }

  async function sair() {
    const db = database;

    if (db && presenca) {
      const { error } = await db
        .from("technician_presence")
        .update({
          is_online: false,
          last_seen_at: new Date().toISOString()
        })
        .eq("technician_id", tecnico.id)
        .eq("company_id", tecnico.company_id);

      if (error) {
        setErro(
          "Não foi possível atualizar a presença antes de sair: " +
          mensagemErro(error)
        );
      }
    }

    await onSair();
  }

  useEffect(() => {
    if (!presenca) return;

    const intervalo = window.setInterval(() => {
      void atualizarPresenca();
    }, 60000);

    return () => window.clearInterval(intervalo);
  }, [presenca?.id, tecnico.id]);

  function formatarData(valor: string | null) {
    if (!valor) return "Data não definida";

    const data = new Date(
      valor.length === 10 ? `${valor}T12:00:00` : valor
    );

    return Number.isNaN(data.getTime())
      ? valor
      : data.toLocaleString("pt-BR");
  }

  const disponibilidadeTexto =
    presenca?.availability === "available"
      ? "Disponível"
      : presenca?.availability === "busy"
        ? "Em atendimento"
        : presenca?.availability === "unavailable"
          ? "Indisponível"
          : "Sem registro";

  return (
    <main className="app">
      <section className="content" style={{ width: "100%" }}>
        <header className="topbar">
          <div>
            <span className="eyebrow">ÁREA DO PROFISSIONAL</span>
            <h2>NIVORA TECH</h2>
          </div>

          <div className="user-profile">
            <UserRound size={28} />
            <div>
              <strong>{tecnico.name}</strong>
              <small>{session.user.email}</small>
            </div>
            <button
              className="nav-button"
              onClick={() => void sair()}
            >
              Sair
            </button>
          </div>
        </header>

        <div className="welcome">
          <span>PAINEL DO TÉCNICO</span>
          <h2>Olá, {primeiroNome}! 👋</h2>
          <p>Tenha um ótimo dia de trabalho!</p>
        </div>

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

        <h3 className="section-title">
          <Bell size={19} /> Minhas notificações ({notificacoes.length})
        </h3>

        <div className="card">
          {carregando ? (
            <p>Carregando notificações...</p>
          ) : notificacoes.length === 0 ? (
            <p>Você não tem notificações novas.</p>
          ) : (
            notificacoes.map(item => (
              <div
                key={item.id}
                style={{
                  borderTop: "1px solid #ddd",
                  padding: "12px 0"
                }}
              >
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <small>{formatarData(item.created_at)}</small>
                <p>
                  <button
                    className="primary"
                    disabled={salvando}
                    onClick={() => void abrirNotificacao(item.id)}
                  >
                    Abrir notificação
                  </button>
                </p>
              </div>
            ))
          )}
        </div>

        <h3 className="section-title">
          <CalendarDays size={19} /> Minha agenda preventiva
        </h3>

        <div className="card">
          {carregando ? (
            <p>Carregando agenda...</p>
          ) : visitas.length === 0 ? (
            <p>
              Você ainda não possui manutenções preventivas programadas.
            </p>
          ) : (
            visitas.map(item => (
              <div
                key={item.id}
                style={{
                  borderTop: "1px solid #ddd",
                  padding: "12px 0"
                }}
              >
                <strong>
                  {elevadores[item.elevator_id] || "Elevador"}
                </strong>
                <p>Data: {formatarData(item.scheduled_date)}</p>
                {item.scheduled_time && (
                  <p>Horário: {item.scheduled_time}</p>
                )}
                <p>Frequência: {item.frequency || "Não informada"}</p>
                <p>Status: {item.status || "Sem status"}</p>
                {item.instructions && (
                  <p>Orientações: {item.instructions}</p>
                )}
              </div>
            ))
          )}
        </div>

        <h3 className="section-title">
          <Wrench size={19} /> Minhas ordens corretivas
        </h3>

        <div className="card">
          {carregando ? (
            <p>Carregando ordens...</p>
          ) : ordens.length === 0 ? (
            <p>Você não possui ordens corretivas atribuídas.</p>
          ) : (
            ordens.map(item => (
              <div
                key={item.id}
                style={{
                  borderTop: "1px solid #ddd",
                  padding: "12px 0"
                }}
              >
                <strong>{item.title || "Ordem corretiva"}</strong>
                <p>
                  Elevador:{" "}
                  {elevadores[item.elevator_id] || "Não identificado"}
                </p>
                <p>Urgência: {item.urgency || "Não informada"}</p>
                <p>Status: {item.status || "Sem status"}</p>
                {item.description && <p>{item.description}</p>}
                {item.scheduled_at && (
                  <p>Agendamento: {formatarData(item.scheduled_at)}</p>
                )}
              </div>
            ))
          )}
        </div>

        <h3 className="section-title">
          Minha presença e disponibilidade
        </h3>

        <div className="card">
          <p>
            <CircleCheck
              size={18}
              color={presenca?.is_online ? "#16a34a" : "#808080"}
            />
            <strong>
              {presenca?.is_online ? "Conectado" : "Desconectado"}
            </strong>
          </p>

          <p>
            Disponibilidade: <strong>{disponibilidadeTexto}</strong>
          </p>

          <button
            className="primary"
            onClick={() => void atualizarPresenca()}
          >
            <RefreshCw size={16} /> Atualizar presença
          </button>

          <button
            className={
              presenca?.availability === "available"
                ? "primary"
                : "nav-button"
            }
            disabled={salvando || !presenca}
            onClick={() => void alterarDisponibilidade("available")}
          >
            Disponível
          </button>

          <button
            className={
              presenca?.availability === "unavailable"
                ? "primary"
                : "nav-button"
            }
            disabled={salvando || !presenca}
            onClick={() => void alterarDisponibilidade("unavailable")}
          >
            Indisponível
          </button>

          <p>
            <Clock size={16} /> Última atividade:{" "}
            {presenca?.last_seen_at
              ? formatarData(presenca.last_seen_at)
              : "Sem registro"}
          </p>
        </div>

        <div className="card">
          <h3>Minha conta</h3>
          <p><strong>{tecnico.name}</strong></p>
          <p>{session.user.email}</p>
          <p>Perfil: Técnico</p>
        </div>

        <footer>NIVORA © 2026 — Área do profissional</footer>
      </section>
    </main>
  );
}
