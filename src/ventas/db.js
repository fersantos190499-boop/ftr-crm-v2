// ─── BASE DE DATOS DE VENTAS ──────────────────────
// Conecta con el MISMO proyecto de Supabase que usan ftr-llamadas y
// ftr-finanzas (fjtvgwxebyaanbbxbnmy). No se copia nada: el CRM lee y escribe
// en sus tablas, así que las dos apps ven siempre lo mismo durante la
// transición. Cada cambio es una fila (no el documento entero), así que dos
// dispositivos no se pisan entre sí.
//
// Modo demo: añade ?demo a la URL → datos inventados en memoria, sin tocar nada.

import { crearAuth } from "../lib/authSupabase.js";
import { demoInicial } from "./demo.js";

export const authVentas = crearAuth({
  url: "https://fjtvgwxebyaanbbxbnmy.supabase.co",
  clave:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZqdHZnd3hlYnlhYW5iYnhibm15Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYxMTE2NTQsImV4cCI6MjEwMTY4NzY1NH0.OkNHGLHLp-PhAL0cj77H23NR-ZBdjIEQTqed07Vp5qU",
  claveSesion: "ftr_crm_v2_sesion_ventas",
});

export const DEMO = typeof location !== "undefined" && new URLSearchParams(location.search).has("demo");

export const TABLAS = ["ftr_llamadas", "ftr_wa_inbounds", "ftr_totales_mes", "ftr_historico", "ftr_lead_magnets"];
// Finanzas vive en el mismo proyecto (mismas tablas que la app ftr-finanzas).
export const TABLAS_FIN = ["ftr_fin_gastos", "ftr_fin_mes", "ftr_fin_config"];
// Tablas antiguas de leads: solo lectura, para meses anteriores a Ventas en el cuadro de mandos.
export const TABLAS_LEADS_ANTIGUAS = ["ftr_leads", "ftr_bienvenidas"];
const CLAVES = {
  ftr_llamadas: "id",
  ftr_wa_inbounds: "id",
  ftr_totales_mes: "mes",
  ftr_historico: "id",
  ftr_lead_magnets: "nombre",
  ftr_fin_gastos: "id",
  ftr_fin_mes: "mes",
  ftr_fin_config: "clave",
};

export class SinSesion extends Error {
  constructor() {
    super("Sin sesión en Ventas");
  }
}

async function cabeceras(extra = {}) {
  const token = await authVentas.tokenValido();
  if (!token) throw new SinSesion();
  return { apikey: authVentas.clave, Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...extra };
}

async function pedir(ruta, opciones = {}) {
  const res = await fetch(`${authVentas.url}/rest/v1/${ruta}`, opciones);
  if (res.status === 401) {
    authVentas.cerrarSesion();
    throw new SinSesion();
  }
  if (!res.ok) {
    const cuerpo = await res.json().catch(() => ({}));
    throw new Error(cuerpo.message || `Error ${res.status} en ${ruta.split("?")[0]}`);
  }
  return res.status === 204 ? null : res.json();
}

const filtroClave = (t, valor) => `${CLAVES[t]}=eq.${encodeURIComponent(valor)}`;

// ── Modo demo: una "base de datos" en memoria ──
let demoDB = null;
const copia = (x) => JSON.parse(JSON.stringify(x));
const uid = () => Math.random().toString(36).slice(2, 12);
function tablaDemo(t) {
  if (!demoDB) demoDB = demoInicial();
  return (demoDB[t] = demoDB[t] || []);
}

export const db = {
  async todas(t) {
    if (DEMO) return copia(tablaDemo(t));
    let out = [];
    for (let desde = 0; ; desde += 1000) {
      const filas = await pedir(`${t}?select=*`, {
        headers: await cabeceras({ Range: `${desde}-${desde + 999}`, "Range-Unit": "items" }),
      });
      out = out.concat(filas);
      if (filas.length < 1000) return out;
    }
  },

  async insertar(t, fila) {
    if (DEMO) {
      const r = { ...fila };
      if (CLAVES[t] === "id" && r.id == null) r.id = t === "ftr_wa_inbounds" ? Date.now() + Math.random() : uid();
      tablaDemo(t).push(r);
      return copia(r);
    }
    const filas = await pedir(t, {
      method: "POST",
      headers: await cabeceras({ Prefer: "return=representation" }),
      body: JSON.stringify(fila),
    });
    return filas[0];
  },

  async actualizar(t, clave, cambios) {
    if (DEMO) {
      const r = tablaDemo(t).find((x) => String(x[CLAVES[t]]) === String(clave));
      Object.assign(r, cambios);
      return copia(r);
    }
    const filas = await pedir(`${t}?${filtroClave(t, clave)}`, {
      method: "PATCH",
      headers: await cabeceras({ Prefer: "return=representation" }),
      body: JSON.stringify(cambios),
    });
    if (!filas.length) throw new Error("No se ha encontrado la ficha (¿la borraron desde otro sitio?)");
    return filas[0];
  },

  async guardar(t, fila) {
    if (DEMO) {
      const k = CLAVES[t];
      const r = tablaDemo(t).find((x) => x[k] === fila[k]);
      if (r) Object.assign(r, fila);
      else tablaDemo(t).push({ ...fila });
      return copia(r || fila);
    }
    const filas = await pedir(t, {
      method: "POST",
      headers: await cabeceras({ Prefer: "resolution=merge-duplicates,return=representation" }),
      body: JSON.stringify(fila),
    });
    return filas[0];
  },

  async borrar(t, clave) {
    if (DEMO) {
      demoDB[t] = tablaDemo(t).filter((x) => String(x[CLAVES[t]]) !== String(clave));
      return;
    }
    await pedir(`${t}?${filtroClave(t, clave)}`, { method: "DELETE", headers: await cabeceras() });
  },
};
