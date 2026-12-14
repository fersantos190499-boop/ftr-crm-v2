// ─── LÓGICA DE VENTAS ─────────────────────────────
// Traída tal cual de ftr-llamadas (index.html, versión del 13 dic 2026), pero
// como funciones puras: reciben los datos (`V`) y el día de hoy, y no tocan la
// pantalla. Así se pueden probar (test/ventas.test.js) y las cifras del CRM
// coinciden con las de ftr-llamadas mientras se usen las dos.
//
// V = { llamadas, wa, meses, historico, lms }  (las tablas de Supabase)

// ── Catálogos ──
export const PLANES = [
  { n: "3 meses", p: 447 },
  { n: "6 meses", p: 697 },
  { n: "6+1 meses", p: 697 },
  { n: "Programa anual", p: 1247 },
  { n: "Mes de prueba", p: 149 },
  { n: "Otro", p: 0 },
];
export const MOTIVOS = ["Dinero", "No es el momento", "Quería entrenamiento", "Pareja / familia", "No cualifica", "Otro"];
export const ESTADOS = ["Agendada", "No show", "Realizada", "Cerrada", "No cerrada", "Cancelada"];
export const ORIGENES = ["Inbound", "Outbound", "Lead Magnet"];
export const FUENTES_WA = ["Link bio", "Lead Magnet", "Referido"];
export const DIAS_ACTIVO = 14; // pasados estos días sin agendar, el lead de WhatsApp pasa a "Recontactar"

export const CATS = ["No cerrado", "No show", "Inbound sin llamada", "Frío", "Descartado"];
export const CAT_INFO = {
  "No cerrado": { c: "#c0392b", d: "Tuvieron llamada y no cerraron" },
  "No show": { c: "#b7791f", d: "Reservaron y no se presentaron o cancelaron" },
  "Inbound sin llamada": { c: "#2a78d6", d: "Mostraron interés y no llegaron a llamada" },
  Frío: { c: "#6b7785", d: "Lead magnet o bienvenida sin llamada" },
  Descartado: { c: "#444444", d: "No cualifican" },
};
export const ETAPA_COL = {
  Nuevo: "#6b7785",
  "Llamada propuesta": "#3d5a80",
  "Enlace enviado": "#e8734a",
  Agendó: "#1f8a5b",
  Descartado: "#444444",
};
export const COLOR_ESTADO_LLAMADA = {
  Agendada: ["#e8eef7", "#2b4a75"],
  Realizada: ["#fdf6e3", "#b7791f"],
  Cerrada: ["#e6f4ee", "#1f8a5b"],
  "No cerrada": ["#fbeaea", "#c0392b"],
  "No show": ["#fbeaea", "#c0392b"],
  Cancelada: ["#eeeeee", "#777777"],
};
// Estados de la app de la academia para cada estado de llamada
export const RES_ACADEMIA = {
  Agendada: "Pendientes",
  Realizada: "Seguimiento",
  Cerrada: "Cerradas",
  "No cerrada": "Rechazadas",
  "No show": "No show",
  Cancelada: "Canceladas",
};

// ── Fechas (ISO "AAAA-MM-DD", hora local) ──
export const hoyISO = () => new Date().toLocaleDateString("sv-SE");
export const mesDe = (d) => (d || "").slice(0, 7);
export const sumaDias = (d, n) => {
  const x = new Date(d + "T12:00:00");
  x.setDate(x.getDate() + n);
  return x.toLocaleDateString("sv-SE");
};
export const lunesDe = (d) => sumaDias(d, -((new Date(d + "T12:00:00").getDay() + 6) % 7));
export const diasEntre = (desde, hasta) =>
  desde ? Math.round((new Date(hasta + "T12:00:00") - new Date(desde + "T12:00:00")) / 864e5) : 0;
