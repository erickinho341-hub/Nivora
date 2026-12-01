import { useEffect, useState, type ChangeEvent } from "react";
import { ImagePlus, Save, Palette } from "lucide-react";
import { database } from "../lib/database";

export default function IdentidadeEmpresa({companyId}:{companyId:string}) {
  const [nome,setNome]=useState("");
  const [logo,setLogo]=useState("");
  const [cor,setCor]=useState("#167fbd");
  const [arquivo,setArquivo]=useState<File|null>(null);
  const [salvando,setSalvando]=useState(false);
  const [erro,setErro]=useState("");
  const [ok,setOk]=useState("");
  useEffect(()=>{let ativo=true;(async()=>{if(!database)return;const {data,error}=await database.from("companies").select("name,logo_url,brand_color").eq("id",companyId).maybeSingle();if(error){if(ativo)setErro(error.message);return;}if(ativo&&data){setNome(data.name||"");setLogo(data.logo_url||"");setCor(data.brand_color||"#167fbd");}})();return()=>{ativo=false;};},[companyId]);
  function escolher(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0]||null;if(f&&(f.size>4*1024*1024||!["image/png","image/jpeg","image/webp"].includes(f.type))){setErro("Use JPG, PNG ou WEBP de até 4 MB.");e.target.value="";return;}setArquivo(f);setErro("");}
  async function salvar(){if(!database)return;setSalvando(true);setErro("");setOk("");try{let url=logo;if(arquivo){const ext=arquivo.name.split(".").pop()?.toLowerCase()||"png";const path=`${companyId}/logo_${Date.now()}.${ext}`;const {error:up}=await database.storage.from("nivora-company-branding").upload(path,arquivo,{upsert:true,contentType:arquivo.type});if(up)throw up;const {data}=database.storage.from("nivora-company-branding").getPublicUrl(path);url=data.publicUrl;}const {error}=await database.from("companies").update({logo_url:url||null,brand_color:cor}).eq("id",companyId);if(error)throw error;setLogo(url);setArquivo(null);setOk("Identidade visual atualizada.");}catch(e){setErro(e instanceof Error?e.message:"Não foi possível salvar a identidade visual.");}finally{setSalvando(false);}}
  return <section style={{padding:14,border:"1px solid rgba(116,166,205,.17)",borderRadius:12,background:"#0c1d30",color:"#e8f3ff",display:"grid",gap:10}}>
    <div><strong style={{display:"flex",alignItems:"center",gap:7,fontSize:13}}><Palette size={16}/>Identidade visual da empresa</strong><small style={{color:"#8fa9c2"}}>Adicione o logotipo e a cor principal que identificam sua empresa no NIVORA.</small></div>
    <div style={{display:"flex",alignItems:"center",gap:12}}>{logo?<img src={logo} alt="Logo da empresa" style={{width:58,height:58,objectFit:"contain",borderRadius:10,background:"#091a2b",padding:5}}/>:<div style={{width:58,height:58,borderRadius:10,display:"grid",placeItems:"center",background:"#102a43"}}><ImagePlus/></div>}<label style={{fontSize:11,color:"#b8cde0"}}>Logo da empresa<input type="file" accept="image/png,image/jpeg,image/webp" onChange={escolher} style={{display:"block",marginTop:6,maxWidth:"100%"}}/></label></div>
    <label style={{display:"flex",alignItems:"center",gap:9,fontSize:11,color:"#b8cde0"}}>Cor principal <input type="color" value={cor} onChange={e=>setCor(e.target.value)} style={{width:44,height:32,padding:2,background:"#091a2b",border:"1px solid #29445f",borderRadius:6}}/><span>{cor}</span></label>
    {erro&&<small style={{color:"#ffb4c0"}}>{erro}</small>}{ok&&<small style={{color:"#9ce9c9"}}>{ok}</small>}
    <button type="button" onClick={()=>void salvar()} disabled={salvando} style={{justifySelf:"start",display:"inline-flex",alignItems:"center",gap:7,padding:"9px 12px",border:0,borderRadius:8,background:"linear-gradient(100deg,#64d8fa,#2aabe7)",color:"#061626",fontWeight:800,fontSize:11}}><Save size={14}/>{salvando?"Salvando...":"Salvar identidade visual"}</button>
    {nome&&<small style={{color:"#7894ad"}}>Empresa: {nome}</small>}
  </section>;
}
