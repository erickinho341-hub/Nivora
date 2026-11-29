
import { useState } from "react";
import type { FormEvent } from "react";
import { database } from "../lib/database";
import {
  Database,
  LockKeyhole,
  Mail,
  ArrowLeft
} from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [recuperacao, setRecuperacao] = useState(false);

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setMensagem("");

    if (!database) {
      setErro("Banco de dados não configurado.");
      return;
    }

    setCarregando(true);

    try {
      const { error } = await database.auth.signInWithPassword({
        email: email.trim(),
        password: senha
      });

      if (error) {
        setErro("Não foi possível entrar. Confira seu e-mail e sua senha.");
      }
    } catch {
      setErro("Não foi possível conectar ao servidor.");
    } finally {
      setCarregando(false);
    }
  }

  async function recuperarSenha(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setMensagem("");

    if (!database) {
      setErro("Banco de dados não configurado.");
      return;
    }

    if (!email.trim()) {
      setErro("Informe seu e-mail.");
      return;
    }

    setCarregando(true);

    try {
      const { error } = await database.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/Nivora/?definir-senha=1`
        }
      );

      if (error) {
        setErro(`Erro do Supabase: ${error.message}`);
      } else {
        setMensagem(
          "Se este e-mail possuir uma conta cadastrada no NIVORA, enviaremos um link de recuperação. Confira também a caixa de spam."
        );
      }
    } catch (error) {
      setErro(
        error instanceof Error
          ? `Erro: ${error.message}`
          : "Não foi possível conectar ao servidor."
      );
    } finally {
      setCarregando(false);
    }
  }

  function abrirRecuperacao() {
    setErro("");
    setMensagem("");
    setRecuperacao(true);
  }

  function voltarLogin() {
    setErro("");
    setMensagem("");
    setRecuperacao(false);
  }

  return (
    <main className="login-container">
      <section className="login-card">
        <div className="login-brand">
          <Database size={38} />
          <h1>NIVORA</h1>
          <p>A memória técnica de cada elevador.</p>
        </div>

        {recuperacao ? (
          <>
            <h2>Recuperar senha</h2>

            <p className="login-description">
              Informe o e-mail utilizado no cadastro da sua conta NIVORA.
            </p>

            <form onSubmit={recuperarSenha}>
              <label htmlFor="email">E-mail cadastrado</label>

              <div className="login-input">
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="seu@email.com"
                  autoComplete="email"
                  required
                />
              </div>

              {erro && <p className="login-error">{erro}</p>}

              {mensagem && <p>{mensagem}</p>}

              <button type="submit" disabled={carregando}>
                {carregando
                  ? "Enviando..."
                  : "Enviar link de recuperação"}
              </button>
            </form>

            <button
              type="button"
              onClick={voltarLogin}
              disabled={carregando}
            >
              <ArrowLeft size={16} />
              Voltar para o login
            </button>
          </>
        ) : (
          <>
            <h2>Acesse sua conta</h2>

            <p className="login-description">
              Entre na plataforma de gestão de elevadores.
            </p>

            <form onSubmit={entrar}>
              <label htmlFor="email">E-mail</label>

              <div className="login-input">
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="seu@email.com"
                  autoComplete="email"
                  required
                />
              </div>

              <label htmlFor="senha">Senha</label>

              <div className="login-input">
                <LockKeyhole size={18} />
                <input
                  id="senha"
                  type="password"
                  value={senha}
                  onChange={event => setSenha(event.target.value)}
                  placeholder="Sua senha"
                  autoComplete="current-password"
                  required
                />
              </div>

              <button
                type="button"
                onClick={abrirRecuperacao}
              >
                Esqueci minha senha
              </button>

              {erro && <p className="login-error">{erro}</p>}

              <button type="submit" disabled={carregando}>
                {carregando ? "Entrando..." : "Entrar no NIVORA"}
              </button>
            </form>
          </>
        )}

        <small>
          Acesso restrito a usuários autorizados.
        </small>
      </section>
    </main>
  );
}