export const finMes = (d) => {
  const x = new Date(d.slice(0, 7) + "-01T12:00:00");
  x.setMonth(x.getMonth() + 1);
  x.setDate(0);
  return x.toLocaleDateString("sv-SE");
};
// Semanas como las cuenta la academia: lunes a domingo, pero cortadas al cambiar de mes (p. ej. 1–6 dic)
export const inicioSemana = (d) => {
  const l = lunesDe(d);
  const m = d.slice(0, 7) + "-01";
  return l < m ? m : l;
};
export const finSemana = (d) => {
  const s = sumaDias(lunesDe(d), 6);
  const f = finMes(d);
  return s < f ? s : f;
};
export function semanas(hoy, n = 30) {
  const out = [];
  let d = inicioSemana(hoy);
  for (let i = 0; i < n; i++) {
    out.push(d);
    d = inicioSemana(sumaDias(d, -1));
  }
  return out;
}

const fmt = (d, o) => new Date(d + "T12:00:00").toLocaleDateString("es-ES", o);
export const fmtF = (d) => (d ? fmt(d, { weekday: "short", day: "numeric", month: "short" }) : "sin fecha");
export const nombreMes = (m) => {
  const [y, mm] = m.split("-");
  return new Date(+y, +mm - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" });
};
export const mesCorto = (m) => {
  const [y, mm] = m.split("-");
  return new Date(+y, +mm - 1, 1).toLocaleDateString("es-ES", { month: "short" }).replace(".", "") + " " + y.slice(2);
};
export const nombreSemana = (l) => {
  const f = finSemana(l);
  const o = { day: "numeric", month: "short" };
  return `${fmt(l, o)} – ${fmt(f, o)} ${f.slice(0, 4)}`;
};
export const haceDias = (f, hoy) => {
  if (!f) return "";
  const d = diasEntre(f, hoy);
  return d <= 0 ? "hoy" : d === 1 ? "hace 1 día" : `hace ${d} días`;
};

// ── Números ──
export const eur = (n) =>
  (Math.round((+n || 0) * 100) / 100).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " €";
export const pct = (a, b) => (b ? (a / b * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + " %" : "—");
export const pctNum = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0);
export const numES = (v) => String(Math.round((+v || 0) * 100) / 100).replace(".", ",");

// ── Leads de WhatsApp (una fila por persona; las filas antiguas sin nombre son contadores +1) ──
export const tipoWA = (w) => w.tipo || "inbound";
export const esLeadWA = (w) => tipoWA(w) === "inbound" && !!w.nombre;
export const telKey = (s) => String(s || "").replace(/\D/g, "").slice(-9);
export function etapaWA(w) {
  if (w.llamada_id) return "Agendó";
  if (w.descartado) return "Descartado";
  if (w.fecha_enlace) return "Enlace enviado";
  if (w.fecha_propuesta) return "Llamada propuesta";
  return "Nuevo";
}
export const lmActivos = (V) => V.lms.filter((x) => x.activo).map((x) => x.nombre);

// Enlace a WhatsApp o Instagram según lo que sea el contacto.
export function enlaceContacto(c) {
  if (!c) return null;
  const txt = String(c).trim();
  const dig = txt.replace(/\D/g, "");
  if (/^[+\d\s()\-.]+$/.test(txt) && dig.length >= 6) return { href: `https://wa.me/${dig}`, texto: txt };
  const u = txt.replace(/^@/, "");
  if (/^[\w.]+$/.test(u) && !/^\d+$/.test(u)) return { href: `https://instagram.com/${encodeURIComponent(u)}`, texto: "@" + u };
  return { href: null, texto: txt };
}

// ── Periodos ──
export function mesesDisponibles(V, hoy) {
  const set = new Set([mesDe(hoy)]);
  V.llamadas.forEach((c) => {
    set.add(mesDe(c.fecha_agendada));
    if (c.fecha_llamada) set.add(mesDe(c.fecha_llamada));
    if (c.fecha_cierre) set.add(mesDe(c.fecha_cierre));
  });
  V.wa.forEach((w) => set.add(mesDe(w.fecha)));
  V.meses.forEach((m) => set.add(m.mes));
  return [...set].filter(Boolean).sort().reverse();
}
export function trimestres(V, hoy) {
  const set = new Set(
    mesesDisponibles(V, hoy).map((m) => {
      const [y, mm] = m.split("-");
      return y + "-T" + Math.ceil(+mm / 3);
    })
  );
  return [...set].sort().reverse();
}
export function mesesDelPeriodo(periodo) {
  if (periodo.tipo === "mes") return [periodo.valor];
  const [y, t] = periodo.valor.split("-T");
  return [1, 2, 3].map((i) => `${y}-${String((+t - 1) * 3 + i).padStart(2, "0")}`);
}
// Periodo como rango de fechas {desde, hasta, meses}. "meses" = meses completos (datos manuales de Instagram).
export const rangoMeses = (ms) => ({ desde: ms[0] + "-01", hasta: ms[ms.length - 1] + "-31", meses: ms });
export function rangoPeriodo(periodo) {
  if (periodo.tipo === "semana") return { desde: periodo.valor, hasta: finSemana(periodo.valor), meses: [] };
  return rangoMeses(mesesDelPeriodo(periodo));
}

// ── Métricas ──
// Cada cifra cuenta lo que pasó en el periodo: inbound = día que escribió, propuesta/enlace = día que lo
// enviaste, agendada = día que reservó, realizada/no show = día de la llamada, cerrada = día de cierre.
export function calcular(V, periodo) {
  const R = Array.isArray(periodo) ? rangoMeses(periodo) : periodo;
  const inP = (d) => !!d && d >= R.desde && d <= R.hasta;
  const tot = { ig_inbound: 0, ig_outbound: 0, ig_lm: 0, recaudado_r: 0, contratado_r: 0, prop_inbound: 0, prop_outbound: 0, prop_lm: 0, enl_inbound: 0, enl_outbound: 0, enl_lm: 0 };
  V.meses.filter((m) => R.meses.includes(m.mes)).forEach((m) => Object.keys(tot).forEach((k) => (tot[k] += +m[k] || 0)));
  const wa = V.wa.filter((w) => tipoWA(w) === "inbound" && inP(w.fecha));
  // propuestas/enlaces: contadores antiguos (+1) + leads con esa fecha
  const waProp =
    V.wa.filter((w) => tipoWA(w) === "propuesta" && inP(w.fecha)).length +
    V.wa.filter((w) => tipoWA(w) === "inbound" && inP(w.fecha_propuesta)).length;
  const waEnl =
    V.wa.filter((w) => tipoWA(w) === "enlace" && inP(w.fecha)).length +
    V.wa.filter((w) => tipoWA(w) === "inbound" && inP(w.fecha_enlace)).length;
  const ag = V.llamadas.filter((c) => inP(c.fecha_agendada));
  const agO = (o) => ag.filter((c) => c.origen === o).length;
  // Llamadas cuya videollamada cae en el periodo (aunque se agendaran el mes anterior)
  const delPeriodo = V.llamadas.filter((c) => c.estado !== "Cancelada" && inP(c.fecha_llamada || c.fecha_agendada));
  const realizadas = delPeriodo.filter((c) => ["Realizada", "Cerrada", "No cerrada"].includes(c.estado));
  const cerradas = V.llamadas.filter((c) => c.estado === "Cerrada" && inP(c.fecha_cierre || c.fecha_llamada));
  const redondea = (x) => Math.round(x * 100) / 100;
  const r = {
    outbound: tot.ig_outbound,
    agOut: agO("Outbound"),
    inbound: tot.ig_inbound + wa.length,
    inboundIG: tot.ig_inbound,
    inboundWA: wa.length,
    agIn: agO("Inbound"),
    agWA: ag.filter((c) => c.canal === "WhatsApp").length,
    agIG: ag.filter((c) => c.canal !== "WhatsApp").length,
    lm: tot.ig_lm,
    agLM: agO("Lead Magnet"),
    agendadas: ag.length,
    realizadas: realizadas.length,
    cerradas: cerradas.length,
    noshow: delPeriodo.filter((c) => c.estado === "No show").length,
    pendientes: delPeriodo.filter((c) => c.estado === "Agendada").length,
    cerradasPeriodo: delPeriodo.filter((c) => c.estado === "Cerrada").length,
    llamadasPeriodo: delPeriodo.length,
    recaudado: redondea(cerradas.reduce((s, c) => s + (+c.recaudado || 0), 0)),
    contratado: redondea(cerradas.reduce((s, c) => s + (+c.contratado || 0), 0)),
    recaudadoR: tot.recaudado_r,
    contratadoR: tot.contratado_r,
    propIn: tot.prop_inbound + waProp,
    propInIG: tot.prop_inbound,
    propInWA: waProp,
    propOut: tot.prop_outbound,
    propLM: tot.prop_lm,
    enlIn: tot.enl_inbound + waEnl,
    enlInIG: tot.enl_inbound,
    enlInWA: waEnl,
    enlOut: tot.enl_outbound,
    enlLM: tot.enl_lm,
    wa,
    ag,
    cerradasList: cerradas,
  };
  r.propuestas = r.propIn + r.propOut + r.propLM;
  r.enlaces = r.enlIn + r.enlOut + r.enlLM;
  r.ticket = r.cerradas ? redondea(r.contratado / r.cerradas) : 0;
  r.leads = r.inbound + r.propOut + r.propLM;
  r.totalRecaudado = r.recaudado + r.recaudadoR;
  r.totalContratado = r.contratado + r.contratadoR;
  return r;
}

// ── Pantalla "Hoy" ──
export function panelHoy(V, hoy) {
  const m = mesDe(hoy);
  const lun = inicioSemana(hoy);
  const ins = V.wa.filter((w) => tipoWA(w) === "inbound");
  return {
    waHoy: ins.filter((w) => w.fecha === hoy).length,
    waSemana: ins.filter((w) => w.fecha >= lun && w.fecha <= hoy).length,
    waMes: ins.filter((w) => mesDe(w.fecha) === m).length,
    enCurso: V.wa
      .filter((w) => esLeadWA(w) && !w.llamada_id && !w.descartado && diasEntre(w.fecha, hoy) <= DIAS_ACTIVO)
      .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "") || (+b.id || 0) - (+a.id || 0)),
    pendientes: V.llamadas
      .filter((c) => (c.estado === "Agendada" && (!c.fecha_llamada || c.fecha_llamada <= hoy)) || c.estado === "Realizada")
      .sort((a, b) => (a.fecha_llamada || "").localeCompare(b.fecha_llamada || "")),
    proximas: V.llamadas
      .filter((c) => c.estado === "Agendada" && c.fecha_llamada && c.fecha_llamada > hoy)
      .sort((a, b) => a.fecha_llamada.localeCompare(b.fecha_llamada)),
    aRevisar: V.llamadas.filter((c) => c.revisar).length,
    agendadasMes: V.llamadas.filter((c) => mesDe(c.fecha_agendada) === m).length,
    cerradasMes: V.llamadas.filter((c) => c.estado === "Cerrada" && mesDe(c.fecha_cierre || c.fecha_llamada) === m).length,
  };
}

