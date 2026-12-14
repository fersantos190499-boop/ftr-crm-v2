// COPIA LITERAL de ftr-finanzas/index.html (commit 7759167, 3 nov 2026):
// líneas 46-100, 163-326 y 641-725, más el cálculo de mesesEff del Panel.
// No editar: sirve para comprobar que src/finanzas/logica.js da las mismas cifras.
/* eslint-disable */
export function crearOriginalFinanzas() {
const COLORS = { green: "#4a9d6f", red: "#c0392b" };
const DEFAULT_CATEGORIAS = [
  { nombre: "Autónomo", frecuencia: "mensual" },
  { nombre: "Colegio", frecuencia: "puntual" },
  { nombre: "SRC", frecuencia: "puntual" },
  { nombre: "RGPD", frecuencia: "puntual" },
  { nombre: "Luz + Agua", frecuencia: "puntual" },
  { nombre: "Servicios", frecuencia: "mensual" },
  { nombre: "Editor", frecuencia: "puntual" },
  { nombre: "Alquiler", frecuencia: "mensual" },
  { nombre: "Gestor", frecuencia: "mensual" },
  { nombre: "IRPF", frecuencia: "trimestral" },
  { nombre: "IVA", frecuencia: "trimestral" },
  { nombre: "Publicidad", frecuencia: "mensual", esPublicidad: true },
  { nombre: "Comisiones", frecuencia: "mensual" },
  { nombre: "Otros", frecuencia: "puntual" },
  { nombre: "Devoluciones", frecuencia: "puntual" },
];
const DEFAULT_OBJETIVOS = { cps: 0.25, margen: 60, renovacion: 50, indOut: 2, indIn: 30, showUp: 90, cierre: 50, irpfPct: 20 };

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MESES_LARGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// ---------- Helpers ----------
const pad = (n) => String(n).padStart(2, "0");
const mesKey = (y, m) => `${y}-${pad(m)}`; // m = 1..12
const shiftMes = (key, delta) => {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return mesKey(d.getFullYear(), d.getMonth() + 1);
};
const mesActual = () => { const d = new Date(); return mesKey(d.getFullYear(), d.getMonth() + 1); };
const mesLabel = (key) => { const [y, m] = key.split("-").map(Number); return `${MESES_LARGO[m - 1]} ${y}`; };
const lastDay = (key) => { const [y, m] = key.split("-").map(Number); return `${key}-${pad(new Date(y, m, 0).getDate())}`; };
const inRange = (d, from, to) => !!d && d >= from && d <= to;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const fmtMoney = (n, dec = 2) => (n === null || n === undefined || isNaN(n)) ? "—" :
  Number(n).toLocaleString("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtInt = (n) => (n === null || n === undefined || isNaN(n)) ? "—" : Math.round(n).toLocaleString("es-ES");
const fmtPct = (x) => (x === null || x === undefined || isNaN(x) || !isFinite(x)) ? "—" : `${(x * 100).toLocaleString("es-ES", { maximumFractionDigits: 1 })}%`;
const fmtInput = (n) => (n === null || n === undefined || n === "") ? "" : String(round2(n)).replace(".", ",");

function parseNum(s) {
  if (s === null || s === undefined) return null;
  let t = String(s).replace(/€/g, "").replace(/\s/g, "");
  if (t === "") return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = Number(t);
  return isNaN(n) ? NaN : n;
}

// Valor para pegar en el Excel de la academia (sin € ni separador de miles)
const tsvNum = (n, dec = 2) => (n === null || n === undefined || isNaN(n) || !isFinite(n)) ? "" : Number(n).toFixed(dec).replace(".", ",");
const tsvPct = (x) => (x === null || x === undefined || isNaN(x) || !isFinite(x)) ? "" : `${(x * 100).toFixed(2).replace(".", ",")}%`;

// Mismas reglas que el propio CRM (src/lib/consultas.js), para que las cifras coincidan.
const isoADias = (iso) => { const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null; };
const diasAIso = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
const esCuotaDeContinuacion = (concepto) => { const m = /^Cuota\s*(\d+)/i.exec(String(concepto || "").trim()); return m ? Number(m[1]) > 1 : false; };

function crmVentas(doc) {
  const out = [];
  for (const c of doc.clientes) {
    const ciclos = (Array.isArray(c.historialCiclos) && c.historialCiclos.length > 0 ? c.historialCiclos
      : c.importe ? [{ fecha: c.fechaInicio, modalidad: c.modalidad, importe: c.importe, semanasTotal: c.semanasTotal, motivo: "alta" }] : [])
      .slice().sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    const disparadores = doc.cobros.filter(co => co.clienteId === c.id && !esCuotaDeContinuacion(co.concepto))
      .sort((a, b) => String(a.fechaPago).localeCompare(String(b.fechaPago)));
    let j = 0;
    ciclos.forEach((h, i) => {
      const limite = ciclos[i + 1] && ciclos[i + 1].fecha;
      let fecha = h.fecha;
      if (j < disparadores.length && (!limite || String(disparadores[j].fechaPago) < String(limite))) { fecha = disparadores[j].fechaPago; j++; }
      out.push({ clienteId: c.id, fecha, importe: Number(h.importe) || 0, motivo: h.motivo === "renovacion" ? "renovacion" : "alta" });
    });
  }
  return out;
}

function crmEventosRenovacion(doc, hoy) {
  const ev = [];
  for (const c of doc.clientes) {
    const ciclos = Array.isArray(c.historialCiclos) ? c.historialCiclos : [];
    ciclos.forEach((h, i) => {
      if (i < ciclos.length - 1) { ev.push({ fecha: ciclos[i + 1].fecha, renovo: true, estado: c.estado }); return; }
      const ini = isoADias(h.fecha); const sem = Number(h.semanasTotal) || 0;
      const fin = ini != null && sem > 0 ? diasAIso(ini + sem * 7) : h.fecha;
      if (c.estado === "Finalizado" || c.estado === "Baja") { ev.push({ fecha: fin, renovo: false, estado: c.estado }); return; }
      if (ini == null || sem <= 0) return;
      if (ini + sem * 7 <= hoy) ev.push({ fecha: fin, renovo: true, estado: c.estado });
    });
  }
  return ev;
}

// Resumen del CRM mes a mes: { "2026-10": { cobrado, facturacion, altas, ... } }
function crmPorMes(doc) {
  const hoy = isoADias(new Date().toISOString().slice(0, 10));
  const M = {};
  const m = (k) => M[k] || (M[k] = { cobrado: 0, nCobros: 0, facturacion: 0, nVentas: 0, altas: 0, renovVentas: 0, contratadoR: 0, recaudadoR: 0, aRenovar: 0, renovaron: 0, bajas: 0 });
  const ventas = crmVentas(doc);
  const ventasCli = {};
  ventas.forEach(v => { (ventasCli[v.clienteId] = ventasCli[v.clienteId] || []).push(v); const x = m(String(v.fecha).slice(0, 7)); x.facturacion += v.importe; x.nVentas++; if (v.motivo === "alta") x.altas++; else { x.renovVentas++; x.contratadoR += v.importe; } });
  Object.values(ventasCli).forEach(l => l.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))));
  doc.cobros.forEach(co => {
    if (co.estado !== "Cobrado" || !co.fechaPago) return;
    const x = m(String(co.fechaPago).slice(0, 7)); const imp = Number(co.importe) || 0;
    x.cobrado += imp; x.nCobros++;
    // ¿a qué ciclo pertenece el cobro? al último que se vendió antes o ese mismo día
    const l = ventasCli[co.clienteId] || []; let ciclo = null;
    l.forEach(v => { if (String(v.fecha) <= String(co.fechaPago)) ciclo = v; });
    if (ciclo && ciclo.motivo === "renovacion") x.recaudadoR += imp;
  });
  crmEventosRenovacion(doc, hoy).forEach(e => { const x = m(String(e.fecha).slice(0, 7)); x.aRenovar++; if (e.renovo) x.renovaron++; else if (e.estado === "Baja") x.bajas++; });
  return M;
}

