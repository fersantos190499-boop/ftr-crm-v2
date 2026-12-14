// ─── AUTENTICACIÓN DEL CRM (Supabase Auth) ────────
// Protege el CRM con un inicio de sesión real: sin iniciar sesión, la base de
// datos rechaza la lectura/escritura (ver política RLS en Supabase — solo
// usuarios autenticados). La clave "anon" sigue siendo pública por diseño
// (va en el navegador): lo que protege los datos es la política + el login.
// La lógica de sesión vive en lib/authSupabase.js (compartida con Ventas).

import { crearAuth } from "./authSupabase.js";

const auth = crearAuth({
  url: "https://duwcvzlcxdcbyvlxibrv.supabase.co",
  clave:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR1d2N2emxjeGRjYnl2bHhpYnJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ2MzUzNTUsImV4cCI6MjEwMDIxMTM1NX0.F_gLyBH7oL5T8KOg3N1GUndBoPhS4k17AYLrZWlDCDc",
  claveSesion: "ftr_crm_v2_sesion",
});

export const iniciarSesion = auth.iniciarSesion;
export const tokenValido = auth.tokenValido;
export const cerrarSesion = auth.cerrarSesion;
export const emailSesion = auth.emailSesion;
