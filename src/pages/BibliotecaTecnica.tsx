import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  BookOpen, CircuitBoard, Search, Star, Download, FileText,
  ShieldCheck, Bookmark, Upload, RefreshCw, Plus, X, FileUp
} from "lucide-react";
import { database } from "../lib/database";

type Categoria = "comandos" | "placas" | "inversores" | "normas" | "outros";

type Documento = {
  id: string;
  company_id: string;
  category: Categoria;
  manufacturer: string;
  model: string;
  title: string;
  version: string | null;
  source: string | null;
  file_name: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  created_at: string;
};

const BUCKET = "nivora-technical-library";
const categorias: Array<{ id: Categoria; titulo: string; Icone: typeof BookOpen }> = [
  { id: "comandos", titulo: "Comandos", Icone: BookOpen },
  { id: "placas", titulo: "Placas", Icone: CircuitBoard },
  { id: "inversores", titulo: "Inversores", Icone: Bookmark },
  { id: "normas", titulo: "Normas e procedimentos", Icone: ShieldCheck },
  { id: "outros", titulo: "Outros materiais", Icone: FileText }
];
const chaveFavoritos = "nivora_biblioteca_favoritos_v1";

function tamanhoArquivo(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function erroTexto(error: unknown) {
  return error && typeof error === "object" && "message" in error
    ? String((error as { message: unknown }).message)
    : String(error);
}

export default function BibliotecaTecnica() {
  const [companyId, setCompanyId] = useState("");
  const [usuarioId, setUsuarioId] = useState("");
  const [podeGerenciar, setPodeGerenciar] = useState(false);
  const [categoriaAtiva, setCategoriaAtiva] = useState<Categoria>("comandos");
  const [pesquisa, setPesquisa] = useState("");
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [favoritos, setFavoritos] = useState<string[]>(() => {
    try {
      const salvo = window.localStorage.getItem(chaveFavoritos);
      return salvo ? JSON.parse(salvo) as string[] : [];
    } catch { return []; }
  });
  const [somenteFavoritos, setSomenteFavoritos] = useState(false);
  const [mostrarCadastro, setMostrarCadastro] = useState(false);
  const [fabricante, setFabricante] = useState("");
  const [modelo, setModelo] = useState("");
  const [titulo, setTitulo] = useState("");
  const [versao, setVersao] = useState("");
  const [origem, setOrigem] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function carregarDocumentos(idEmpresa = companyId) {
    if (!database || !idEmpresa) return;
    const { data, error } = await database
      .from("technical_documents")
      .select("id, company_id, category, manufacturer, model, title, version, source, file_name, storage_path, mime_type, file_size, created_at")
      .eq("company_id", idEmpresa)
      .order("created_at", { ascending: false });
    if (error) throw error;
    setDocumentos((data || []) as Documento[]);
  }

  async function inicializar() {
    if (!database) {
      setErro("Banco de dados não configurado.");
      setCarregando(false);
      return;
    }
    try {
      const { data: { user }, error: erroUsuario } = await database.auth.getUser();
      if (erroUsuario) throw erroUsuario;
      if (!user) throw new Error("Usuário não autenticado.");
      setUsuarioId(user.id);

      const { data: membro, error: erroMembro } = await database
        .from("company_members")
        .select("company_id, role")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      if (erroMembro) throw erroMembro;
      if (!membro?.company_id) throw new Error("Nenhuma empresa vinculada a este usuário.");

      setCompanyId(membro.company_id);
      setPodeGerenciar(["administrator", "supervisor"].includes(membro.role));
      await carregarDocumentos(membro.company_id);
    } catch (error) {
      setErro(erroTexto(error));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => { void inicializar(); }, []);

  const documentosFiltrados = useMemo(() => {
    const termo = pesquisa.trim().toLocaleLowerCase("pt-BR");
    return documentos.filter(item => {
      if (item.category !== categoriaAtiva) return false;
      if (somenteFavoritos && !favoritos.includes(item.id)) return false;
      const campos = [item.title, item.manufacturer, item.model, item.version || "", item.file_name];
      return !termo || campos.join(" ").toLocaleLowerCase("pt-BR").includes(termo);
    });
  }, [documentos, categoriaAtiva, pesquisa, somenteFavoritos, favoritos]);

  function alternarFavorito(id: string) {
    setFavoritos(atual => {
      const novo = atual.includes(id) ? atual.filter(item => item !== id) : [...atual, id];
      try { window.localStorage.setItem(chaveFavoritos, JSON.stringify(novo)); } catch { /* sessão atual */ }
      return novo;
    });
  }

  function selecionarArquivo(event: ChangeEvent<HTMLInputElement>) {
    const selecionado = event.target.files?.[0] || null;
    if (!selecionado) { setArquivo(null); return; }
    if (selecionado.type !== "application/pdf" && !selecionado.name.toLowerCase().endsWith(".pdf")) {
      setErro("Envie somente arquivos PDF.");
      event.target.value = "";
      setArquivo(null);
      return;
    }
    if (selecionado.size > 20 * 1024 * 1024) {
      setErro("O arquivo ultrapassa o limite de 20 MB.");
      event.target.value = "";
      setArquivo(null);
      return;
    }
    setErro("");
    setArquivo(selecionado);
  }

  async function cadastrarDocumento(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!database || !companyId || !usuarioId || !arquivo) return;
    setEnviando(true);
    setErro("");
    setMensagem("");
    const nomeSeguro = arquivo.name.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]/g, "_");
    const caminho = `${companyId}/${Date.now()}_${nomeSeguro}`;
    try {
      const { error: erroUpload } = await database.storage.from(BUCKET)
        .upload(caminho, arquivo, { contentType: "application/pdf", upsert: false });
      if (erroUpload) throw erroUpload;

      const { error: erroCadastro } = await database.from("technical_documents").insert({
        company_id: companyId,
        category: categoriaAtiva,
        manufacturer: fabricante.trim(),
        model: modelo.trim(),
        title: titulo.trim(),
        version: versao.trim() || null,
        source: origem.trim() || null,
        file_name: arquivo.name,
        storage_path: caminho,
        mime_type: "application/pdf",
        file_size: arquivo.size,
        created_by: usuarioId
      });
      if (erroCadastro) {
        await database.storage.from(BUCKET).remove([caminho]);
        throw erroCadastro;
      }

      setFabricante(""); setModelo(""); setTitulo(""); setVersao(""); setOrigem(""); setArquivo(null);
      setMostrarCadastro(false);
      setMensagem("Documento cadastrado e armazenado com segurança.");
      await carregarDocumentos();
    } catch (error) {
      setErro(`Não foi possível cadastrar o documento: ${erroTexto(error)}`);
    } finally {
      setEnviando(false);
    }
  }

  async function abrirDocumento(item: Documento) {
    if (!database) return;
    setErro("");
    const { data, error } = await database.storage.from(BUCKET)
      .createSignedUrl(item.storage_path, 60);
    if (error || !data?.signedUrl) {
      setErro(error ? erroTexto(error) : "Não foi possível gerar o acesso ao arquivo.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  const categoria = categorias.find(item => item.id === categoriaAtiva)!;

  return (
    <main className="nv-library">
      <style>{`
        .nv-library{display:grid;gap:13px;color:#e8f3ff}
        .nv-library-hero{padding:17px;border:1px solid rgba(70,190,235,.2);border-radius:14px;background:radial-gradient(circle at 90% 10%,rgba(27,155,210,.15),transparent 38%),linear-gradient(125deg,#102b46,#0b1d30)}
        .nv-library-hero-line{display:flex;align-items:center;gap:10px}
        .nv-library-hero-icon{width:39px;height:39px;display:grid;place-items:center;border-radius:11px;background:rgba(52,174,224,.15);color:#65d7ff}
        .nv-library-hero small{color:#61d3fa;font-size:9px;font-weight:800;letter-spacing:1.4px}
        .nv-library-hero h2{margin:3px 0 0;font-size:17px}
        .nv-library-hero p{margin:9px 0 0;color:#9db5cb;font-size:11px;line-height:1.5}
        .nv-library-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}
        .nv-library-tab{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:40px;padding:8px 6px;border:1px solid rgba(116,166,205,.18);border-radius:9px;background:#0d2035;color:#a9bfd4;font-size:10px;font-weight:700;cursor:pointer}
        .nv-library-tab.active{border-color:rgba(69,194,238,.48);background:linear-gradient(125deg,#123c5b,#10263d);color:#72dcff}
        .nv-library-panel{padding:13px;border:1px solid rgba(116,166,205,.17);border-radius:12px;background:#0c1d30;display:grid;gap:11px}
        .nv-library-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
        .nv-library-panel h3{margin:0;font-size:13px}
        .nv-library-panel small{color:#829bb5;font-size:10px}
        .nv-library-search{display:flex;align-items:center;gap:8px;padding:10px 12px;border:1px solid rgba(116,166,205,.2);border-radius:9px;background:#091a2b}
        .nv-library-search input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#e8f3ff;font:inherit;font-size:12px}
        .nv-library-button{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 10px;border:1px solid rgba(116,166,205,.2);border-radius:8px;background:#10243a;color:#b8cde0;font-size:10px;font-weight:700;cursor:pointer}
        .nv-library-button.primary{border:0;background:linear-gradient(100deg,#64d8fa,#2aabe7);color:#061626}
        .nv-library-button.active{color:#ffd77b;border-color:rgba(255,215,123,.35)}
        .nv-library-doc{display:flex;align-items:center;gap:9px;padding:10px;border:1px solid rgba(116,166,205,.15);border-radius:9px;background:#0a1a2b}
        .nv-library-doc-info{min-width:0;flex:1}
        .nv-library-doc-info strong{display:block;font-size:11px;overflow-wrap:anywhere}
        .nv-library-doc-info small{display:block;margin-top:4px;color:#829bb5;font-size:9px;line-height:1.4}
        .nv-library-empty{padding:22px 14px;border:1px dashed rgba(116,166,205,.24);border-radius:11px;text-align:center;background:rgba(8,25,42,.45)}
        .nv-library-empty h4{margin:8px 0 5px;color:#e4f2ff;font-size:12px}
        .nv-library-empty p{max-width:440px;margin:0 auto;color:#829bb5;font-size:10px;line-height:1.5}
        .nv-library-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:12px;border:1px solid rgba(91,177,217,.2);border-radius:10px;background:#091a2b}
        .nv-library-field{display:grid;gap:4px;min-width:0}
        .nv-library-field.full{grid-column:1/-1}
        .nv-library-field label{color:#a9bfd4;font-size:10px;font-weight:700}
        .nv-library-field input,.nv-library-field select{box-sizing:border-box;width:100%;min-width:0;padding:9px;border:1px solid #29445f;border-radius:7px;background:#0d2034;color:#e8f3ff;font:inherit;font-size:11px}
        .nv-library-message{padding:9px 10px;border-radius:8px;font-size:10px;overflow-wrap:anywhere}
        .nv-library-error{border:1px solid rgba(255,130,145,.25);background:rgba(150,42,59,.12);color:#ffc1c9}
        .nv-library-success{border:1px solid rgba(72,210,165,.2);background:rgba(37,150,115,.1);color:#a8f0d7}
        .nv-library-safety{display:flex;gap:8px;padding:10px;border:1px solid rgba(89,177,217,.15);border-radius:9px;background:rgba(24,91,132,.08);color:#91b2ca;font-size:9px;line-height:1.5}
        @media(max-width:620px){.nv-library-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.nv-library-tab:last-child{grid-column:1/-1}.nv-library-form{grid-template-columns:1fr}.nv-library-field.full{grid-column:auto}.nv-library-hero{padding:13px}.nv-library-doc{gap:7px}.nv-library-doc .nv-library-button{padding:7px}}
      `}</style>

      <section className="nv-library-hero">
        <div className="nv-library-hero-line">
          <span className="nv-library-hero-icon"><BookOpen size={21} /></span>
          <div><small>DOCUMENTAÇÃO DA EMPRESA</small><h2>NIVORA Biblioteca Técnica</h2></div>
        </div>
        <p>Manuais e referências organizados por categoria, fabricante e modelo, em um espaço separado para cada empresa.</p>
      </section>

      <div className="nv-library-tabs">
        {categorias.map(item => {
          const Icone = item.Icone;
          return <button key={item.id} type="button" className={`nv-library-tab ${categoriaAtiva === item.id ? "active" : ""}`}
            onClick={() => { setCategoriaAtiva(item.id); setSomenteFavoritos(false); }}>
            <Icone size={14} />{item.titulo}
          </button>;
        })}
      </div>

      <section className="nv-library-panel">
        <div className="nv-library-panel-head">
          <div><h3>{categoria.titulo}</h3><small>{documentosFiltrados.length} documento(s) encontrado(s)</small></div>
          {podeGerenciar && <button type="button" className="nv-library-button primary"
            onClick={() => setMostrarCadastro(value => !value)}>
            {mostrarCadastro ? <X size={14} /> : <Plus size={14} />}
            {mostrarCadastro ? "Fechar" : "Adicionar PDF"}
          </button>}
        </div>

        {erro && <div className="nv-library-message nv-library-error">{erro}</div>}
        {mensagem && <div className="nv-library-message nv-library-success">{mensagem}</div>}

        {mostrarCadastro && podeGerenciar && (
          <form className="nv-library-form" onSubmit={event => void cadastrarDocumento(event)}>
            <div className="nv-library-field"><label>Categoria</label>
              <select value={categoriaAtiva} onChange={event => setCategoriaAtiva(event.target.value as Categoria)}>
                {categorias.map(item => <option key={item.id} value={item.id}>{item.titulo}</option>)}
              </select>
            </div>
            <div className="nv-library-field"><label>Fabricante</label>
              <input value={fabricante} onChange={event => setFabricante(event.target.value)} placeholder="Ex.: WEG, JR, WT..." required />
            </div>
            <div className="nv-library-field"><label>Modelo / sistema</label>
              <input value={modelo} onChange={event => setModelo(event.target.value)} placeholder="Modelo do equipamento" />
            </div>
            <div className="nv-library-field"><label>Versão</label>
              <input value={versao} onChange={event => setVersao(event.target.value)} placeholder="Versão do manual (opcional)" />
            </div>
            <div className="nv-library-field full"><label>Título do documento</label>
              <input value={titulo} onChange={event => setTitulo(event.target.value)} placeholder="Ex.: Manual técnico da central..." required />
            </div>
            <div className="nv-library-field full"><label>Origem / referência</label>
              <input value={origem} onChange={event => setOrigem(event.target.value)} placeholder="Fabricante, site oficial ou referência do documento" />
            </div>
            <div className="nv-library-field full"><label>Arquivo PDF (máximo 20 MB)</label>
              <input type="file" accept="application/pdf,.pdf" onChange={selecionarArquivo} required />
              {arquivo && <small>{arquivo.name} · {tamanhoArquivo(arquivo.size)}</small>}
            </div>
            <div className="nv-library-field full" style={{display:"flex",flexDirection:"row",justifyContent:"flex-end",gap:8}}>
              <button type="button" className="nv-library-button" onClick={() => setMostrarCadastro(false)}>Cancelar</button>
              <button type="submit" className="nv-library-button primary" disabled={enviando || !arquivo}>
                {enviando ? <RefreshCw size={14} /> : <Upload size={14} />}
                {enviando ? "Enviando..." : "Salvar documento"}
              </button>
            </div>
          </form>
        )}

        <label className="nv-library-search">
          <Search size={16} color="#66c9ed" />
          <input value={pesquisa} onChange={event => setPesquisa(event.target.value)}
            placeholder="Pesquisar por título, fabricante, modelo ou versão..." />
        </label>

        <div style={{display:"flex",justifyContent:"flex-end"}}>
          <button type="button" className={`nv-library-button ${somenteFavoritos ? "active" : ""}`}
            onClick={() => setSomenteFavoritos(value => !value)}>
            <Star size={13} fill={somenteFavoritos ? "currentColor" : "none"} />
            {somenteFavoritos ? "Mostrar todos" : "Favoritos"}
          </button>
        </div>

        {carregando ? <div className="nv-library-empty"><RefreshCw size={20} /><p>Carregando documentos...</p></div>
          : documentosFiltrados.length === 0 ? (
            <div className="nv-library-empty">
              <FileUp size={25} color="#65c8ed" />
              <h4>{somenteFavoritos ? "Nenhum favorito nesta categoria" : "Nenhum documento cadastrado"}</h4>
              <p>{podeGerenciar ? "Use “Adicionar PDF” para incluir o primeiro manual. Confira fabricante, modelo e versão antes de publicar." : "Ainda não há documentos disponíveis nesta categoria para sua empresa."}</p>
            </div>
          ) : documentosFiltrados.map(item => (
            <article className="nv-library-doc" key={item.id}>
              <FileText size={20} color="#68d2f4" />
              <div className="nv-library-doc-info">
                <strong>{item.title}</strong>
                <small>{[item.manufacturer,item.model,item.version ? `Versão ${item.version}` : "",tamanhoArquivo(item.file_size),new Date(item.created_at).toLocaleDateString("pt-BR")].filter(Boolean).join(" · ")}</small>
              </div>
              <button type="button" className="nv-library-button" onClick={() => alternarFavorito(item.id)} aria-label="Alternar favorito">
                <Star size={14} fill={favoritos.includes(item.id) ? "currentColor" : "none"} />
              </button>
              <button type="button" className="nv-library-button" onClick={() => void abrirDocumento(item)} aria-label="Abrir PDF">
                <Download size={14} />
              </button>
            </article>
          ))}
      </section>

      <div className="nv-library-safety">
        <ShieldCheck size={15} style={{flexShrink:0,color:"#67ccef"}} />
        <span>Consulte sempre a documentação oficial e confirme fabricante, modelo e versão. A biblioteca é material de referência e não substitui capacitação, procedimentos oficiais ou orientação técnica autorizada.</span>
      </div>
    </main>
  );
}