// Clientes en programa en una fecha (desde su primer ciclo hasta el fin del último; si siguen activos, hasta hoy o más)
function crmActivosEn(doc, iso) {
  const d = isoADias(iso); const hoy = isoADias(new Date().toISOString().slice(0, 10));
  if (d == null || d > hoy) return null;
  let n = 0;
  for (const c of doc.clientes) {
    const ciclos = (Array.isArray(c.historialCiclos) && c.historialCiclos.length ? c.historialCiclos : [{ fecha: c.fechaInicio, semanasTotal: c.semanasTotal }])
      .filter(h => isoADias(h.fecha) != null).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    if (!ciclos.length) continue;
    const ini = isoADias(ciclos[0].fecha); const ult = ciclos[ciclos.length - 1];
    let fin = isoADias(ult.fecha) + (Number(ult.semanasTotal) || 0) * 7;
    if (c.estado === "Activo" || c.estado === "Renovado") fin = Math.max(fin, hoy);
    if (ini <= d && d < fin) n++;
  }
  return n;
}

// ---------- Cálculos ----------
const BUCKET = { "Inbound DM": "inbound", "Inbound Comentario": "inbound", "Bienvenida": "outbound", "Otro": "outbound", "Lead Magnet": "lm" };

function leadMetrics(leads, bienvenidas, from, to) {
  const outbound = bienvenidas.reduce((s, b) => inRange(b.fecha, from, to) ? s + (Number(b.cantidad) || 0) : s, 0);
  const inbound = leads.filter(l => BUCKET[l.fuente] === "inbound" && inRange(l.fecha_creacion, from, to)).length;
  const lm = leads.filter(l => BUCKET[l.fuente] === "lm" && inRange(l.fecha_creacion, from, to)).length;
  const agOut = leads.filter(l => BUCKET[l.fuente] === "outbound" && inRange(l.fecha_agendada, from, to)).length;
  const agIn = leads.filter(l => BUCKET[l.fuente] === "inbound" && inRange(l.fecha_agendada, from, to)).length;
  const agLM = leads.filter(l => BUCKET[l.fuente] === "lm" && inRange(l.fecha_agendada, from, to)).length;
  const agendadas = agOut + agIn + agLM;
  const realizadas = leads.filter(l => inRange(l.fecha_realizada, from, to)).length;
  const cerradosL = leads.filter(l => l.etapa === "Cerrada" && inRange(l.fecha_cierre, from, to));
  return {
    outbound, agOut, indOut: outbound ? agOut / outbound : null,
    inbound, agIn, indIn: inbound ? agIn / inbound : null,
    lm, agLM, indLM: lm ? agLM / lm : null,
    agendadas, realizadas, showUp: agendadas ? realizadas / agendadas : null,
    cerradas: cerradosL.length, cierre: realizadas ? cerradosL.length / realizadas : null,
    recaudado: cerradosL.reduce((s, l) => s + (Number(l.recaudado) || 0), 0),
    contratado: cerradosL.reduce((s, l) => s + (Number(l.valor_contratado) || 0), 0),
  };
}

