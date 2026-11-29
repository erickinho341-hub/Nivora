
import { useState } from "react";
import { Wrench, CalendarDays } from "lucide-react";
import Tecnicos from "./Tecnicos";
import Planejamento from "./Planejamento";

export default function Tech() {
  const [aba, setAba] = useState<"tecnicos" | "planejamento">("tecnicos");

  return (
    <div className="module-page">
      <div className="card">
        <h3>NIVORA TECH</h3>
        <p>Gestão de profissionais e planejamento de manutenções.</p>

        <div style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          marginTop: 16
        }}>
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
        </div>
      </div>

      {aba === "tecnicos" ? <Tecnicos /> : <Planejamento />}
    </div>
  );
}
