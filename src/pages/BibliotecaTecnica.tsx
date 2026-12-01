import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  BookOpen, CircuitBoard, Search, Star, Download, FileText,
  ShieldCheck, ChevronDown, Bookmark
} from "lucide-react";

type Categoria = "comandos" | "placas" | "inversores";

type Manual = {
  id: string;
  categoria: Categoria;
  fabricante: string;
  modelo: string;
  titulo: string;
  arquivoUrl: string | null;
  origem: string;
};

const categorias: Array<{
  id: Categoria;
  titulo: string;
  descricao: string;
  fabricantes: string[];
  Icone: typeof BookOpen;
}> = [
  {
    id: "comandos",
    titulo: "Comandos de elevadores",
    descricao: "Documentação de sistemas e centrais de comando.",
    fabricantes: ["JR", "WT", "Vertical", "Scan Chip", "Outros fabricantes"]
    ,Icone: BookOpen
  },
  {
    id: "placas",
    titulo: "Placas de comando",
    descricao: "Referências e documentos específicos de placas eletrônicas.",
    fabricantes: ["JR", "WT", "Vertical", "Scan Chip", "Outros fabricantes"]
    ,Icone: CircuitBoard
  },
  {
    id: "inversores",
    titulo: "Inversores de frequência",
    descricao: "Biblioteca separada para documentação de inversores.",
    fabricantes: ["WEG", "Yaskawa", "Schindler", "Otis", "Outros fabricantes"]
    ,Icone: Bookmark
  }
];

// A biblioteca só exibe documentos adicionados com origem e autorização verificadas.
const manuais: Manual[] = [];

const chaveFavoritos = "nivora_biblioteca_favoritos_v1";