function gastosMes(gastos, key) { return gastos.filter(g => g.mes === key); }
function sumGastos(gastos, keys, categoria) {
  return gastos.filter(g => keys.includes(g.mes) && (!categoria || g.categoria === categoria))
    .reduce((s, g) => s + (Number(g.importe) || 0), 0);
}

function sugerencia(cat, key, gastos) {
  const tot = (k) => gastos.filter(g => g.mes === k && g.categoria === cat.nombre);
  if (cat.frecuencia === "mensual") {
    const prev = tot(shiftMes(key, -1));
    return prev.length ? round2(prev.reduce((s, g) => s + Number(g.importe || 0), 0)) : 0;
  }
  if (cat.frecuencia === "trimestral") {
    const m = Number(key.split("-")[1]);
    if (![1, 4, 7, 10].includes(m)) return 0;
    const prev = tot(shiftMes(key, -3));
    return prev.length ? round2(prev.reduce((s, g) => s + Number(g.importe || 0), 0)) : 0;
  }
  return 0;
}

// Categorías que cuentan como impuestos (para el % antes/después de impuestos)
const IMPUESTOS_POR_DEFECTO = ["IRPF", "IVA", "Autónomo"];
const esImpuesto = (c) => c.esImpuesto !== undefined ? !!c.esImpuesto : IMPUESTOS_POR_DEFECTO.includes(c.nombre);

