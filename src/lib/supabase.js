// ─── SUPABASE ─────────────────────────────────────
// Mismo proyecto que el CRM anterior, TABLA NUEVA y VACÍA: ftr_crm (fila id=1,
// columna data JSONB). No se toca la tabla ftr_data del CRM viejo.
// La clave "anon" es pública por diseño (va en el navegador, igual que antes);
// lo que de verdad protege los datos es la política RLS (solo autenticados) +
// el token de la usuaria que ha iniciado sesión (ver lib/auth.js).

import { tokenValido } from "./auth.js";

const SUPABASE_URL = "https://duwcvzlcxdcbyvlxibrv.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR1d2N2emxjeGRjYnl2bHhpYnJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2MzUzNTUsImV4cCI6MjEwMDIxMTM1NX0.F_gLyBH7oL5T8KOg3N1GUndBoPhS4k17AYLrZWlDCDc";

const TABLA = "ftr_crm";
// Fila 1 = datos reales. En desarrollo se puede apuntar a otra fila (p. ej. 2)
// con VITE_FILA_ID para no tocar los datos de producción al hacer pruebas.
const FILA_ID = Number(import.meta.env.VITE_FILA_ID) || 1;

async function cabeceras() {
  const token = await tokenValido();
  return {
    apikey: SUPABASE_ANON_KEY,
    // Con sesión: el token de la usuaria (RLS ve auth.role()='authenticated').
    // Sin sesión: la propia clave anon, que la política ya no acepta.
    Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
  };
}

// Devuelve el objeto `data` de la fila, o null si la fila aún no tiene datos.
export async function cargar() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLA}?id=eq.${FILA_ID}&select=data`, {
    headers: await cabeceras(),
  });
  if (!res.ok) throw new Error(`Supabase cargar ${res.status}`);
  const filas = await res.json();
  const data = filas[0]?.data;
  return data && typeof data === "object" ? data : null;
}

// Guarda SOLO si en Supabase sigue la revisión `revBase` (meta.rev).
// Es un único UPDATE con la condición en el WHERE, así que es atómico:
// si otro dispositivo guardó antes, no toca nada y devuelve false.
export async function guardarSiRev(data, revBase) {
  const filtroRev = revBase ? `eq.${revBase}` : "is.null";
  const url = `${SUPABASE_URL}/rest/v1/${TABLA}?id=eq.${FILA_ID}&data->meta->>rev=${filtroRev}&select=id`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: { ...(await cabeceras()), Prefer: "return=representation" },
    body: JSON.stringify({ data, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`Supabase guardar ${res.status}`);
  const filas = await res.json();
  return filas.length === 1;
}

// Upsert de la fila con el documento completo (solo cuando la fila aún no tiene datos).
export async function guardar(data) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLA}`, {
    method: "POST",
    headers: { ...(await cabeceras()), Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: FILA_ID, data, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`Supabase guardar ${res.status}`);
}
