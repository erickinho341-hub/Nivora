import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { UserRound, Save, X, Lock, Mail } from "lucide-react";
import { database } from "../lib/database";

type Role = "administrator" | "supervisor" | "technician" | "client" | "platform_admin";

export default function PerfilUsuario({ session, role, companyId, onClose }: {
  session: Session;
  role: Role;
  companyId?: string | null;
  onClose: () => void;
}) {
  const meta = session.user.user_metadata || {};
  const [nome,setNome]=useState(String(meta.full_name || meta.name || ""));
  const [telefone,setTelefone]=useState(String(meta.phone || ""));
  const [carregando,setCarregando]=useState(false);
  const [erro,setErro]=useState("");
  const [mensagem,setMensagem]=useState("");

  useEffect(() => {
    let ativo=true;
    async function carregar() {
      if(!database) return;
      try {
        if(role==="technician" && companyId) {
          const {data,error}=await database.from("technicians").select("name, phone").eq("user_id",session.user.id).eq("company_id",companyId).maybeSingle();
          if(error) throw error;
          if(ativo && data){setNome(data.name || "");setTelefone(data.phone || "");}
        } else if(role==="client") {
          const {data,error}=await database.from("clients").select("name, phone").eq("user_id",session.user.id).maybeSingle();
          if(error) throw error;
          if(ativo && data){setNome(data.name || "");setTelefone(data.phone || "");}
        }
      } catch(e) { if(ativo) setErro(e instanceof Error?e.message:"Não foi possível carregar o perfil."); }
    }
    void carregar();
    return ()=>{ativo=false;};
  },[role,companyId,session.user.id]);

  async function salvar(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!database || !nome.trim()) {setErro("Informe seu nome completo.");return;}
    setCarregando(true);setErro("");setMensagem("");
    try {
      const {error:authError}=await database.auth.updateUser({data:{full_name:nome.trim(),name:nome.trim(),phone:telefone.trim()}});
      if(authError) throw authError;
      if(role==="technician" && companyId) {
        const {error}=await database.from("technicians").update({name:nome.trim(),phone:telefone.trim()||null}).eq("user_id",session.user.id).eq("company_id",companyId);
        if(error) throw error;
      } else if(role==="client") {
        const {error}=await database.from("clients").update({name:nome.trim(),phone:telefone.trim()||null}).eq("user_id",session.user.id);
        if(error) throw error;
      }
      setMensagem("Perfil atualizado. Algumas alterações podem aparecer após atualizar a página.");
    } catch(e) {setErro(e instanceof Error?e.message:"Não foi possível salvar o perfil.");}
    finally {setCarregando(false);}
  }

  return <div className="nv-profile-overlay" role="dialog" aria-modal="true" aria-label="Meu perfil">
    <style>{`
      .nv-profile-overlay{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px;background:rgba(2,9,18,.78);backdrop-filter:blur(7px)}
      .nv-profile-dialog{width:min(100%,480px);max-height:90vh;overflow:auto;padding:18px;border:1px solid #29445f;border-radius:16px;background:#0b1d30;color:#e8f3ff;box-shadow:0 20px 70px #0009}
      .nv-profile-dialog header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:15px}
      .nv-profile-dialog h2{margin:0;font-size:17px}.nv-profile-dialog p{color:#8fa9c2;font-size:11px}
      .nv-profile-dialog label{display:block;margin:12px 0 5px;color:#adc4d9;font-size:11px;font-weight:700}
      .nv-profile-dialog input{box-sizing:border-box;width:100%;padding:11px;border:1px solid #29445f;border-radius:8px;background:#091a2b;color:#e8f3ff}
      .nv-profile-dialog button{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:9px 12px;border:1px solid #29445f;border-radius:8px;background:#10243a;color:#c7dced;font-size:11px;cursor:pointer}
      .nv-profile-dialog button.primary{border:0;background:linear-gradient(100deg,#64d8fa,#2aabe7);color:#061626;font-weight:800}
      .nv-profile-dialog .nv-profile-feedback{margin:10px 0;padding:9px;border-radius:8px;font-size:11px;background:#102a43;color:#9edfff}
    `}</style>
    <form className="nv-profile-dialog" onSubmit={salvar}>
      <header><div><h2><UserRound size={18} style={{verticalAlign:"middle",marginRight:7}}/>Meu perfil</h2><p>Atualize suas informações de acesso.</p></div><button type="button" onClick={onClose} aria-label="Fechar"><X size={17}/></button></header>
      <label>Nome completo</label><input value={nome} onChange={e=>setNome(e.target.value)} required maxLength={150}/>
      <label>Telefone / WhatsApp</label><input value={telefone} onChange={e=>setTelefone(e.target.value)} placeholder="DDD + número"/>
      <label>E-mail da conta</label><div style={{display:"flex",alignItems:"center",gap:8,padding:"10px",border:"1px solid #203b55",borderRadius:8,color:"#9bb3ca",fontSize:12}}><Mail size={15}/>{session.user.email}</div>
      <p><Lock size={12} style={{verticalAlign:"middle",marginRight:5}}/>A alteração de senha fica no fluxo de segurança da conta.</p>
      {erro&&<div className="nv-profile-feedback" style={{color:"#ffc1c9"}}>{erro}</div>}
      {mensagem&&<div className="nv-profile-feedback">{mensagem}</div>}
      <div style={{display:"flex",justifyContent:"flex-end",gap:8,marginTop:16}}><button type="button" onClick={onClose}>Fechar</button><button className="primary" type="submit" disabled={carregando}><Save size={14}/>{carregando?"Salvando...":"Salvar perfil"}</button></div>
    </form>
  </div>;
}