// Métricas financieras de un conjunto de meses
function finMetrics(keys, gastos, mesesData, categorias) {
  const pubCat = (categorias.find(c => c.esPublicidad) || {}).nombre || "Publicidad";
  const rows = keys.map(k => mesesData[k] || {});
  const factVals = rows.map(r => r.facturacion).filter(v => v !== null && v !== undefined);
  const facturacion = factVals.length ? factVals.reduce((s, v) => s + Number(v), 0) : null;
  const gastosTot = sumGastos(gastos, keys);
  const tieneGastos = gastos.some(g => keys.includes(g.mes));
  const segVals = rows.map(r => r.seguidores_nuevos).filter(v => v !== null && v !== undefined);
  const segNuevos = segVals.length ? segVals.reduce((s, v) => s + Number(v), 0) : null;
  const totVals = rows.map(r => r.seguidores_totales).filter(v => v !== null && v !== undefined);
  const segTotales = totVals.length ? Number(totVals[totVals.length - 1]) : null;
  const ads = sumGastos(gastos, keys, pubCat);
  // Cash collected: lo que entra de verdad en el mes
  const cobVals = rows.map(r => r.cobrado).filter(v => v !== null && v !== undefined);
  const cobrado = cobVals.length ? cobVals.reduce((s, v) => s + Number(v), 0) : null;
  const impNombres = categorias.filter(esImpuesto).map(c => c.nombre);
  const impuestos = gastos.filter(g => keys.includes(g.mes) && impNombres.includes(g.categoria)).reduce((s, g) => s + (Number(g.importe) || 0), 0);
  const benDespues = cobrado !== null ? cobrado - gastosTot : null;
  const benAntes = cobrado !== null ? cobrado - (gastosTot - impuestos) : null;
  // Cuadro de la academia: beneficio bruto = facturación − gastos sin impuestos
  const beneficio = facturacion !== null ? facturacion - (gastosTot - impuestos) : null;
  return {
    facturacion, gastos: tieneGastos ? gastosTot : null, beneficio,
    margen: facturacion ? beneficio / facturacion : null,
    cobrado, impuestos: tieneGastos ? impuestos : null,
    devoluciones: tieneGastos ? gastos.filter(g => keys.includes(g.mes) && g.categoria === "Devoluciones" && Number(g.importe) > 0).length : null,
    gastosSinImp: tieneGastos ? gastosTot - impuestos : null,
    benAntes, benDespues,
    margenAntes: cobrado ? benAntes / cobrado : null,
    margenDespues: cobrado ? benDespues / cobrado : null,
    segNuevos, segTotales, ads: tieneGastos ? ads : null,
    cps: segNuevos ? ads / segNuevos : null,
  };
}


function avg(arr) { const v = arr.filter(x => x !== null && x !== undefined); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; }

// ---------- Cuadro de mandos ----------
// Cada fila: etiqueta, cómo calcularla para un conjunto de meses, formato y objetivo
function buildSecciones(objetivos) {
  const crm = (labelTxt, get, fmt = "int", extra = {}) => ({ label: labelTxt, crm: true, get: (f, l, c) => c ? get(c, f, l) : null, fmt, ...extra });
  return [
    { hoja: "Métricas clave", nombre: "Publicidad (atraer)", filas: [
      { label: "Nuevos seguidores", get: (f) => f.segNuevos, fmt: "int" },
      { label: "Inversión ads", get: (f) => f.ads, fmt: "eur" },
      { label: "Coste por seguidor", get: (f) => f.cps, fmt: "eur3", goal: `<${String(objetivos.cps).replace(".", ",")} €`, ok: (v) => v <= objetivos.cps },
      { label: "Seguidores totales", get: (f) => f.segTotales, fmt: "int" },
    ]},
    { hoja: "Métricas clave", nombre: "Ventas (convertir)", filas: [crm("Nº altas programa", c => c.altas)] },
    { hoja: "Métricas clave", nombre: "Finanzas (recoger)", filas: [
      { label: "Facturación total", get: (f) => f.facturacion, fmt: "eur" },
      { label: "Gastos totales (sin impuestos)", get: (f) => f.gastosSinImp, fmt: "eur" },
      { label: "Beneficio bruto", get: (f) => f.beneficio, fmt: "eur", goal: `>${objetivos.margen}%`, ok: (v, f) => f.margen !== null && f.margen * 100 >= objetivos.margen },
    ]},
    { hoja: "Métricas clave", nombre: "Servicio (entregar)", filas: [
      crm("Nº clientes activos", c => c.activos), crm("Nº clientes a renovar", c => c.aRenovar), crm("Renovaciones", c => c.renovaron),
      crm("% renovación", c => c.aRenovar ? c.renovaron / c.aRenovar : null, "pct", { goal: `>${objetivos.renovacion}%`, ok: (v) => v * 100 >= objetivos.renovacion }),
      crm("Bajas", c => c.bajas),
      { label: "Devoluciones", get: (f) => f.devoluciones, fmt: "int" },
    ]},
    { hoja: "Conversaciones", nombre: "Conversaciones", filas: [
      { label: "Outbound", get: (f, l) => l.outbound, fmt: "int" },
      { label: "Agendadas outbound", get: (f, l) => l.agOut, fmt: "int" },
      { label: "% inducción outbound", get: (f, l) => l.indOut, fmt: "pct", goal: `${objetivos.indOut}-4%`, ok: (v) => v * 100 >= objetivos.indOut },
      { label: "Inbound", get: (f, l) => l.inbound, fmt: "int" },
      { label: "Agendadas inbound", get: (f, l) => l.agIn, fmt: "int" },
      { label: "% inducción inbound", get: (f, l) => l.indIn, fmt: "pct", goal: `${objetivos.indIn}-50%`, ok: (v) => v * 100 >= objetivos.indIn },
    ]},
    { hoja: "Conversaciones", nombre: "Lead magnet (solo tuyo, no está en la academia)", extra: true, filas: [
      { label: "Lead magnet totales", get: (f, l) => l.lm, fmt: "int" },
      { label: "Agendadas LM", get: (f, l) => l.agLM, fmt: "int" },
      { label: "% inducción LM", get: (f, l) => l.indLM, fmt: "pct" },
    ]},
    { hoja: "Conversaciones", nombre: "Ventas", filas: [
      { label: "Agendadas", get: (f, l) => l.agendadas, fmt: "int" },
      { label: "Realizadas", get: (f, l) => l.realizadas, fmt: "int" },
      { label: "% show up", get: (f, l) => l.showUp, fmt: "pct", goal: `${objetivos.showUp}%`, ok: (v) => v * 100 >= objetivos.showUp },
      { label: "Cerradas", get: (f, l) => l.cerradas, fmt: "int" },
      { label: "% cierre", get: (f, l) => l.cierre, fmt: "pct", goal: `>${objetivos.cierre}%`, ok: (v) => v * 100 >= objetivos.cierre },
    ]},
    { hoja: "Conversaciones", nombre: "Recaudación", filas: [
      { label: "Recaudado", get: (f, l) => l.recaudado, fmt: "eur" },
      { label: "Contratado", get: (f, l) => l.contratado, fmt: "eur" },
      crm("Recaudado R", c => c.recaudadoR, "eur"), crm("Contratado R", c => c.contratadoR, "eur"),
      crm("Total recaudado", (c, f, l) => (l.recaudado || 0) + c.recaudadoR, "eur"),
      crm("Total contratado", (c, f, l) => (l.contratado || 0) + c.contratadoR, "eur"),
    ]},
  ];
}

