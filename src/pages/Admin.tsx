
import {
  Building2,
  Users,
  ShieldCheck,
  PlusCircle
} from "lucide-react";

export default function Admin() {
  return (
    <section className="module-page">
      <ShieldCheck size={38} />

      <h2>NIVORA ADMIN</h2>

      <p>
        Administração geral da plataforma NIVORA.
      </p>

      <div className="card">
        <Building2 size={28} />

        <h3>Gestão de empresas</h3>

        <p>
          Cadastre e gerencie as empresas autorizadas
          a utilizar o NIVORA.
        </p>

        <button className="primary" disabled>
          <PlusCircle size={18} />
          Cadastrar empresa
        </button>

        <small>
          Cadastro será liberado após a configuração
          das permissões do administrador geral.
        </small>
      </div>

      <div className="card">
        <Users size={28} />

        <h3>Empresas cadastradas</h3>

        <p>
          Ainda não existem empresas cadastradas.
        </p>
      </div>
    </section>
  );
}
