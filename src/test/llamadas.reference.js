// Copia LITERAL de las funciones de cálculo de ftr-llamadas (index.html, commit e4d1ad9, 13 dic 2026).
// Solo se usa en test/ventas.test.js para comprobar que ventas/logica.js da exactamente las mismas cifras.
// No editar: si ftr-llamadas cambia, se vuelve a copiar.
/* eslint-disable */
export function crearOriginal(S, HOY) {
  const document = { querySelector: () => null, querySelectorAll: () => [] };
  const hoy = () => HOY;
const mesDe = d => (d||"").slice(0,7);
const mesActual = () => hoy().slice(0,7);
const eur = n => (Math.round((+n||0)*100)/100).toLocaleString("es-ES",{maximumFractionDigits:2})+" €";
const pct = (a,b) => b ? (a/b*100).toLocaleString("es-ES",{maximumFractionDigits:1})+" %" : "—";
const pctNum = (a,b) => b ? Math.round(a/b*1000)/10 : 0;
const fmtF = d => d ? new Date(d+"T12:00:00").toLocaleDateString("es-ES",{weekday:"short",day:"numeric",month:"short"}) : "sin fecha";
const NOMBRE_MES = m => { const [y,mm]=m.split("-"); return new Date(+y,+mm-1,1).toLocaleDateString("es-ES",{month:"long",year:"numeric"}); };
const lmActivos = () => S.lms.filter(x=>x.activo).map(x=>x.nombre);
const tipoWA = w => w.tipo || "inbound";
/* --- Semanas (lunes a domingo) --- */
const sumaDias = (d,n) => { const x=new Date(d+"T12:00:00"); x.setDate(x.getDate()+n); return x.toLocaleDateString("sv-SE"); };
const lunesDe = d => sumaDias(d, -((new Date(d+"T12:00:00").getDay()+6)%7));
const diasDesde = f => f ? Math.round((new Date(hoy()+"T12:00:00")-new Date(f+"T12:00:00"))/864e5) : 0;
// Semanas como las cuenta la academia: lunes a domingo, pero cortadas al cambiar de mes (p. ej. 1–6 dic)
const finMes = d => { const x=new Date(d.slice(0,7)+"-01T12:00:00"); x.setMonth(x.getMonth()+1); x.setDate(0); return x.toLocaleDateString("sv-SE"); };
const inicioSemana = d => { const l=lunesDe(d), m=d.slice(0,7)+"-01"; return l<m?m:l; };
const finSemana = d => { const s=sumaDias(lunesDe(d),6), f=finMes(d); return s<f?s:f; };
const NOMBRE_SEMANA = l => { const f=finSemana(l), o={day:"numeric",month:"short"};
  return `${new Date(l+"T12:00:00").toLocaleDateString("es-ES",o)} – ${new Date(f+"T12:00:00").toLocaleDateString("es-ES",o)} ${f.slice(0,4)}`; };
function semanas(n=30){ const out=[]; let d=inicioSemana(hoy()); for(let i=0;i<n;i++){ out.push(d); d=inicioSemana(sumaDias(d,-1)); } return out; }
/* --- Leads de WhatsApp (una fila por persona; las filas antiguas sin nombre son contadores +1) --- */
const esLeadWA = w => tipoWA(w)==="inbound" && !!w.nombre;
const telKey = s => String(s||"").replace(/\D/g,"").slice(-9);
const DIAS_ACTIVO = 14; // pasados estos días sin agendar, el lead pasa a "Recontactar"
function etapaWA(w){
  if(w.llamada_id) return "Agendó";
  if(w.descartado) return "Descartado";
  if(w.fecha_enlace) return "Enlace enviado";
  if(w.fecha_propuesta) return "Llamada propuesta";
  return "Nuevo";
}
const ETAPA_COL = {"Nuevo":"#6b7785","Llamada propuesta":"#3d5a80","Enlace enviado":"#e8734a","Agendó":"#1f8a5b","Descartado":"#444444"};
const CATS = ["No cerrado","No show","Inbound sin llamada","Frío","Descartado"];
const CAT_INFO = {"No cerrado":{c:"#c0392b",d:"Tuvieron llamada y no cerraron"},"No show":{c:"#b7791f",d:"Reservaron y no se presentaron o cancelaron"},
  "Inbound sin llamada":{c:"#2a78d6",d:"Mostraron interés y no llegaron a llamada"},"Frío":{c:"#6b7785",d:"Lead magnet o bienvenida sin llamada"},"Descartado":{c:"#444",d:"No cualifican"}};
function toast(msg, undo){
  document.querySelectorAll(".toast").forEach(t=>t.remove());
  const t=document.createElement("div"); t.className="toast"; t.innerHTML=esc(msg);
  if(undo){ const b=document.createElement("button"); b.textContent="Deshacer"; b.onclick=async()=>{t.remove(); await undo();}; t.appendChild(b); }
  document.body.appendChild(t); setTimeout(()=>t.remove(), undo?6000:2500);
}
async function safe(fn){ try{ await fn(); } catch(e){ console.error(e); alert("No se ha podido guardar: "+(e.message||e)+"\n\nRevisa tu conexión y vuelve a intentarlo."); } }

function mesesDisponibles(){
  const set=new Set([mesActual()]);
  S.llamadas.forEach(c=>{ set.add(mesDe(c.fecha_agendada)); if(c.fecha_llamada) set.add(mesDe(c.fecha_llamada)); if(c.fecha_cierre) set.add(mesDe(c.fecha_cierre)); });
  S.wa.forEach(w=>set.add(mesDe(w.fecha))); S.meses.forEach(m=>set.add(m.mes));
  return [...set].filter(Boolean).sort().reverse();
}
function trimestres(){
  const set=new Set(mesesDisponibles().map(m=>{const [y,mm]=m.split("-"); return y+"-T"+Math.ceil(+mm/3);}));
  return [...set].sort().reverse();
}
function mesesDelPeriodo(){
  const {tipo,valor}=S.periodo;
  if(tipo==="mes") return [valor];
  const [y,t]=valor.split("-T"); const q=+t;
  return [1,2,3].map(i=>`${y}-${String((q-1)*3+i).padStart(2,"0")}`);
}
// Periodo como rango de fechas {desde, hasta, meses}. "meses" = meses completos (para los datos manuales de Instagram).
const rangoMeses = ms => ({desde:ms[0]+"-01", hasta:ms[ms.length-1]+"-31", meses:ms});
function rangoPeriodo(){
  if(S.periodo.tipo==="semana") return {desde:S.periodo.valor, hasta:finSemana(S.periodo.valor), meses:[]};
  return rangoMeses(mesesDelPeriodo());
}

/* =================== MÉTRICAS =================== */
// Cada cifra cuenta lo que pasó en el periodo: inbound = día que escribió, propuesta/enlace = día que lo enviaste,
// agendada = día que reservó, realizada/no show = día de la llamada, cerrada = día de cierre.
function calcular(periodo){
  const R = Array.isArray(periodo) ? rangoMeses(periodo) : periodo;
  const inP = d => !!d && d>=R.desde && d<=R.hasta;
  const tot = {ig_inbound:0, ig_outbound:0, ig_lm:0, recaudado_r:0, contratado_r:0, prop_inbound:0, prop_outbound:0, prop_lm:0, enl_inbound:0, enl_outbound:0, enl_lm:0};
  S.meses.filter(m=>R.meses.includes(m.mes)).forEach(m=>Object.keys(tot).forEach(k=>tot[k]+=(+m[k]||0)));
  const wa = S.wa.filter(w=>tipoWA(w)==="inbound" && inP(w.fecha));
  // propuestas/enlaces: contadores antiguos (+1) + leads con esa fecha
  const waProp = S.wa.filter(w=>tipoWA(w)==="propuesta" && inP(w.fecha)).length + S.wa.filter(w=>tipoWA(w)==="inbound" && inP(w.fecha_propuesta)).length;
  const waEnl = S.wa.filter(w=>tipoWA(w)==="enlace" && inP(w.fecha)).length + S.wa.filter(w=>tipoWA(w)==="inbound" && inP(w.fecha_enlace)).length;
  const ag = S.llamadas.filter(c=>inP(c.fecha_agendada));
  const agO = o => ag.filter(c=>c.origen===o).length;
  // Llamadas cuya videollamada cae en el periodo (aunque se agendaran el mes anterior)
  const delPeriodo = S.llamadas.filter(c=>c.estado!=="Cancelada" && inP(c.fecha_llamada || c.fecha_agendada));
  const realizadas = delPeriodo.filter(c=>["Realizada","Cerrada","No cerrada"].includes(c.estado));
  const cerradas = S.llamadas.filter(c=>c.estado==="Cerrada" && inP(c.fecha_cierre || c.fecha_llamada));
  const inboundTot = tot.ig_inbound + wa.length;
  const r = {
    outbound: tot.ig_outbound, agOut: agO("Outbound"),
    inbound: inboundTot, inboundIG: tot.ig_inbound, inboundWA: wa.length, agIn: agO("Inbound"),
    agWA: ag.filter(c=>c.canal==="WhatsApp").length, agIG: ag.filter(c=>c.canal!=="WhatsApp").length,
    lm: tot.ig_lm, agLM: agO("Lead Magnet"),
    agendadas: ag.length, realizadas: realizadas.length, cerradas: cerradas.length,
    noshow: delPeriodo.filter(c=>c.estado==="No show").length,
    pendientes: delPeriodo.filter(c=>c.estado==="Agendada").length,
    cerradasPeriodo: delPeriodo.filter(c=>c.estado==="Cerrada").length,
    llamadasPeriodo: delPeriodo.length,
    recaudado: Math.round(cerradas.reduce((s,c)=>s+(+c.recaudado||0),0)*100)/100,
    contratado: Math.round(cerradas.reduce((s,c)=>s+(+c.contratado||0),0)*100)/100,
    recaudadoR: tot.recaudado_r, contratadoR: tot.contratado_r,
    propIn: tot.prop_inbound + waProp, propInIG: tot.prop_inbound, propInWA: waProp, propOut: tot.prop_outbound, propLM: tot.prop_lm,
    enlIn: tot.enl_inbound + waEnl, enlInIG: tot.enl_inbound, enlInWA: waEnl, enlOut: tot.enl_outbound, enlLM: tot.enl_lm,
    wa, ag, cerradasList: cerradas
  };
  r.propuestas = r.propIn + r.propOut + r.propLM;
  r.enlaces = r.enlIn + r.enlOut + r.enlLM;
  r.ticket = r.cerradas ? Math.round(r.contratado/r.cerradas*100)/100 : 0;
  r.leads = r.inbound + r.propOut + r.propLM;
  r.totalRecaudado = r.recaudado + r.recaudadoR;
  r.totalContratado = r.contratado + r.contratadoR;
  return r;
}
const normC = c => String(c||"").toLowerCase().replace(/[\s@+\-().]/g,"");
function catHistorico(h){
  if(h.categoria) return h.categoria;
  if(/^no cualifica/i.test(h.etapa||"")) return "Descartado";
  if(/inbound/i.test(h.fuente||"")) return "Inbound sin llamada";
  return "Frío";
}
function catLlamada(c){
  if(c.recontacto_cat) return c.recontacto_cat;
  if(c.estado==="No cerrada") return /^no cualifica/i.test(c.motivo||"") ? "Descartado" : "No cerrado";
  if(c.estado==="No show" || c.estado==="Cancelada") return /^no cualifica/i.test(c.motivo||"") ? "Descartado" : "No show";
  return null;
}
function recontactos(){
  // última llamada por contacto (para ocultar a quien ya ha vuelto a agendar)
  const ultima={};
  S.llamadas.forEach(c=>{ const k=normC(c.contacto); if(k.length<3) return; const f=c.fecha_agendada||""; if(!ultima[k]||f>ultima[k].f) ultima[k]={f,id:c.id}; });
  const items=[];
  S.llamadas.forEach(c=>{
    const cat=catLlamada(c); if(!cat) return;
    const k=normC(c.contacto); if(k.length>=3 && ultima[k] && ultima[k].id!==c.id && ultima[k].f>=(c.fecha_agendada||"")) return;
    items.push({tipo:"llamada", id:c.id, nombre:c.nombre, contacto:c.contacto, canal:c.canal, cat,
      fecha:c.fecha_cierre||c.fecha_llamada||c.fecha_agendada, detalle:[c.estado, c.motivo, c.origen, c.lead_magnet].filter(Boolean).join(" · "), obs:c.observaciones});
  });
  S.historico.forEach(h=>{
    const k=normC(h.contacto); if(k.length>=3 && ultima[k] && ultima[k].f>=(h.fecha||"")) return;
    items.push({tipo:"hist", id:h.id, nombre:h.nombre, contacto:h.contacto, canal:h.canal, cat:catHistorico(h),
      fecha:h.fecha, detalle:[h.etapa, h.fuente].filter(Boolean).join(" · "), obs:h.observaciones||h.motivo});
  });
  // Inbound de WhatsApp que no agendaron: pasados DIAS_ACTIVO días (o descartados), aquí
  S.wa.filter(w=>esLeadWA(w) && !w.llamada_id && (w.descartado || diasDesde(w.fecha)>DIAS_ACTIVO)).forEach(w=>{
    const k=telKey(w.telefono);
    if(k.length>=9 && S.llamadas.some(c=>telKey(c.contacto)===k && (c.fecha_agendada||"")>=(w.fecha||""))) return;
    items.push({tipo:"wa", id:w.id, nombre:w.nombre, contacto:w.telefono, canal:"WhatsApp",
      cat:w.recontacto_cat||(w.descartado?"Descartado":"Inbound sin llamada"), fecha:w.fecha,
      detalle:[etapaWA(w), w.fuente&&w.fuente!=="Sin dato"?w.fuente:null, w.lead_magnet].filter(Boolean).join(" · "), obs:w.notas});
  });
  const ord=c=>CATS.indexOf(c);
  return items.sort((a,b)=> ord(a.cat)-ord(b.cat) || (b.fecha||"").localeCompare(a.fecha||""));
}
function linkContacto(c, canal){
  if(!c) return "";
  const dig=String(c).replace(/\D/g,"");
  const esTel = /^[+\d\s()\-.]+$/.test(String(c).trim()) && dig.length>=6;
  if(esTel) return `<a href="https://wa.me/${dig}" target="_blank" rel="noopener">${esc(c)}</a>`;
  const u=String(c).trim().replace(/^@/,"");
  if(/^[\w.]+$/.test(u) && !/^\d+$/.test(u)) return `<a href="https://instagram.com/${encodeURIComponent(u)}" target="_blank" rel="noopener">@${esc(u)}</a>`;
  return esc(c);
}
const haceDias = f => { if(!f) return ""; const d=Math.round((new Date(hoy()+"T12:00:00")-new Date(f+"T12:00:00"))/864e5); return d<=0?"hoy":d===1?"hace 1 día":`hace ${d} días`; };
  return { calcular, recontactos, etapaWA, inicioSemana, finSemana, semanas, mesesDisponibles, trimestres, mesesDelPeriodo, rangoMeses };
}
