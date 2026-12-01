
import { useState } from "react";
import {
  Wrench,
  CalendarDays,
  ClipboardList,
  ChevronRight,
  Users
} from "lucide-react";

import Planejamento from "./Planejamento";
import OrdensServico from "./OrdensServico";
import Tecnicos from "./Tecnicos";

type Aba = "planejamento" | "ordens" | "tecnicos";

const estilos = `
.nv-tech {
  color: #e7f2ff;
  width: 100%;
  min-width: 0;
  font-family: 'DM Sans', sans-serif;
}

.nv-tech *,
.nv-tech *::before,
.nv-tech *::after {
  box-sizing: border-box;
}

.nv-tech-header {
  padding: 23px;
  margin-bottom: 20px;
  border: 1px solid rgba(83, 174, 222, .2);
  border-radius: 16px;
  background:
    radial-gradient(ellipse at 90% 10%, rgba(28, 151, 212, .15), transparent 45%),
    linear-gradient(135deg, #102a43, #0b1d30);
}

.nv-tech-heading {
  display: flex;
  align-items: center;
  gap: 13px;
}

.nv-tech-heading-icon {
  width: 45px;
  height: 45px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 12px;
  color: #62d5ff;
  background: rgba(48, 163, 218, .15);
  border: 1px solid rgba(75, 187, 235, .18);
}

.nv-tech-heading h3 {
  margin: 0;
  color: #f0f7ff;
  font-size: 19px;
  font-weight: 800;
}

.nv-tech-heading p {
  margin: 6px 0 0;
  color: #8fa9c2;
  font-size: 12px;
  line-height: 1.6;
}

.nv-tech-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 22px;
}

.nv-tech-tab {
  min-height: 53px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 12px;
  border: 1px solid rgba(124, 163, 197, .19);
  border-radius: 11px;
  background: rgba(12, 31, 51, .8);
  color: #a4b9ce;
  cursor: pointer;
  font: 600 12px 'DM Sans', sans-serif;
  transition: .2s ease;
}

.nv-tech-tab:hover {
  border-color: rgba(83, 201, 245, .4);
  color: #e7f6ff;
  background: rgba(33, 113, 157, .16);
}

.nv-tech-tab.active {
  color: #6bd8ff;
  border-color: rgba(72, 197, 245, .45);
  background: linear-gradient(120deg, rgba(24, 129, 181, .25), rgba(14, 64, 99, .35));
  box-shadow: inset 0 0 0 1px rgba(72, 197, 245, .08);
}

.nv-tech-tab svg {
  flex-shrink: 0;
}

.nv-tech-content {
  min-width: 0;
}

/* Padronização dos cartões internos */

.nv-tech-content .module-page {
  padding: 0;
  background: transparent !important;
  color: #e7f2ff !important;
}

.nv-tech-content .module-page h2,
.nv-tech-content .module-page h3,
.nv-tech-content .module-page h4,
.nv-tech-content .module-page strong,
.nv-tech-content .module-page label {
  color: #edf6ff !important;
}

.nv-tech-content .module-page p,
.nv-tech-content .module-page small {
  color: #91a9c1 !important;
}

.nv-tech-content .module-page .card button:not(.primary) {
  padding: 10px 12px;
  border: 1px solid #29445f;
  border-radius: 9px;
  background: #10243a;
  color: #dceafa;
}

.nv-tech-content .module-page .card button:not(.primary):hover {
  border-color: #42bde9;
  color: #70d9ff;
}

.nv-tech-content .card {
  padding: 21px;
  margin-bottom: 17px;
  color: #e7f2ff;
  background: #0d2034;
  border: 1px solid rgba(117, 163, 204, .17);
  border-radius: 15px;
  box-shadow: none;
}

.nv-tech-content .card h1,
.nv-tech-content .card h2,
.nv-tech-content .card h3,
.nv-tech-content .card h4 {
  color: #edf6ff;
}

.nv-tech-content .card p,
.nv-tech-content .card small {
  color: #91a9c1;
}

.nv-tech-content h1,
.nv-tech-content h2,
.nv-tech-content h3,
.nv-tech-content h4 {
  color: #edf6ff;
}

.nv-tech-content p {
  color: #91a9c1;
}

/* Campos */

.nv-tech-content input,
.nv-tech-content select,
.nv-tech-content textarea {
  color: #e8f3ff;
  background: #091a2c;
  border: 1px solid #29445f;
  border-radius: 10px;
}

.nv-tech-content input::placeholder,
.nv-tech-content textarea::placeholder {
  color: #718ba5;
}

.nv-tech-content input:focus,
.nv-tech-content select:focus,
.nv-tech-content textarea:focus {
  outline: none;
  border-color: #42bde9;
  box-shadow: 0 0 0 3px rgba(66, 189, 233, .12);
}

.nv-tech-content label {
  color: #c5d8ea;
}

/* Botões */

.nv-tech-content button.primary,
.nv-tech-content .primary {
  color: #061626;
  background: linear-gradient(110deg, #66d9fa, #28a9e4);
  border: 1px solid transparent;
  border-radius: 9px;
  font-weight: 700;
}

.nv-tech-content button.nav-button,
.nv-tech-content .nav-button {
  color: #a9bfd4;
  background: #10243a;
  border: 1px solid #29445f;
  border-radius: 9px;
}

.nv-tech-content button.nav-button:hover,
.nv-tech-content .nav-button:hover {
  color: #6bd8ff;
  border-color: #368bb4;
}

/* Tabelas e listas */

.nv-tech-content table {
  width: 100%;
  border-collapse: collapse;
  color: #dceafa;
}

.nv-tech-content th {
  color: #70cfee;
  background: #102a43;
}

.nv-tech-content td,
.nv-tech-content th {
  border-color: rgba(117, 163, 204, .15);
}

.nv-tech-content tr {
  border-color: rgba(117, 163, 204, .15);
}

.nv-tech-content hr {
  border-color: rgba(117, 163, 204, .15);
}

.nv-tech-content .section-title {
  color: #edf6ff;
}

/* Evita textos apagados em elementos desabilitados */

.nv-tech-content button:disabled,
.nv-tech-content input:disabled,
.nv-tech-content select:disabled {
  opacity: .55;
  cursor: not-allowed;
}

@media (max-width: 650px) {
  .nv-tech-header {
    padding: 18px;
  }

  .nv-tech-heading h3 {
    font-size: 17px;
  }

  .nv-tech-tabs {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .nv-tech-tab {
    justify-content: flex-start;
    min-height: 49px;
    padding: 12px 15px;
  }

  .nv-tech-content .card {
    padding: 15px;
  }

  .nv-tech-content {
    overflow-wrap: anywhere;
  }

  .nv-tech-content table {
    display: block;
    overflow-x: auto;
  }
}
`;