// ── Lista de llamadas ──
// Qué fecha manda al filtrar por mes, igual que en el Resumen:
// cerradas / no cerradas → fecha de cierre · no show / realizadas / canceladas → día de la llamada
// agendadas pendientes → día que agendó · todos los estados → cualquier movimiento ese mes
export function fechaFiltro(c, estado) {
  if (estado === "Cerrada" || estado === "No cerrada") return [c.fecha_cierre || c.fecha_llamada || c.fecha_agendada];
  if (estado === "No show" || estado === "Realizada" || estado === "Cancelada") return [c.fecha_llamada || c.fecha_agendada];
  if (estado === "Agendada") return [c.fecha_agendada];
  return [c.fecha_agendada, c.fecha_llamada, c.fecha_cierre];
}
export const NOTA_FECHA = {
  Cerrada: "por fecha de cierre, igual que en el Resumen",
  "No cerrada": "por fecha de cierre",
  "No show": "por día de la llamada",
  Realizada: "por día de la llamada",
  Cancelada: "por día de la llamada",
  Agendada: "por día en que agendó",
  "": "con algún movimiento ese mes (agendó, llamada o cierre)",
};
export function filtrarLlamadas(V, { q = "", estado = "", mes = "" }) {
  const t = q.toLowerCase();
  return V.llamadas
    .filter(
      (c) =>
        (!t || `${c.nombre} ${c.contacto || ""} ${c.observaciones || ""}`.toLowerCase().includes(t)) &&
        (!estado || (estado === "__rev" ? c.revisar : c.estado === estado)) &&
        (!mes || fechaFiltro(c, estado).some((d) => mesDe(d) === mes))
    )
    .sort((a, b) => (b.fecha_agendada || "").localeCompare(a.fecha_agendada || ""));
}

