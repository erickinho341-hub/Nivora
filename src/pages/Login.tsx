import { useState } from "react";
import type { FormEvent } from "react";
import { database } from "../lib/database";
import { Database, LockKeyhole, Mail } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (!database) {
      setErro("Banco de dados não configurado.");
      return;
    }

    setCarregando(true);

    try {
      const { error } = await database.auth.signInWithPassword({
        email,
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

  return (
    <main className="login-container">
      <section className="login-card">
        <div className="login-brand">
          <Database size={38} />
          <h1>NIVORA</h1>
          <p>A memória técnica de cada elevador.</p>
        </div>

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
              required
            />
          </div>

          {erro && <p className="login-error">{erro}</p>}

          <button type="submit" disabled={carregando}>
            {carregando ? "Entrando..." : "Entrar no NIVORA"}
          </button>
        </form>

        <small>
          Acesso restrito a usuários autorizados.
        </small>
      </section>
    </main>
  );
}
