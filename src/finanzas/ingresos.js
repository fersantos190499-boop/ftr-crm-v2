// ─── FINANZAS: LO NUEVO DEL CRM ───────────────────
// 1) Ingresos de cada mes.
//    · Hasta octubre de 2026: igual que ftr-finanzas (lo escrito a mano manda;
//      si está vacío, lo que dicen los cobros del CRM).
//    · Desde noviembre de 2026 (CORTE_INGRESOS): CRM + "Otros ingresos"
//      (presencial y lo que no pasa por el CRM). Si un mes tiene cifra escrita
//      a mano, sigue mandando, pero se avisa para que Fer decida.
// 2) Métricas de leads del cuadro de mandos: de Ventas (mismas cifras que el
//    Resumen de Ventas) en los meses con datos de Ventas; en los anteriores, de
//    las tablas antiguas (ftr_leads / ftr_bienvenidas), como hacía ftr-finanzas.

import { mesesEffDe, round2, leadMetrics, lastDay } from "./logica.js";
import { calcular } from "../ventas/logica.js";

export const CORTE_INGRESOS = "2026-11";
export const CLAVE_OTROS = "otros_ingresos"; // fila de ftr_fin_config: { "2026-11": 350, ... }

const hay = (v) => v !== null && v !== undefined;
export const usaReglaNueva = (mes) => mes >= CORTE_INGRESOS;

// Lo que suman CRM y otros ingresos en un mes (sin mirar lo escrito a mano).
export function ingresosCalculados(crmMes, otros, mes) {
  const c = crmMes[mes];
  const o = Number(otros?.[mes]) || 0;
  const cobrado = (c && c.nCobros) || o ? round2((c && c.nCobros ? c.cobrado : 0) + o) : null;
  const facturacion = (c && c.nVentas) || o ? round2((c && c.nVentas ? c.facturacion : 0) + o) : null;
  return { cobrado, facturacion, otros: o };
}

// Datos efectivos de cada mes (lo que usan Cierre, Resultado y Cuadro).
export function mesesEfectivos(mesesData, crmMes, otros = {}) {
  const out = mesesEffDe(mesesData, crmMes);
  const meses = new Set([...Object.keys(crmMes), ...Object.keys(otros || {})]);
  for (const k of meses) {
    if (!usaReglaNueva(k)) continue;
    const md = mesesData[k] || { mes: k };
    const calc = ingresosCalculados(crmMes, otros, k);
    out[k] = {
      ...(out[k] || md),
      cobrado: hay(md.cobrado) ? md.cobrado : calc.cobrado,
      facturacion: hay(md.facturacion) ? md.facturacion : calc.facturacion,
    };
  }
  return out;
}

// Meses desde noviembre de 2026 con cifra escrita a mano que no cuadra con CRM + otros.
export function conflictosIngresos(mesesData, crmMes, otros = {}) {
  const out = [];
  for (const [k, md] of Object.entries(mesesData)) {
    if (!usaReglaNueva(k)) continue;
    const calc = ingresosCalculados(crmMes, otros, k);
    for (const campo of ["cobrado", "facturacion"]) {
      if (hay(md[campo]) && round2(md[campo]) !== round2(calc[campo] ?? 0))
        out.push({ mes: k, campo, manual: md[campo], calculado: calc[campo] ?? 0 });
    }
  }
  return out.sort((a, b) => a.mes.localeCompare(b.mes) || a.campo.localeCompare(b.campo));
}

// ── Leads del cuadro de mandos ──

// ¿Hay datos de Ventas ese mes? (llamadas, inbound de WhatsApp o totales del mes)
export function tieneVentas(V, mes) {
  if (!V) return false;
  const en = (d) => !!d && d.slice(0, 7) === mes;
  return (
    V.llamadas.some((c) => en(c.fecha_agendada) || en(c.fecha_llamada) || en(c.fecha_cierre)) ||
    V.wa.some((w) => en(w.fecha)) ||
    V.meses.some((m) => m.mes === mes)
  );
}

// Conteos de un mes (sumables entre meses). `baseShow` es el divisor del % show up:
// Ventas → realizadas + no show (como en su Resumen); tablas antiguas → agendadas (como ftr-finanzas).
export function conteosMes({ V, leads, bienvenidas }, mes) {
  if (tieneVentas(V, mes)) {
    const r = calcular(V, [mes]);
    return {
      fuente: "ventas",
      outbound: r.outbound, agOut: r.agOut, inbound: r.inbound, agIn: r.agIn, lm: r.lm, agLM: r.agLM,
      agendadas: r.agendadas, realizadas: r.realizadas, baseShow: r.realizadas + r.noshow,
      cerradas: r.cerradas, recaudado: r.recaudado, contratado: r.contratado,
    };
  }
  const l = leadMetrics(leads || [], bienvenidas || [], `${mes}-01`, lastDay(mes));
  return {
    fuente: "antigua",
    outbound: l.outbound, agOut: l.agOut, inbound: l.inbound, agIn: l.agIn, lm: l.lm, agLM: l.agLM,
    agendadas: l.agendadas, realizadas: l.realizadas, baseShow: l.agendadas,
    cerradas: l.cerradas, recaudado: l.recaudado, contratado: l.contratado,
  };
}

const div = (a, b) => (b ? a / b : null);

// Mismo formato que leadMetrics de ftr-finanzas, para un grupo de meses.
export function metricasLeads(fuentes, meses) {
  const s = { outbound: 0, agOut: 0, inbound: 0, agIn: 0, lm: 0, agLM: 0, agendadas: 0, realizadas: 0, baseShow: 0, cerradas: 0, recaudado: 0, contratado: 0 };
  const origen = new Set();
  for (const m of meses) {
    const c = conteosMes(fuentes, m);
    origen.add(c.fuente);
    for (const k of Object.keys(s)) s[k] += c[k] || 0;
  }
  return {
    ...s,
    recaudado: round2(s.recaudado),
    contratado: round2(s.contratado),
    indOut: div(s.agOut, s.outbound),
    indIn: div(s.agIn, s.inbound),
    indLM: div(s.agLM, s.lm),
    showUp: div(s.realizadas, s.baseShow),
    cierre: div(s.cerradas, s.realizadas),
    origen: [...origen],
  };
}