// ── Duplicados: misma persona ya registrada como lead o con llamada ──
export function duplicadosWA(V, tel, idPropio, hoy) {
  const k = telKey(tel);
  if (k.length < 9) return [];
  const out = [];
  V.wa
    .filter((w) => esLeadWA(w) && w.id !== idPropio && telKey(w.telefono) === k)
    .forEach((w) => out.push(`${w.nombre} ya escribió ${haceDias(w.fecha, hoy)} (${etapaWA(w)})`));
  V.llamadas
    .filter((c) => telKey(c.contacto) === k)
    .forEach((c) => out.push(`${c.nombre} tiene una llamada ${c.estado.toLowerCase()} (${fmtF(c.fecha_llamada || c.fecha_agendada)})`));
  return out;
}

// Lead de WhatsApp al que enganchar una llamada nueva: el elegido o el que tenga el mismo teléfono sin llamada.
export function leadParaLlamada(V, contacto, waId) {
  if (waId != null) return V.wa.find((x) => String(x.id) === String(waId)) || null;
  const k = telKey(contacto);
  if (k.length < 9) return null;
  return (
    V.wa
      .filter((x) => esLeadWA(x) && !x.llamada_id && telKey(x.telefono) === k)
      .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""))[0] || null
  );
}

// Fila de llamada a partir del formulario (mismas reglas que ftr-llamadas).
export function filaLlamada(f, original, hoy) {
  const row = {
    nombre: (f.nombre || "").trim() || "Sin nombre",
    contacto: (f.contacto || "").trim() || null,
    canal: f.canal,
    origen: f.canal === "WhatsApp" ? "Inbound" : f.origen,
    fuente: f.canal === "WhatsApp" ? f.fuente || "Sin dato" : f.referido ? "Referido" : null,
    fecha_agendada: f.fecha_agendada || hoy,
    fecha_llamada: f.fecha_llamada || null,
    observaciones: (f.observaciones || "").trim() || null,
  };
  const usaLM = (row.canal === "Instagram" && row.origen === "Lead Magnet") || (row.canal === "WhatsApp" && row.fuente === "Lead Magnet");
  row.lead_magnet = usaLM ? f.lead_magnet || null : null;
  if (!original) {
    row.estado = "Agendada";
    return row;
  }
  row.estado = f.estado;
  row.motivo = (f.motivo || "").trim() || null;
  if (row.estado === "Cerrada") {
    row.plan = f.plan || null;
    row.fecha_cierre = f.fecha_cierre || row.fecha_llamada || hoy;
    row.contratado = +f.contratado || 0;
    row.recaudado = +f.recaudado || 0;
  } else {
    row.plan = null;
    row.contratado = 0;
    row.recaudado = 0;
    row.fecha_cierre = row.estado === "No cerrada" ? original.fecha_cierre || row.fecha_llamada || hoy : null;
  }
  if (original.revisar) row.revisar = !!f.revisar;
  return row;
}

