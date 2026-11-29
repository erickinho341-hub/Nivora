
import { useState } from "react";
import type { FormEvent } from "react";
import { database } from "../lib/database";

import {
  Database,
  LockKeyhole,
  Mail,
  ArrowLeft,
  Eye,
  EyeOff,
  ShieldCheck,
  Activity,
  Building2
} from "lucide-react";

const estilos = `
.nivora-login {
  min-height: 100vh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 18px;
  color: #eaf4ff;
  background:
    radial-gradient(ellipse at 15% 15%, rgba(0, 145, 220, .18), transparent 35%),
    radial-gradient(ellipse at 90% 85%, rgba(0, 190, 220, .12), transparent 35%),
    linear-gradient(135deg, #061323 0%, #0b1e32 48%, #071626 100%);
  font-family: 'DM Sans', sans-serif;
  box-sizing: border-box;
}

.nivora-login *,
.nivora-login *::before,
.nivora-login *::after {
  box-sizing: border-box;
}

.nivora-login-layout {
  width: 100%;
  max-width: 1040px;
  display: grid;
  grid-template-columns: 1.05fr .95fr;
  align-items: center;
  gap: 45px;
}

.nivora-login-presentation {
  padding: 20px;
}

.nivora-login-brand {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 38px;
}

.nivora-login-logo {
  width: 53px;
  height: 53px;
  display: grid;
  place-items: center;
  color: #66dcff;
  border: 1px solid rgba(76, 194, 238, .35);
  border-radius: 15px;
  background: linear-gradient(145deg, rgba(31, 137, 191, .28), rgba(10, 52, 83, .55));
  box-shadow: 0 0 30px rgba(20, 160, 220, .12);
}

.nivora-login-brand h1 {
  margin: 0;
  color: #f4f9ff;
  font-size: 30px;
  font-weight: 900;
  letter-spacing: 3px;
}

.nivora-login-brand span {
  display: block;
  margin-top: 4px;
  color: #8daac4;
  font-size: 11px;
  letter-spacing: .5px;
}

.nivora-login-presentation h2 {
  margin: 0;
  max-width: 490px;
  color: #f2f8ff;
  font-size: clamp(32px, 4vw, 48px);
  line-height: 1.12;
  font-weight: 800;
  letter-spacing: -1.5px;
}

.nivora-login-presentation h2 span {
  color: #4bcaf2;
}

.nivora-login-intro {
  max-width: 440px;
  margin: 20px 0 28px;
  color: #9bb2c9;
  font-size: 15px;
  line-height: 1.8;
}

.nivora-login-features {
  display: grid;
  gap: 13px;
  max-width: 390px;
}

.nivora-login-feature {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #c5d8e9;
  font-size: 13px;
}

.nivora-login-feature-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  color: #5dd5f6;
  border: 1px solid rgba(77, 181, 222, .2);
  border-radius: 10px;
  background: rgba(31, 118, 161, .15);
}

.nivora-login-card {
  width: 100%;
  max-width: 430px;
  justify-self: end;
  padding: 35px;
  border: 1px solid rgba(112, 168, 207, .2);
  border-radius: 22px;
  background: linear-gradient(145deg, rgba(17, 39, 62, .97), rgba(10, 27, 45, .98));
  box-shadow: 0 25px 70px rgba(0, 0, 0, .3);
  backdrop-filter: blur(16px);
}

.nivora-login-card-header {
  margin-bottom: 27px;
}

.nivora-login-card-header h2 {
  margin: 0;
  color: #f2f8ff;
  font-size: 23px;
  font-weight: 800;
}

.nivora-login-card-header p {
  margin: 8px 0 0;
  color: #91a9c2;
  font-size: 13px;
  line-height: 1.6;
}

.nivora-login-form {
  display: grid;
  gap: 12px;
}

.nivora-login-form label {
  margin-top: 5px;
  color: #cbdced;
  font-size: 13px;
  font-weight: 700;
}

.nivora-login-input {
  min-height: 49px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 14px;
  border: 1px solid #2b4967;
  border-radius: 11px;
  background: #08192b;
  color: #63d3f5;
  transition: border-color .2s, box-shadow .2s;
}

.nivora-login-input:focus-within {
  border-color: #35bfe9;
  box-shadow: 0 0 0 3px rgba(53, 191, 233, .12);
}

.nivora-login-input input {
  width: 100%;
  min-width: 0;
  padding: 13px 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #f0f7ff;
  font-size: 14px;
}

.nivora-login-input input::placeholder {
  color: #7189a2;
}

.nivora-login-input button {
  display: grid;
  place-items: center;
  padding: 5px;
  border: 0;
  background: transparent;
  color: #8faac2;
  cursor: pointer;
}

.nivora-login-forgot {
  justify-self: end;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: #59c9ef;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.nivora-login-submit {
  width: 100%;
  min-height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin-top: 10px;
  padding: 13px 17px;
  border: 0;
  border-radius: 11px;
  background: linear-gradient(110deg, #087fe5, #08b9d5);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 8px 22px rgba(0, 151, 218, .18);
  transition: transform .2s, opacity .2s;
}

.nivora-login-submit:hover {
  transform: translateY(-1px);
}

.nivora-login-submit:disabled {
  opacity: .55;
  cursor: not-allowed;
  transform: none;
}

.nivora-login-error {
  margin: 7px 0;
  padding: 12px;
  border: 1px solid #a94358;
  border-radius: 9px;
  background: rgba(117, 30, 50, .25);
  color: #ffc4cf;
  font-size: 12px;
  line-height: 1.5;
}

.nivora-login-message {
  margin: 7px 0;
  padding: 12px;
  border: 1px solid #168b80;
  border-radius: 9px;
  background: rgba(18, 91, 78, .2);
  color: #b9fff1;
  font-size: 12px;
  line-height: 1.6;
}

.nivora-login-back {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 17px;
  padding: 10px;
  border: 1px solid #2b4967;
  border-radius: 10px;
  background: #102942;
  color: #c5d8e9;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.nivora-login-back:hover {
  border-color: #39bce7;
  color: #67d8fa;
}

.nivora-login-security {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 25px;
  color: #7892aa;
  font-size: 11px;
  text-align: center;
}

.nivora-login-footer {
  margin-top: 32px;
  color: #66819a;
  font-size: 11px;
  text-align: center;
}

@media(max-width: 760px) {
  .nivora-login {
    align-items: flex-start;
    padding: 28px 16px;
  }

  .nivora-login-layout {
    max-width: 440px;
    grid-template-columns: 1fr;
    gap: 25px;
  }

  .nivora-login-presentation {
    padding: 0 4px;
  }

  .nivora-login-brand {
    margin-bottom: 23px;
  }

  .nivora-login-brand h1 {
    font-size: 26px;
  }

  .nivora-login-presentation h2 {
    font-size: 29px;
    letter-spacing: -.7px;
  }

  .nivora-login-intro {
    margin: 12px 0 17px;
    font-size: 13px;
  }

  .nivora-login-features {
    display: none;
  }

  .nivora-login-card {
    justify-self: stretch;
    max-width: none;
    padding: 25px 21px;
    border-radius: 18px;
  }
}

@media(max-width: 360px) {
  .nivora-login-card {
    padding: 21px 16px;
  }
}
`;

