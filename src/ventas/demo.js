// Datos inventados para el modo demo (?demo en la URL). Mismos casos que la
// demo de ftr-llamadas: sirven para probar sin tocar datos reales.

import { hoyISO, sumaDias } from "./logica.js";

export function demoInicial() {
  const t = hoyISO();
  const d = (n) => sumaDias(t, n);
  const m = t.slice(0, 7);
  const pm = sumaDias(m + "-01", -1).slice(0, 7);
  return {
    ftr_lead_magnets: [
      "Test del corredor",
      "Detector del Corredor Estancado",
      "Calculadora de déficit",
      "Guía Maratón de Valencia",
      "Guía 21K",
      "Checklist nutrición en carrera",
      "Día de carga de hidratos",
      "5 mejores desayunos",
      "Otro",
    ].map((nombre, orden) => ({ nombre, activo: true, orden })),
    ftr_llamadas: [
      { id: "a1", nombre: "Laura Demo", contacto: "@laura", canal: "Instagram", origen: "Inbound", fecha_agendada: d(-3), fecha_llamada: d(-1), estado: "Agendada", contratado: 0, recaudado: 0 },
      { id: "a2", nombre: "Pedro Demo", contacto: "+34 600 123 456", canal: "WhatsApp", origen: "Inbound", fuente: "Lead Magnet", lead_magnet: "Guía 21K", fecha_agendada: d(-2), fecha_llamada: d(2), estado: "Agendada", contratado: 0, recaudado: 0 },
      { id: "a3", nombre: "Ana Demo", contacto: "@ana", canal: "Instagram", origen: "Lead Magnet", lead_magnet: "Test del corredor", fecha_agendada: d(-5), fecha_llamada: d(-4), estado: "Cerrada", plan: "6 meses", contratado: 697, recaudado: 697, fecha_cierre: d(-4) },
      { id: "a4", nombre: "Migrado Demo", contacto: "@mig", canal: "Instagram", origen: "Outbound", fecha_agendada: d(-6), fecha_llamada: d(-5), estado: "No cerrada", motivo: "Dinero", fecha_cierre: d(-5), contratado: 0, recaudado: 0, revisar: true },
      { id: "a5", nombre: "Sergio Demo", contacto: "@sergio_10k", canal: "Instagram", origen: "Inbound", fuente: "Referido", fecha_agendada: d(-1), fecha_llamada: d(1), estado: "Agendada", contratado: 0, recaudado: 0 },
      { id: "a6", nombre: "Carla Demo", contacto: "+34 611 222 333", canal: "WhatsApp", origen: "Inbound", fuente: "Link bio", fecha_agendada: d(-4), fecha_llamada: d(-2), estado: "Realizada", contratado: 0, recaudado: 0 },
      { id: "a7", nombre: "Jorge Demo", contacto: "@jorge", canal: "Instagram", origen: "Inbound", fecha_agendada: d(-7), fecha_llamada: d(-6), estado: "Cerrada", plan: "3 meses", contratado: 447, recaudado: 447, fecha_cierre: d(-6) },
      { id: "b1", nombre: "Marta Demo", contacto: "@marta", canal: "Instagram", origen: "Inbound", fecha_agendada: pm + "-10", fecha_llamada: pm + "-12", estado: "Cerrada", plan: "6 meses", contratado: 697, recaudado: 697, fecha_cierre: pm + "-12" },
      { id: "b2", nombre: "Luis Demo", contacto: "+34 612 345 678", canal: "WhatsApp", origen: "Inbound", fuente: "Link bio", fecha_agendada: pm + "-14", fecha_llamada: pm + "-15", estado: "No cerrada", motivo: "No es el momento", fecha_cierre: pm + "-15", contratado: 0, recaudado: 0 },
      { id: "b3", nombre: "Rosa Demo", contacto: "@rosa.run", canal: "Instagram", origen: "Outbound", fecha_agendada: pm + "-20", fecha_llamada: pm + "-21", estado: "No show", contratado: 0, recaudado: 0 },
    ],
    ftr_wa_inbounds: [
      { id: 1, fecha: t, fuente: "Link bio" },
      { id: 2, fecha: t, fuente: "Lead Magnet", lead_magnet: "Guía 21K" },
      { id: 3, fecha: d(-1), fuente: "Referido" },
      { id: 7, fecha: t, fuente: "Sin dato", tipo: "propuesta" },
      { id: 8, fecha: d(-2), fuente: "Sin dato", tipo: "enlace" },
      { id: 20, tipo: "inbound", nombre: "Nuria WA", telefono: "+34 655 111 222", fuente: "Link bio", fecha: t },
      { id: 21, tipo: "inbound", nombre: "Raúl WA", telefono: "+34 655 333 444", fuente: "Lead Magnet", lead_magnet: "Guía 21K", fecha: d(-1), fecha_propuesta: d(-1) },
      { id: 22, tipo: "inbound", nombre: "Pedro Demo", telefono: "+34 600 123 456", fuente: "Lead Magnet", lead_magnet: "Guía 21K", fecha: d(-3), fecha_propuesta: d(-3), fecha_enlace: d(-2), llamada_id: "a2" },
      { id: 23, tipo: "inbound", nombre: "Antiguo WA", telefono: "+34 699 000 111", fuente: "Referido", fecha: d(-20), fecha_propuesta: d(-19) },
    ],
    ftr_totales_mes: [
      { mes: m, ig_inbound: 10, ig_outbound: 300, ig_lm: 20, recaudado_r: 1200, contratado_r: 1394, prop_inbound: 9, prop_outbound: 6, prop_lm: 4, enl_inbound: 5, enl_outbound: 3, enl_lm: 2 },
      { mes: pm, ig_inbound: 14, ig_outbound: 520, ig_lm: 25, recaudado_r: 900, contratado_r: 900, prop_inbound: 7, prop_outbound: 9, prop_lm: 5, enl_inbound: 4, enl_outbound: 4, enl_lm: 2 },
    ],
    ...demoFinanzas(m, pm),
    ftr_historico: [
      { id: "h1", nombre: "Lead antiguo", contacto: "@antiguo", canal: "Instagram", fuente: "Inbound DM", etapa: "Sin respuesta", fecha: d(-40) },
      { id: "h3", nombre: "Elena Demo", contacto: "@elena.10k", canal: "Instagram", fuente: "Lead Magnet", etapa: "Setter", categoria: "Frío", fecha: d(-3), observaciones: "Enlace enviado sin reservar (setter)" },
      { id: "h2", nombre: "Otro lead", contacto: "+34 622 000 000", canal: "WhatsApp", fuente: "Inbound DM", etapa: "No cualifica", fecha: d(-30), observaciones: "Quería solo entrenamiento" },
    ],
  };
}