// ── Recontactar ──
const normC = (c) => String(c || "").toLowerCase().replace(/[\s@+\-().]/g, "");
function catHistorico(h) {
  if (h.categoria) return h.categoria;
  if (/^no cualifica/i.test(h.etapa || "")) return "Descartado";
  if (/inbound/i.test(h.fuente || "")) return "Inbound sin llamada";
  return "Frío";
}
function catLlamada(c) {
  if (c.recontacto_cat) return c.recontacto_cat;
  if (c.estado === "No cerrada") return /^no cualifica/i.test(c.motivo || "") ? "Descartado" : "No cerrado";
  if (c.estado === "No show" || c.estado === "Cancelada") return /^no cualifica/i.test(c.motivo || "") ? "Descartado" : "No show";
  return null;
}
export function recontactos(V, hoy) {
  // última llamada por contacto (para ocultar a quien ya ha vuelto a agendar)
  const ultima = {};
  V.llamadas.forEach((c) => {
    const k = normC(c.contacto);
    if (k.length < 3) return;
    const f = c.fecha_agendada || "";
    if (!ultima[k] || f > ultima[k].f) ultima[k] = { f, id: c.id };
  });
  const items = [];
  V.llamadas.forEach((c) => {
    const cat = catLlamada(c);
    if (!cat) return;
    const k = normC(c.contacto);
    if (k.length >= 3 && ultima[k] && ultima[k].id !== c.id && ultima[k].f >= (c.fecha_agendada || "")) return;
    items.push({
      tipo: "llamada", id: c.id, nombre: c.nombre, contacto: c.contacto, canal: c.canal, cat,
      fecha: c.fecha_cierre || c.fecha_llamada || c.fecha_agendada,
      detalle: [c.estado, c.motivo, c.origen, c.lead_magnet].filter(Boolean).join(" · "),
      obs: c.observaciones,
    });
  });
  V.historico.forEach((h) => {
    const k = normC(h.contacto);
    if (k.length >= 3 && ultima[k] && ultima[k].f >= (h.fecha || "")) return;
    items.push({
      tipo: "hist", id: h.id, nombre: h.nombre, contacto: h.contacto, canal: h.canal, cat: catHistorico(h),
      fecha: h.fecha, detalle: [h.etapa, h.fuente].filter(Boolean).join(" · "), obs: h.observaciones || h.motivo,
    });
  });
  // Inbound de WhatsApp que no agendaron: pasados DIAS_ACTIVO días (o descartados), aquí
  V.wa
    .filter((w) => esLeadWA(w) && !w.llamada_id && (w.descartado || diasEntre(w.fecha, hoy) > DIAS_ACTIVO))
    .forEach((w) => {
      const k = telKey(w.telefono);
      if (k.length >= 9 && V.llamadas.some((c) => telKey(c.contacto) === k && (c.fecha_agendada || "") >= (w.fecha || ""))) return;
      items.push({
        tipo: "wa", id: w.id, nombre: w.nombre, contacto: w.telefono, canal: "WhatsApp",
        cat: w.recontacto_cat || (w.descartado ? "Descartado" : "Inbound sin llamada"), fecha: w.fecha,
        detalle: [etapaWA(w), w.fuente && w.fuente !== "Sin dato" ? w.fuente : null, w.lead_magnet].filter(Boolean).join(" · "),
        obs: w.notas,
      });
    });
  const ord = (c) => CATS.indexOf(c);
  return items.sort((a, b) => ord(a.cat) - ord(b.cat) || (b.fecha || "").localeCompare(a.fecha || ""));
}

