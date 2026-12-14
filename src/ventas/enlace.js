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

// Distancia de edición (para erratas: Adriana / Ariadna = 2).
function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// ¿Esta palabra escrita encaja con esta palabra del nombre? (sin tildes ni mayúsculas)
// Principio de palabra ("adri"), palabra dentro ("cio" en "recio"), o errata leve.
function encaja(t, p) {
  if (p.startsWith(t)) return true;
  if (t.length >= 3 && (p.includes(t) || (p.length >= 3 && t.startsWith(p)))) return true;
  return t.length >= 5 && p.length >= 4 && distancia(t, p) <= 2;
}

// Buscador de clientes. Sin texto: TODOS (activos primero, por nombre), para poder
// elegir de la lista. Con texto: los que encajan con alguna palabra, primero los que
// encajan con más palabras.
export function buscarClientes(clientes, texto) {
  const ts = normaNombre(texto).split(" ").filter(Boolean);
  const orden = (a, b) => esActivo(b) - esActivo(a) || String(a.nombre || "").localeCompare(String(b.nombre || ""), "es");
  if (!ts.length) return [...(clientes || [])].sort(orden);
  return (clientes || [])
    .map((c) => {
      const ps = normaNombre(c.nombre).split(" ").filter(Boolean);
      return { c, n: ts.filter((t) => ps.some((p) => encaja(t, p))).length };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || orden(a.c, b.c))
    .map((x) => x.c);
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