export default function Tech() {
  const [aba, setAba] = useState<Aba>("planejamento");

  return (
    <>
      <style>{estilos}</style>

      <div className="nv-tech">
        <section className="nv-tech-header">
          <div className="nv-tech-heading">
            <div className="nv-tech-heading-icon">
              <Wrench size={24} />
            </div>

            <div>
              <h3>NIVORA TECH</h3>
              <p>
                Cadastro da equipe, planejamento de manutenções e acompanhamento das ordens de serviço.
              </p>
            </div>
          </div>

          <div className="nv-tech-tabs">
            <button
              type="button"
              className={`nv-tech-tab ${aba === "planejamento" ? "active" : ""}`}
              onClick={() => setAba("planejamento")}
            >
              <CalendarDays size={18} />
              Planejamento mensal
              {aba === "planejamento" && <ChevronRight size={15} />}
            </button>

            <button
              type="button"
              className={`nv-tech-tab ${aba === "ordens" ? "active" : ""}`}
              onClick={() => setAba("ordens")}
            >
              <ClipboardList size={18} />
              Ordens de serviço
              {aba === "ordens" && <ChevronRight size={15} />}
            </button>

            <button
              type="button"
              className={`nv-tech-tab ${aba === "tecnicos" ? "active" : ""}`}
              onClick={() => setAba("tecnicos")}
            >
              <Users size={18} />
              Técnicos cadastrados
              {aba === "tecnicos" && <ChevronRight size={15} />}
            </button>
          </div>
        </section>

        <div className="nv-tech-content">
          {aba === "planejamento" && <Planejamento />}

          {aba === "ordens" && <OrdensServico />}\n\n          {aba === "tecnicos" && <Tecnicos /> }
        </div>
      </div>
    </>
  );
}