export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [recuperacao, setRecuperacao] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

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
    <>
      <style>{estilos}</style>

      <main className="nivora-login">
        <div className="nivora-login-layout">

          <section className="nivora-login-presentation">
            <div className="nivora-login-brand">
              <div className="nivora-login-logo">
                <Database size={29} />
              </div>

              <div>
                <h1>NIVORA</h1>
                <span>A memória técnica de cada elevador.</span>
              </div>
            </div>

            <h2>
              Gestão inteligente.
              <br />
              <span>Histórico confiável.</span>
            </h2>

            <p className="nivora-login-intro">
              Uma plataforma para conectar empresas, técnicos e clientes,
              organizar manutenções e preservar o histórico técnico
              de cada equipamento.
            </p>

            <div className="nivora-login-features">
              <div className="nivora-login-feature">
                <div className="nivora-login-feature-icon">
                  <Building2 size={18} />
                </div>
                Gestão de elevadores e clientes
              </div>

              <div className="nivora-login-feature">
                <div className="nivora-login-feature-icon">
                  <Activity size={18} />
                </div>
                Histórico de ocorrências e manutenções
              </div>

              <div className="nivora-login-feature">
                <div className="nivora-login-feature-icon">
                  <ShieldCheck size={18} />
                </div>
                Informações organizadas e acesso controlado
              </div>
            </div>
          </section>

          <section className="nivora-login-card">
            {recuperacao ? (
              <>
                <div className="nivora-login-card-header">
                  <h2>Recuperar senha</h2>
                  <p>
                    Informe o e-mail utilizado no cadastro da sua conta NIVORA.
                  </p>
                </div>

                <form
                  className="nivora-login-form"
                  onSubmit={recuperarSenha}
                >
                  <label htmlFor="nivora-email-recuperacao">
                    E-mail cadastrado
                  </label>

                  <div className="nivora-login-input">
                    <Mail size={18} />

                    <input
                      id="nivora-email-recuperacao"
                      type="email"
                      value={email}
                      onChange={event => setEmail(event.target.value)}
                      placeholder="seu@email.com"
                      autoComplete="email"
                      required
                    />
                  </div>

                  {erro && (
                    <p className="nivora-login-error">{erro}</p>
                  )}

                  {mensagem && (
                    <p className="nivora-login-message">{mensagem}</p>
                  )}

                  <button
                    className="nivora-login-submit"
                    type="submit"
                    disabled={carregando}
                  >
                    {carregando
                      ? "Enviando..."
                      : "Enviar link de recuperação"}
                  </button>
                </form>

                <button
                  type="button"
                  className="nivora-login-back"
                  onClick={voltarLogin}
                  disabled={carregando}
                >
                  <ArrowLeft size={16} />
                  Voltar para o login
                </button>
              </>
            ) : (
              <>
                <div className="nivora-login-card-header">
                  <h2>Acesse sua conta</h2>
                  <p>
                    Entre na plataforma de gestão de elevadores.
                  </p>
                </div>

                <form
                  className="nivora-login-form"
                  onSubmit={entrar}
                >
                  <label htmlFor="nivora-email">
                    E-mail
                  </label>

                  <div className="nivora-login-input">
                    <Mail size={18} />

                    <input
                      id="nivora-email"
                      type="email"
                      value={email}
                      onChange={event => setEmail(event.target.value)}
                      placeholder="seu@email.com"
                      autoComplete="email"
                      required
                    />
                  </div>

                  <label htmlFor="nivora-senha">
                    Senha
                  </label>

                  <div className="nivora-login-input">
                    <LockKeyhole size={18} />

                    <input
                      id="nivora-senha"
                      type={mostrarSenha ? "text" : "password"}
                      value={senha}
                      onChange={event => setSenha(event.target.value)}
                      placeholder="Sua senha"
                      autoComplete="current-password"
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setMostrarSenha(valor => !valor)}
                      aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                    >
                      {mostrarSenha
                        ? <EyeOff size={18} />
                        : <Eye size={18} />}
                    </button>
                  </div>

                  <button
                    type="button"
                    className="nivora-login-forgot"
                    onClick={abrirRecuperacao}
                  >
                    Esqueci minha senha
                  </button>

                  {erro && (
                    <p className="nivora-login-error">{erro}</p>
                  )}

                  <button
                    className="nivora-login-submit"
                    type="submit"
                    disabled={carregando}
                  >
                    {carregando
                      ? "Entrando..."
                      : "Entrar no NIVORA"}
                  </button>
                </form>
              </>
            )}

            <div className="nivora-login-security">
              <ShieldCheck size={15} />
              Acesso restrito a usuários autorizados.
            </div>

            <div className="nivora-login-footer">
              NIVORA © 2026
            </div>
          </section>

        </div>
      </main>
    </>
  );
}