export default function BibliotecaTecnica() {
  const [categoriaAtiva, setCategoriaAtiva] = useState<Categoria>("comandos");
  const [pesquisas, setPesquisas] = useState<Record<Categoria, string>>({
    comandos: "", placas: "", inversores: ""
  });
  const [somenteFavoritos, setSomenteFavoritos] = useState(false);
  const [favoritos, setFavoritos] = useState<string[]>(() => {
    try {
      const salvo = window.localStorage.getItem(chaveFavoritos);
      return salvo ? JSON.parse(salvo) as string[] : [];
    } catch {
      return [];
    }
  });

  const categoria = categorias.find(item => item.id === categoriaAtiva)!;
  const documentos = useMemo(() => {
    const termo = pesquisas[categoriaAtiva].trim().toLocaleLowerCase("pt-BR");
    return manuais.filter(item => {
      if (item.categoria !== categoriaAtiva) return false;
      if (somenteFavoritos && !favoritos.includes(item.id)) return false;
      return !termo || [item.fabricante, item.modelo, item.titulo]
        .join(" ").toLocaleLowerCase("pt-BR").includes(termo);
    });
  }, [categoriaAtiva, pesquisas, somenteFavoritos, favoritos]);

  function alternarFavorito(id: string) {
    setFavoritos(atual => {
      const novo = atual.includes(id)
        ? atual.filter(item => item !== id)
        : [...atual, id];
      try {
        window.localStorage.setItem(chaveFavoritos, JSON.stringify(novo));
      } catch {
        // A lista continua disponível durante esta sessão.
      }
      return novo;
    });
  }

  return (
    <main style={{ color: "#e8f3ff", display: "grid", gap: 18 }}>
      <style>{`
        .nv-library-tabs {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
        .nv-library-tab {display:flex;align-items:center;gap:10px;min-width:0;padding:14px;border:1px solid rgba(116,166,205,.18);border-radius:13px;background:#0d2035;color:#a9bfd4;text-align:left;cursor:pointer}
        .nv-library-tab.active {border-color:rgba(69,194,238,.48);background:linear-gradient(125deg,#123c5b,#10263d);color:#72dcff}
        .nv-library-search {display:flex;align-items:center;gap:9px;padding:12px 14px;border:1px solid rgba(116,166,205,.2);border-radius:11px;background:#091a2b}
        .nv-library-search input {width:100%;min-width:0;border:0;outline:0;background:transparent;color:#e8f3ff;font:inherit;font-size:13px}
        .nv-library-filter {display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
        .nv-library-fav {display:inline-flex;align-items:center;gap:7px;padding:9px 11px;border:1px solid rgba(116,166,205,.2);border-radius:9px;background:#10243a;color:#b8cde0;cursor:pointer;font-size:11px}
        .nv-library-fav.active {color:#ffd77b;border-color:rgba(255,215,123,.35);background:rgba(176,128,35,.12)}
        .nv-library-empty {padding:28px 18px;border:1px dashed rgba(116,166,205,.24);border-radius:13px;text-align:center;background:rgba(8,25,42,.45)}
        @media(max-width:650px){.nv-library-tabs{grid-template-columns:1fr}.nv-library-tab{padding:12px}}
      `}</style>

      <section style={{
        padding: "22px",
        border: "1px solid rgba(70,190,235,.22)",
        borderRadius: 17,
        background: "radial-gradient(circle at 90% 10%,rgba(27,155,210,.16),transparent 38%),linear-gradient(125deg,#102b46,#0b1d30)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <span style={{ width: 43, height: 43, display: "grid", placeItems: "center", borderRadius: 12, background: "rgba(52,174,224,.15)", color: "#65d7ff" }}>
            <BookOpen size={22} />
          </span>
          <div>
            <span style={{ color: "#61d3fa", fontSize: 9, fontWeight: 800, letterSpacing: 1.6 }}>CENTRAL DE DOCUMENTAÇÃO</span>
            <h2 style={{ margin: "4px 0 0", fontSize: 20 }}>NIVORA Biblioteca Técnica</h2>
          </div>
        </div>
        <p style={{ color: "#9db5cb", fontSize: 12, lineHeight: 1.65, margin: "13px 0 0" }}>
          Consulte documentos técnicos organizados por categoria, fabricante e modelo. Os favoritos ficam salvos neste dispositivo.
        </p>
      </section>

      <div className="nv-library-tabs">
        {categorias.map(item => {
          const Icone = item.Icone;
          return (
            <button key={item.id} type="button"
              className={`nv-library-tab ${categoriaAtiva === item.id ? "active" : ""}`}
              onClick={() => { setCategoriaAtiva(item.id); setSomenteFavoritos(false); }}>
              <Icone size={19} />
              <span style={{ minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 12 }}>{item.titulo}</strong>
                <small style={{ display: "block", marginTop: 4, color: "#829bb5", fontSize: 10 }}>{item.descricao}</small>
              </span>
              <ChevronDown size={15} style={{ marginLeft: "auto", transform: "rotate(-90deg)" }} />
            </button>
          );
        })}
      </div>

      <section style={{ padding: 18, borderRadius: 15, border: "1px solid rgba(116,166,205,.17)", background: "#0c1d30", display: "grid", gap: 14 }}>
        <div className="nv-library-filter">
          <div>
            <h3 style={{ margin: 0, fontSize: 15 }}>{categoria.titulo}</h3>
            <p style={{ margin: "5px 0 0", color: "#829bb5", fontSize: 10 }}>Pesquisa exclusiva desta categoria</p>
          </div>
          <button type="button" className={`nv-library-fav ${somenteFavoritos ? "active" : ""}`}
            onClick={() => setSomenteFavoritos(value => !value)}>
            <Star size={14} fill={somenteFavoritos ? "currentColor" : "none"} />
            {somenteFavoritos ? "Ver todos" : "Meus favoritos"}
          </button>
        </div>

        <label className="nv-library-search">
          <Search size={17} color="#66c9ed" />
          <input value={pesquisas[categoriaAtiva]}
            onChange={event => setPesquisas(atual => ({ ...atual, [categoriaAtiva]: event.target.value }))}
            placeholder={`Pesquisar em ${categoria.titulo.toLocaleLowerCase("pt-BR")}...`} />
        </label>

        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
          {categoria.fabricantes.map(fabricante => (
            <span key={fabricante} style={{ padding: "6px 9px", border: "1px solid rgba(116,166,205,.16)", borderRadius: 20, color: "#9bb4ca", fontSize: 10 }}>
              {fabricante}
            </span>
          ))}
        </div>

        {documentos.length === 0 ? (
          <div className="nv-library-empty">
            <FileText size={27} color="#65c8ed" />
            <h4 style={{ margin: "10px 0 6px", color: "#e4f2ff", fontSize: 13 }}>
              {somenteFavoritos ? "Nenhum favorito nesta categoria" : "Documentos ainda não cadastrados"}
            </h4>
            <p style={{ maxWidth: 440, margin: "0 auto", color: "#829bb5", fontSize: 11, lineHeight: 1.6 }}>
              A estrutura está pronta. Os manuais serão adicionados após conferência do fabricante, modelo, versão e autorização de distribuição. Nenhum arquivo foi inventado ou associado a um equipamento incorreto.
            </p>
          </div>
        ) : documentos.map(item => (
          <article key={item.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: 13, border: "1px solid rgba(116,166,205,.15)", borderRadius: 11, background: "#0a1a2b" }}>
            <FileText color="#68d2f4" size={21} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <strong style={{ display: "block", fontSize: 12 }}>{item.titulo}</strong>
              <small style={{ color: "#829bb5", fontSize: 10 }}>{item.fabricante} · {item.modelo} · {item.origem}</small>
            </div>
            <button type="button" className="nv-library-fav" onClick={() => alternarFavorito(item.id)} aria-label="Alternar favorito">
              <Star size={15} fill={favoritos.includes(item.id) ? "currentColor" : "none"} />
            </button>
            {item.arquivoUrl ? (
              <a href={item.arquivoUrl} target="_blank" rel="noreferrer" download
                style={{ ...botaoLink, textDecoration: "none" }}>
                <Download size={15} /> Baixar
              </a>
            ) : <span style={{ color: "#829bb5", fontSize: 10 }}>Sem arquivo</span>}
          </article>
        ))}
      </section>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: 13, borderRadius: 11, border: "1px solid rgba(89,177,217,.17)", background: "rgba(24,91,132,.1)", color: "#91b2ca", fontSize: 10, lineHeight: 1.6 }}>
        <ShieldCheck size={16} style={{ flexShrink: 0, color: "#67ccef" }} />
        <span>Material de referência. A consulta não substitui treinamento, procedimentos oficiais, análise de risco nem orientação do fabricante. Intervenções em elevadores e equipamentos elétricos devem ser realizadas somente por profissionais habilitados e autorizados.</span>
      </div>
    </main>
  );
}

const botaoLink: CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 10px",
  borderRadius: 8, background: "#12608b", color: "#fff", fontSize: 10, fontWeight: 700
};