// ── Resumen: piezas del periodo ──
// Personas que escribieron por WhatsApp en el periodo, con hasta dónde han llegado (aunque sea después)
export function cohorteWA(V, R) {
  const inR = (d) => !!d && d >= R.desde && d <= R.hasta;
  const coh = V.wa.filter((w) => esLeadWA(w) && inR(w.fecha));
  const llamDe = (w) => (w.llamada_id ? V.llamadas.find((c) => String(c.id) === String(w.llamada_id)) : null);
  const cz = {
    total: coh.length,
    prop: coh.filter((w) => w.fecha_propuesta || w.llamada_id).length,
    enl: coh.filter((w) => w.fecha_enlace || w.llamada_id).length,
    ag: coh.filter((w) => w.llamada_id).length,
    real: coh.filter((w) => ["Realizada", "Cerrada", "No cerrada"].includes(llamDe(w)?.estado)).length,
    cer: coh.filter((w) => llamDe(w)?.estado === "Cerrada").length,
    desc: coh.filter((w) => w.descartado && !w.llamada_id).length,
  };
  cz.curso = cz.total - cz.ag - cz.desc;
  return cz;
}

// Las 6 casillas del formulario semanal de la academia. `setter` = números del setter IA de esa semana.
export function camposAcademia(r, setter = {}) {
  const st = (k) => +setter[k] || 0;
  return [
    { k: "enl", t: "Enlaces de agenda enviados", app: r.enlInWA, appTxt: "WhatsApp", setter: true, total: r.enlInWA + st("enl") },
    { k: "out", t: "Conversaciones outbound abiertas", app: null, setter: true, total: st("out") },
    { k: "leads", t: "Leads generados", app: r.propInWA, appTxt: "llamadas propuestas por WhatsApp", setter: true, nota: "Lead = persona a la que le propones llamada", total: r.propInWA + st("leads") },
    { k: "ag", t: "Entrevistas agendadas", app: r.agendadas, appTxt: `reservadas esta semana (IG ${r.agIG} + WA ${r.agWA})`, total: r.agendadas },
    { k: "real", t: "Entrevistas realizadas", app: r.realizadas, appTxt: "videollamadas hechas esta semana", total: r.realizadas },
    { k: "ns", t: "No-shows (videollamadas)", app: r.noshow, appTxt: "no se presentaron", total: r.noshow },
  ];
}

