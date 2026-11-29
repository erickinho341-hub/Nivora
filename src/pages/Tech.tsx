
import { useState } from "react";
import {
  Wrench,
  CalendarDays,
  ClipboardList
} from "lucide-react";

import Tecnicos from "./Tecnicos";
import Planejamento from "./Planejamento";
import OrdensServico from "./OrdensServico";

type Aba = "tecnicos" | "planejamento" | "ordens";

export default function Tech() {
  const [aba, setAba] = useState<Aba>("tecnicos");

  return (
    <div className="module-page">
      <div className="card">
        <h3>NIVORA TECH</h3>
        <p>Gestão de profissionais, planejamento e ordens de serviço.</p>

        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            marginTop: 16
          }}
        >
          <button
            type="button"
            className={aba === "tecnicos" ? "primary" : "nav-button"}
            onClick={() => setAba("tecnicos")}
          >
            <Wrench size={18} />
            Gestão de técnicos
          </button>

          <button
            type="button"
            className={aba === "planejamento" ? "primary" : "nav-button"}
            onClick={() => setAba("planejamento")}
          >
            <CalendarDays size={18} />
            Planejamento mensal
          </button>

          <button
            type="button"
            className={aba === "ordens" ? "primary" : "nav-button"}
            onClick={() => setAba("ordens")}
          >
            <ClipboardList size={18} />
            Ordens de serviço
          </button>
        </div>
      </div>

      {aba === "tecnicos" && <Tecnicos />}

      {aba === "planejamento" && <Planejamento />}

      {aba === "ordens" && <OrdensServico />}
    </div>
  );
}
