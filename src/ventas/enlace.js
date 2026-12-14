// ─── ENLACE VENTAS ↔ CLIENTES ─────────────────────
// Une una llamada de venta cerrada (tabla ftr_llamadas, Supabase de Ventas)
// con su cliente del CRM. El enlace se guarda SOLO en el cliente
// (`cliente.venta.id` = id de la llamada): las tablas de Ventas no se tocan,
// así ftr-llamadas sigue funcionando igual.

import { esActivo } from "../lib/estado.js";
import { telKey, lunesDe, sumaDias } from "./logica.js";

// Plan de la venta → modalidad del CRM. "Mes de prueba" entra como prueba.
const PLAN_A_MODALIDAD = {
  "3 meses": "3 meses",
  "6 meses": "6 meses",
  "6+1 meses": "6+1 meses",
  "Programa anual": "12 meses",
  "12 meses": "12 meses",
};

// Lo que el cliente guarda de su venta (para ver de dónde vino).
export function ventaDeLlamada(l) {
  return {
    id: String(l.id),
    fechaCierre: l.fecha_cierre || l.fecha_llamada || null,
    canal: l.canal || null,
    origen: l.origen || null,
    fuente: l.fuente && l.fuente !== "Sin dato" ? l.fuente : null,
    leadMagnet: l.lead_magnet || null,
    contacto: l.contacto || null,
    plan: l.plan || null,
    contratado: Number(l.contratado) || 0,
    recaudado: Number(l.recaudado) || 0,
  };
}

// Valores iniciales del alta a partir de la venta. Todo se puede cambiar en el formulario.
export function altaDesdeVenta(l) {
  const contratado = Number(l.contratado) || 0;
  const recaudado = Number(l.recaudado) || 0;
  const prueba = l.plan === "Mes de prueba";
  const fecha = l.fecha_cierre || l.fecha_llamada || null;
  // Si pagó menos de lo contratado, es a plazos: nº de cuotas ≈ contratado / primer pago.
  const fraccionado = !prueba && recaudado > 0 && recaudado < contratado;
  const numCuotas = fraccionado ? Math.min(12, Math.max(2, Math.round(contratado / recaudado))) : 3;
  return {
    nombre: (l.nombre || "").trim(),
    modalidad: PLAN_A_MODALIDAD[l.plan] || "3 meses",
    prueba,
    importe: contratado || "",
    fechaInicio: fecha,
    fechaPago: fecha,
    fraccionado,
    numCuotas: String(numCuotas),
    primeraCobrada: recaudado > 0 || contratado === 0,
  };
}

// Cliente ya enlazado a esta llamada (o null).
export function clienteDeVenta(clientes, ventaId) {
  const id = String(ventaId);
  return (clientes || []).find((c) => c.venta?.id === id) || null;
}

// Mapa id de llamada → cliente, para pintar muchas tarjetas sin recorrer la lista cada vez.
export function mapaVentas(clientes) {
  const m = new Map();
  for (const c of clientes || []) if (c.venta?.id) m.set(c.venta.id, c);
  return m;
}

// Nombre comparable: sin tildes, minúsculas, espacios simples.
export const normaNombre = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-zñ0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// ¿Esta persona ya es (o fue) cliente? Busca por teléfono/usuario de su venta y por nombre.
// Nombre: igual entero, o mismas dos primeras palabras (nombre + apellido) si ambos tienen 2+.
export function coincidenciasCliente(clientes, { nombre, contacto }) {
  const n = normaNombre(nombre);
  const p = n.split(" ");
  const tel = telKey(contacto);
  const usuario = String(contacto || "").trim().toLowerCase().replace(/^@/, "");
  const out = [];
  for (const c of clientes || []) {
    let motivo = null;
    const cc = c.venta?.contacto;
    if (cc) {
      if (tel.length >= 9 && telKey(cc) === tel) motivo = "mismo teléfono";
      else if (usuario && !/\d{6}/.test(usuario) && String(cc).trim().toLowerCase().replace(/^@/, "") === usuario)
        motivo = "mismo usuario";
    }
    if (!motivo && n) {
      const q = normaNombre(c.nombre).split(" ");
      if (q.join(" ") === n) motivo = "mismo nombre";
      else if (p.length >= 2 && q.length >= 2 && p[0] === q[0] && p[1] === q[1]) motivo = "nombre parecido";
      // Mismo apellido y misma inicial (p. ej. Adriana / Ariadna Recio): posible errata
      else if (p.length >= 2 && q.length >= 2 && p[p.length - 1].length >= 4 && q.includes(p[p.length - 1]) && p[0][0] === q[0][0])
        motivo = "mismo apellido";
    }
    if (motivo) out.push({ cliente: c, motivo, activo: esActivo(c) });
  }
  // Primero los activos, luego por fuerza de la coincidencia
  const peso = { "mismo teléfono": 0, "mismo usuario": 0, "mismo nombre": 1, "nombre parecido": 2, "mismo apellido": 3 };
  return out.sort((a, b) => b.activo - a.activo || peso[a.motivo] - peso[b.motivo]);
}

// Buscador de clientes por nombre: todas las palabras escritas tienen que estar
// (sin tildes ni mayúsculas, vale el principio de la palabra: "adri rec").
export function buscarClientes(clientes, texto, max = 8) {
  const ts = normaNombre(texto).split(" ").filter(Boolean);
  if (!ts.length) return [];
  return (clientes || [])
    .filter((c) => {
      const ps = normaNombre(c.nombre).split(" ");
      return ts.every((t) => ps.some((p) => p.startsWith(t)));
    })
    .sort((a, b) => esActivo(b) - esActivo(a) || a.nombre.localeCompare(b.nombre))
    .slice(0, max);
}

// Texto corto para avisar: "Ya es cliente activa: Ana López (mismo nombre)".
export function textoCoincidencia({ cliente, motivo, activo }) {
  return `${activo ? "Ya es cliente" : `Fue cliente (${cliente.estado.toLowerCase()})`}: ${cliente.nombre} · ${motivo}`;
}

// Días a mirar hacia atrás para avisar de ventas cerradas sin dar de alta.
export const DIAS_SIN_ALTA = 30;

// Lo de Ventas que entra en la pestaña Semana (semana = lunes a domingo, como el resto de Semana).
export function ventasDeLaSemana(V, clientes, hoy) {
  const dom = sumaDias(lunesDe(hoy), 6);
  const enlazadas = mapaVentas(clientes);
  const desde = sumaDias(hoy, -DIAS_SIN_ALTA);
  const pendientes = V.llamadas
    .filter((c) => (c.estado === "Agendada" && (!c.fecha_llamada || c.fecha_llamada <= hoy)) || c.estado === "Realizada")
    .sort((a, b) => (a.fecha_llamada || "").localeCompare(b.fecha_llamada || ""));
  const proximas = V.llamadas
    .filter((c) => c.estado === "Agendada" && c.fecha_llamada && c.fecha_llamada > hoy && c.fecha_llamada <= dom)
    .sort((a, b) => a.fecha_llamada.localeCompare(b.fecha_llamada));
  const sinAlta = V.llamadas
    .filter((c) => c.estado === "Cerrada" && (c.fecha_cierre || c.fecha_llamada || "") >= desde && !enlazadas.has(String(c.id)))
    .sort((a, b) => (a.fecha_cierre || "").localeCompare(b.fecha_cierre || ""));
  return { pendientes, proximas, sinAlta, total: pendientes.length + proximas.length + sinAlta.length };
}
