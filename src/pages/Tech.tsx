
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

/* NIVORA TECH: layout compacto para a equipe */
.nv-tech-content .nv-technicians-compact {
  display: grid;
  gap: 12px;
}

.nv-tech-content .nv-technicians-compact > h2,
.nv-tech-content .nv-technicians-compact > h3 {
  display: none;
}

.nv-tech-content .nv-team-summary,
.nv-tech-content .nv-tech-register,
.nv-tech-content .nv-tech-directory {
  padding: 13px;
  border: 1px solid rgba(117,163,204,.17);
  border-radius: 12px;
  background: #0d2034;
}

.nv-tech-content .nv-team-summary-title,
.nv-tech-content .nv-tech-register-heading,
.nv-tech-content .nv-tech-directory-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.nv-tech-content .nv-team-summary-title > div,
.nv-tech-content .nv-tech-register-heading > div {
  display: grid;
  gap: 3px;
}

.nv-tech-content .nv-team-summary small,
.nv-tech-content .nv-tech-register small {
  display: block;
  font-size: 11px;
  color: #91a9c1;
}

.nv-tech-content .nv-team-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0,1fr));
  gap: 7px;
  margin-top: 11px;
}

.nv-tech-content .nv-team-stats > div {
  display: grid;
  gap: 2px;
  padding: 9px 6px;
  text-align: center;
  background: #102a43;
  border-radius: 8px;
}

.nv-tech-content .nv-team-stats strong {
  color: #70d9ff !important;
  font-size: 18px;
}

.nv-tech-content .nv-team-stats small {
  font-size: 10px;
}

.nv-tech-content .nv-refresh-team,
.nv-tech-content .nv-toggle-register {
  width: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 10px;
  font-size: 11px;
  white-space: nowrap;
}

.nv-tech-content .nv-tech-message {
  padding: 9px 11px;
  margin: 0;
  font-size: 12px;
}

.nv-tech-content .nv-tech-error { color: #ffd5dc !important; }
.nv-tech-content .nv-tech-success { color: #b9fff1 !important; }

.nv-tech-content .nv-tech-form {
  padding: 12px;
  margin: 12px 0 0;
  background: #091a2c;
}

.nv-tech-content .nv-tech-photo-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 8px 0;
}

.nv-tech-content .nv-tech-photo-row > img {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
}

.nv-tech-content .nv-photo-picker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: auto;
  padding: 8px 10px;
  font-size: 11px;
}

.nv-tech-content .nv-photo-picker input {
  display: none;
}

.nv-tech-content .nv-tech-form-grid {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 9px;
  margin-top: 12px;
}

.nv-tech-content .nv-tech-form-grid > div {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.nv-tech-content .nv-tech-form-grid label {
  font-size: 11px;
}

.nv-tech-content .nv-tech-form-grid input,
.nv-tech-content .nv-tech-form-grid select {
  min-width: 0;
  padding: 9px 10px;
  font-size: 12px;
}

.nv-tech-content .nv-tech-form-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.nv-tech-content .nv-tech-form-actions button {
  width: auto;
  padding: 9px 12px;
  font-size: 12px;
}

.nv-tech-content .nv-tech-directory-title {
  margin-bottom: 9px;
}

.nv-tech-content .nv-tech-directory-title > span {
  padding: 3px 8px;
  border-radius: 20px;
  background: #15364d;
  color: #70d9ff;
  font-size: 11px;
  font-weight: 700;
}

.nv-tech-content .nv-tech-list {
  display: grid;
  gap: 7px;
}

.nv-tech-content .nv-tech-person {
  padding: 10px;
  border: 1px solid #29445f;
  border-radius: 10px;
  background: #091a2c;
}

.nv-tech-content .nv-tech-person-main {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.nv-tech-content .nv-tech-person-main > img,
.nv-tech-content .nv-tech-person-avatar {
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  border-radius: 50%;
  object-fit: cover;
}

.nv-tech-content .nv-tech-person-avatar {
  display: grid;
  place-items: center;
  background: #15364d;
  color: #70d9ff;
}

.nv-tech-content .nv-tech-person-info {
  display: grid;
  gap: 3px;
  flex: 1;
  min-width: 0;
}

.nv-tech-content .nv-tech-person-info strong {
  font-size: 12px;
  overflow-wrap: anywhere;
}

.nv-tech-content .nv-tech-person-info small {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 10px;
}

.nv-tech-content .nv-tech-person-info i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: 0 0 7px;
}

.nv-tech-content .nv-tech-person-actions {
  display: flex;
  gap: 5px;
}

.nv-tech-content .nv-tech-person-actions button {
  width: auto;
  padding: 6px 8px;
  font-size: 10px;
}

.nv-tech-content .nv-tech-person-details {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid rgba(117,163,204,.14);
  font-size: 11px;
}

.nv-tech-content .nv-tech-person-details summary {
  color: #70cfee;
  cursor: pointer;
}

.nv-tech-content .nv-tech-person-data {
  display: grid;
  gap: 5px;
  padding-top: 8px;
  color: #a9bfd4;
  font-size: 11px;
}

@media (max-width: 520px) {
  .nv-tech-header {
    padding: 10px;
    margin-bottom: 10px;
  }

  .nv-tech-heading-icon {
    display: none;
  }

  .nv-tech-heading h3 {
    font-size: 14px;
  }

  .nv-tech-heading p {
    font-size: 10px;
    margin-top: 3px;
  }

  .nv-tech-tabs {
    grid-template-columns: repeat(3,minmax(0,1fr));
    gap: 5px;
    margin-top: 10px;
  }

  .nv-tech-tab {
    justify-content: center;
    min-height: 39px;
    padding: 6px 4px;
    gap: 4px;
    font-size: 9px;
    text-align: center;
  }

  .nv-tech-tab svg {
    width: 13px;
    height: 13px;
  }

  .nv-tech-content .nv-team-stats {
    gap: 5px;
  }

  .nv-tech-content .nv-team-stats > div {
    padding: 7px 3px;
  }

  .nv-tech-content .nv-team-stats strong {
    font-size: 15px;
  }

  .nv-tech-content .nv-team-stats small {
    font-size: 9px;
  }

  .nv-tech-content .nv-tech-form-grid {
    grid-template-columns: 1fr;
  }

  .nv-tech-content .nv-tech-person-main {
    flex-wrap: wrap;
  }

  .nv-tech-content .nv-tech-person-info {
    flex-basis: calc(100% - 55px);
  }

  .nv-tech-content .nv-tech-person-actions {
    margin-left: 47px;
  }
}

/* Evita textos apagados em elementos desabilitados */

.nv-tech-content button:disabled,
.nv-tech-content input:disabled,
.nv-tech-content select:disabled {
  opacity: .55;
  cursor: not-allowed;
}

@media (max-width: 650px) {
  .nv-tech-header { padding: 11px; margin-bottom: 12px; }
  .nv-tech-heading h3 { font-size: 14px; }
  .nv-tech-heading p { font-size: 10px; }
  .nv-tech-tabs { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; }
  .nv-tech-tab { justify-content:center; min-width:0; min-height:42px; padding:7px 4px; gap:4px; font-size:9px; text-align:center; white-space:normal; }
  .nv-tech-tab svg { width:13px; height:13px; flex:0 0 auto; }
  .nv-tech-content .card { padding:12px; }
  .nv-tech-content { overflow-wrap:anywhere; }
  .nv-tech-content table { display:block; overflow-x:auto; }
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

          {aba === "ordens" && <OrdensServico />}

          {aba === "tecnicos" && <Tecnicos /> }
        </div>
      </div>
    </>
  );
}