// Suma del CRM para un grupo de meses (null si el CRM no está conectado)
function crmAgg(keys, doc, porMes) {
  if (!doc) return null;
  const sum = (k) => keys.reduce((s, m) => s + ((porMes[m] || {})[k] || 0), 0);
  return {
    altas: sum("altas"), aRenovar: sum("aRenovar"), renovaron: sum("renovaron"), bajas: sum("bajas"),
    recaudadoR: sum("recaudadoR"), contratadoR: sum("contratadoR"),
    activos: (() => {
      const hoyIso = new Date().toISOString().slice(0, 10);
      const fin = lastDay(keys[keys.length - 1]);
      if (fin <= hoyIso) return crmActivosEn(doc, fin);
      return `${keys[keys.length - 1]}-01` <= hoyIso ? crmActivosEn(doc, hoyIso) : null; // mes en curso: a día de hoy
    })(),
  };
}

const fmtBy = (v, f) => {
  if (v === null || v === undefined) return "—";
  if (f === "int") return fmtInt(v);
  if (f === "pct") return fmtPct(v);
  if (f === "eur3") return fmtMoney(v, 3);
  return fmtMoney(v, 2);
};
const tsvBy = (v, f) => {
  if (v === null || v === undefined) return "";
  if (f === "int") return String(Math.round(v));
  if (f === "pct") return tsvPct(v);
  if (f === "eur3") return tsvNum(v, 3);
  return tsvNum(v, 2);
};

function mesesEffDe(mesesData, crmMes) {
    const out = { ...mesesData };
    Object.entries(crmMes).forEach(([k, c]) => {
      const md = out[k] || { mes: k };
      out[k] = {
        ...md,
        cobrado: md.cobrado !== null && md.cobrado !== undefined ? md.cobrado : (c.nCobros ? round2(c.cobrado) : null),
        facturacion: md.facturacion !== null && md.facturacion !== undefined ? md.facturacion : (c.nVentas ? round2(c.facturacion) : null),
      };
    });
    return out;
}

return { DEFAULT_CATEGORIAS, DEFAULT_OBJETIVOS, MESES, MESES_LARGO, pad, mesKey, shiftMes, mesActual, mesLabel, lastDay, inRange, round2, uid, fmtMoney, fmtInt, fmtPct, fmtInput, parseNum, tsvNum, tsvPct, isoADias, diasAIso, esCuotaDeContinuacion, crmVentas, crmEventosRenovacion, crmPorMes, crmActivosEn, BUCKET, leadMetrics, gastosMes, sumGastos, sugerencia, IMPUESTOS_POR_DEFECTO, esImpuesto, finMetrics, avg, buildSecciones, crmAgg, fmtBy, tsvBy, mesesEffDe };
}
