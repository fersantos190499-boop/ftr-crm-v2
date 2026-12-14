// ─── SESIÓN DE SUPABASE (genérica) ────────────────
// El CRM habla con DOS proyectos de Supabase:
//  - el del CRM (clientes, cobros…)            → lib/auth.js
//  - el de Ventas (ftr-llamadas, ftr-finanzas) → ventas/db.js
// Cada uno tiene su propio usuario y su propia sesión guardada; esta fábrica
// evita duplicar el código de login / refresco de token.

const MARGEN_SEG = 45; // refrescar un poco antes de que caduque de verdad

function traducirError(datos) {
  const msg = datos.error_description || datos.msg || datos.error || "";
  if (/invalid login credentials/i.test(msg)) return "Email o contraseña incorrectos.";
  if (/email not confirmed/i.test(msg)) return "Esta cuenta aún no está confirmada.";
  if (/network/i.test(msg)) return "Sin conexión. Inténtalo de nuevo.";
  return msg || "No se ha podido iniciar sesión.";
}

export function crearAuth({ url, clave, claveSesion }) {
  function leerSesion() {
    try {
      return JSON.parse(localStorage.getItem(claveSesion));
    } catch {
      return null;
    }
  }
  function guardarSesion(s) {
    try {
      localStorage.setItem(claveSesion, JSON.stringify(s));
    } catch {}
  }
  function cerrarSesion() {
    try {
      localStorage.removeItem(claveSesion);
    } catch {}
  }

  async function llamarToken(grantType, cuerpo) {
    const res = await fetch(`${url}/auth/v1/token?grant_type=${grantType}`, {
      method: "POST",
      headers: { apikey: clave, "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
    });
    const datos = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(traducirError(datos));
    return datos;
  }

  function guardarDesdeRespuesta(datos, emailPrevio) {
    const sesion = {
      access_token: datos.access_token,
      refresh_token: datos.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (datos.expires_in || 3600) - MARGEN_SEG,
      email: datos.user?.email || emailPrevio || null,
    };
    guardarSesion(sesion);
    return sesion;
  }

  let refrescando = null; // un solo refresco a la vez (los tokens de refresco son de un solo uso)

  return {
    url,
    clave,
    cerrarSesion,
    emailSesion: () => leerSesion()?.email || null,
    hayaSesion: () => !!leerSesion()?.refresh_token,

    // Lanza un Error con mensaje legible si falla.
    async iniciarSesion(email, password) {
      const datos = await llamarToken("password", { email, password });
      return guardarDesdeRespuesta(datos, email);
    },

    // access_token utilizable (refrescando si hace falta), o null si no hay
    // sesión o el refresco falla (en ese caso también borra la sesión).
    async tokenValido() {
      const s = leerSesion();
      if (!s?.refresh_token) return null;
      const ahora = Math.floor(Date.now() / 1000);
      if (s.access_token && s.expires_at > ahora) return s.access_token;
      if (!refrescando) {
        refrescando = llamarToken("refresh_token", { refresh_token: s.refresh_token })
          .then((datos) => guardarDesdeRespuesta(datos, s.email).access_token)
          .catch(() => {
            cerrarSesion();
            return null;
          })
          .finally(() => {
            refrescando = null;
          });
      }
      return refrescando;
    },
  };
}