// Finanzas de demo: gastos y datos de los dos últimos meses + leads antiguos de hace un año.
function demoFinanzas(m, pm) {
  const gasto = (mes, categoria, importe, nota = null) => ({ id: mes + categoria + importe, mes, categoria, importe, nota });
  const g = (mes, f) => [
    gasto(mes, "Autónomo", 294),
    gasto(mes, "Servicios", 86.4 * f),
    gasto(mes, "Gestor", 60),
    gasto(mes, "Publicidad", 420 * f),
    gasto(mes, "Comisiones", 38.2 * f),
  ];
  const y = Number(m.slice(0, 4)) - 1;
  return {
    ftr_fin_gastos: [...g(pm, 1), gasto(pm, "Otros", 85.5, "Fontanero"), ...g(m, 1.1)],
    ftr_fin_mes: [
      { mes: pm, cobrado: null, facturacion: null, seguidores_nuevos: 1800, seguidores_totales: 39100 },
      { mes: m, seguidores_nuevos: 900, seguidores_totales: 40000 },
    ],
    ftr_fin_config: [{ clave: "otros_ingresos", valor: { [pm]: 240 } }],
    ftr_leads: [
      { fuente: "Inbound DM", etapa: "Cerrada", fecha_creacion: `${y}-11-03`, fecha_agendada: `${y}-11-05`, fecha_realizada: `${y}-11-08`, fecha_cierre: `${y}-11-08`, valor_contratado: 697, recaudado: 697 },
      { fuente: "Bienvenida", etapa: "Perdida", fecha_creacion: `${y}-11-10`, fecha_agendada: `${y}-11-12`, fecha_realizada: `${y}-11-14` },
    ],
    ftr_bienvenidas: [{ fecha: `${y}-11-15`, cantidad: 240 }],
  };
}