// Videollamadas de la semana, con el resultado traducido a los estados de la academia
export function videollamadas(V, R) {
  const inR = (d) => !!d && d >= R.desde && d <= R.hasta;
  return V.llamadas
    .filter((c) => inR(c.fecha_llamada) || inR(c.fecha_agendada))
    .map((c) => ({
      id: c.id,
      fecha: c.fecha_llamada || c.fecha_agendada,
      sinDia: !c.fecha_llamada,
      nombre: c.nombre || "",
      movil: telKey(c.contacto).length >= 9 ? c.contacto : "",
      res: RES_ACADEMIA[c.estado] || "Pendientes",
      ctx: [
        c.canal,
        c.canal === "WhatsApp" ? c.fuente : c.origen,
        c.lead_magnet,
        c.estado === "Cerrada" && c.plan ? `${c.plan} (${eur(c.contratado)})` : null,
        c.motivo ? `motivo: ${c.motivo}` : null,
        c.observaciones,
      ]
        .filter((x) => x && x !== "Sin dato")
        .join(" · "),
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export function desgloseLeadMagnets(r) {
  const lm = {};
  const add = (n, k, v = 1) => {
    n = n || "Sin dato";
    lm[n] = lm[n] || { wa: 0, ag: 0, cer: 0, rec: 0 };
    lm[n][k] += v;
  };
  r.wa.filter((w) => w.fuente === "Lead Magnet").forEach((w) => add(w.lead_magnet, "wa"));
  r.ag.filter((c) => c.lead_magnet).forEach((c) => add(c.lead_magnet, "ag"));
  r.cerradasList.filter((c) => c.lead_magnet).forEach((c) => {
    add(c.lead_magnet, "cer");
    add(c.lead_magnet, "rec", +c.recaudado || 0);
  });
  return Object.entries(lm).sort((a, b) => b[1].ag - a[1].ag);
}
export function fuentesWA(r) {
  const f = { "Link bio": 0, "Lead Magnet": 0, Referido: 0, "Sin dato": 0 };
  r.wa.forEach((w) => (f[w.fuente] = (f[w.fuente] || 0) + 1));
  return Object.entries(f).filter(([k, v]) => v || k !== "Sin dato");
}
export function motivosNoCierre(V, R) {
  const inR = (d) => !!d && d >= R.desde && d <= R.hasta;
  const m = {};
  V.llamadas
    .filter((c) => c.estado === "No cerrada" && inR(c.fecha_cierre || c.fecha_llamada))
    .forEach((c) => {
      const k = (c.motivo || "Sin motivo").split(":")[0];
      m[k] = (m[k] || 0) + 1;
    });
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}

// Columna para el Excel de la academia (mismo orden que su hoja: Outbound → Total Contratado)
export function columnaExcel(r) {
  return [
    r.outbound, r.agOut, numES(pctNum(r.agOut, r.outbound)) + "%",
    r.inbound, r.agIn, numES(pctNum(r.agIn, r.inbound)) + "%",
    r.agendadas, r.realizadas, numES(pctNum(r.realizadas, r.realizadas + r.noshow)) + "%",
    r.cerradas, numES(pctNum(r.cerradas, r.realizadas)) + "%",
    numES(r.recaudado), numES(r.contratado), numES(r.recaudadoR), numES(r.contratadoR),
    numES(r.totalRecaudado), numES(r.totalContratado),
  ];
}

// ── Accountability mensual (mismo orden que el formulario de la academia) ──
export function accountability(r) {
  const fuera = (t) => ({ fuera: t });
  return {
    secciones: [
      ["TRÁFICO", [
        ["¿Cuántos seguidores en Instagram has ganado este mes?", null, fuera("Instagram / Meta")],
        ["¿Cuánto has invertido en publicidad este mes?", null, fuera("Administrador de anuncios de Meta")],
      ]],
      ["VENTAS", [
        ["¿Cuántos contactos de outbound has realizado este mes?", r.outbound, "Outbound (bienvenidas)"],
        ["¿Cuántos leads has generado este mes?", r.propuestas, "Llamadas propuestas totales (para la academia, lead = a quien propones llamada)"],
        ["¿Cuántas entrevistas te han agendado este mes?", r.agendadas, "Agendadas"],
        ["¿Cuántas entrevistas has realizado este mes?", r.realizadas, "Realizadas"],
        ["¿Cuántas entrevistas has cerrado?", r.cerradas, "Cerradas"],
        ["¿A qué precio medio has cerrado?", r.cerradas ? Math.round(r.contratado / r.cerradas) : null, r.cerradas ? "Contratado ÷ cerradas (€)" : fuera("Sin ventas este mes")],
      ]],
      ["FINANZAS", [
        ["¿Cuál era tu objetivo económico para este mes?", null, fuera("tu objetivo")],
        ["¿Cuál ha sido tu facturación total?", Math.round(r.totalContratado * 100) / 100, `Total contratado (ventas ${eur(r.contratado)} + renovaciones ${eur(r.contratadoR)})`],
        ["¿Cuáles han sido tus gastos totales?", null, fuera("app de finanzas")],
        ["¿Cuánto has gastado en tu equipo de adquisición?", null, fuera("finanzas: setter + ads + editor")],
      ]],
      ["SERVICIO", [
        ["¿Cuántos clientes activos tienes ahora mismo?", null, fuera("CRM")],
        ["¿A cuántos clientes les tocaba renovar este mes?", null, fuera("CRM")],
        ["De los que tocaban, ¿cuántos han renovado?", null, fuera("CRM")],
        ["¿Cuántos clientes se han dado de baja este mes?", null, fuera("CRM")],
      ]],
    ],
    avisos: [
      !r.outbound && "Falta el Outbound del mes en «Datos del mes».",
      !r.propuestas && "Faltan las propuestas del mes (leads): mételas en «Datos del mes».",
      r.pendientes &&
        `Hay ${r.pendientes} llamada(s) del mes sin resultado todavía (pendientes o próximas). Si el mes ya ha acabado, márcalas antes de enviar el accountability.`,
      !r.contratadoR && "Las renovaciones del mes están a 0: si hubo, mételas en «Datos del mes» para que la facturación sea completa.",
    ].filter(Boolean),
  };
}

// ── Evolución ──
export function mesesEvolucion(V, hoy, n) {
  const conDatos = mesesDisponibles(V, hoy).slice().sort();
  const fin = mesDe(hoy);
  const out = [];
  let [y, m] = fin.split("-").map(Number);
  for (let i = 0; i < n; i++) {
    out.unshift(`${y}-${String(m).padStart(2, "0")}`);
    m--;
    if (!m) {
      m = 12;
      y--;
    }
  }
  const primero = conDatos[0] || fin;
  return out.filter((x) => x >= primero);
}
export const showUp = (r) => (r.realizadas + r.noshow ? Math.round(r.realizadas / (r.realizadas + r.noshow) * 1000) / 10 : null);
export const cierre = (r) => (r.realizadas ? Math.round(r.cerradas / r.realizadas * 1000) / 10 : null);
export const induccion = (a, b) => (b ? Math.round(a / b * 1000) / 10 : null);
