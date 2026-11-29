
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { database } from "../lib/database";

interface DefinirSenhaProps {
  onConcluido: () => void;
}

export default function DefinirSenha({
  onConcluido
}: DefinirSenhaProps) {
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sessaoValida, setSessaoValida] = useState(false);

  useEffect(() => {
    async function verificarSessao() {
      if (!database) {
        setErro("Banco de dados não configurado.");
        setCarregando(false);
        return;
      }

      const { data, error } = await database.auth.getSession();

      if (error || !data.session) {
        setErro(
          "Convite inválido ou expirado. Solicite um novo convite ao administrador do NIVORA."
        );
        setSessaoValida(false);
      } else {
        setSessaoValida(true);
      }

      setCarregando(false);
    }

    verificarSessao();
  }, []);

  async function salvarSenha(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!database) {
      setErro("Banco de dados não configurado.");
      return;
    }

    if (senha.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    if (senha !== confirmacao) {
      setErro("As senhas não são iguais.");
      return;
    }

    setSalvando(true);
    setErro("");

    try {
      const { error } = await database.auth.updateUser({
        password: senha
      });

      if (error) throw error;

      onConcluido();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível definir sua senha."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <main className="app">
        <div className="module-page">
          <LockKeyhole size={38} />
          <h2>NIVORA</h2>
          <p>Validando convite...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="app">
      <section
        className="module-page"
        style={{
          maxWidth: "440px",
          margin: "40px auto",
          padding: "28px"
        }}
      >
        <ShieldCheck size={42} />

        <h2>Definir senha</h2>

        <p>
          Bem-vindo ao NIVORA. Crie sua senha para acessar
          a área administrativa da sua empresa.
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

        {sessaoValida && (
          <form
            onSubmit={salvarSenha}
            style={{
              display: "grid",
              gap: "14px",
              width: "100%"
            }}
          >
            <div>
              <label>Nova senha</label>
              <input
                type="password"
                value={senha}
                onChange={event => setSenha(event.target.value)}
                placeholder="Mínimo de 8 caracteres"
                autoComplete="new-password"
                minLength={8}
                required
                style={{
                  width: "100%",
                  padding: "12px",
                  marginTop: "6px",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <div>
              <label>Confirmar senha</label>
              <input
                type="password"
                value={confirmacao}
                onChange={event => setConfirmacao(event.target.value)}
                placeholder="Digite a senha novamente"
                autoComplete="new-password"
                minLength={8}
                required
                style={{
                  width: "100%",
                  padding: "12px",
                  marginTop: "6px",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <button
              className="primary"
              type="submit"
              disabled={salvando}
            >
              <LockKeyhole size={18} />
              {salvando ? "Salvando..." : "Definir minha senha"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
