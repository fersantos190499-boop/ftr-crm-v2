// ─── SINCRONIZACIÓN CON PROTECCIÓN CONTRA SOBRESCRITURAS ─────────────
// Problema que resuelve: si el CRM está abierto en dos sitios (móvil y
// ordenador, o dos pestañas), cada uno guardaba el documento ENTERO y el
// último en guardar borraba sin aviso lo que había hecho el otro.
//
// Solución (bloqueo optimista):
// - El documento lleva meta.rev, un contador que sube en cada guardado.
// - Solo se guarda si en Supabase sigue la revisión que cargamos
//   (`guardarSiRev`, un UPDATE condicionado: es atómico en la base de datos).
// - Si otro dispositivo guardó antes → conflicto: se descarga lo último y se
//   VUELVEN A APLICAR encima los cambios pendientes de este dispositivo (cada
//   cambio es una función doc → doc nuevo), y se reintenta. No se pierde nada
//   de ninguno de los dos lados.
//
// Sin React: así se puede probar con tests (ver test/sincro.test.js).

export const revDe = (doc) => Number(doc?.meta?.rev) || 0;

export const conRev = (doc, rev) => ({ ...doc, meta: { ...(doc?.meta || {}), rev } });

// Vuelve a aplicar los cambios pendientes, en orden, sobre el documento remoto.
export function rebasar(remoto, pendientes, normaliza) {
  return pendientes.reduce((d, fn) => normaliza(fn(d)), normaliza(remoto));
}

const MAX_INTENTOS = 5;

/**
 * deps:
 *  - cargar(): Promise<doc|null>
 *  - guardarSiRev(doc, revBase): Promise<boolean>  (false = otro guardó antes)
 *  - guardarNuevo(doc): Promise<void>               (la fila aún no tiene datos)
 *  - normaliza(doc): doc
 *  - alCambiar(doc, motivo): pinta el documento ("local" | "remoto")
 */
export function crearSincro({ cargar, guardarSiRev, guardarNuevo, normaliza, alCambiar }) {
  let doc = null; // documento que se muestra
  let revBase = null; // revisión de Supabase sobre la que trabajamos (null = fila vacía)
  let baseConocida = false; // false si la carga inicial falló (trabajando con caché)
  let pendientes = []; // cambios aún no confirmados por Supabase
  let enCurso = null; // promesa del guardado en marcha (nunca dos a la vez)

  const st = {
    get doc() {
      return doc;
    },
    get pendientes() {
      return pendientes.length;
    },
    get revBase() {
      return revBase;
    },

    // Documento de la caché local, antes de saber nada de Supabase.
    desdeCache(d) {
      doc = normaliza(d);
    },

    // Resultado de la carga inicial (remoto = null si la fila está vacía).
    iniciar(remoto) {
      baseConocida = true;
      revBase = remoto ? revDe(remoto) : null;
      if (remoto) doc = pendientes.length ? rebasar(remoto, pendientes, normaliza) : normaliza(remoto);
      else if (!doc) doc = normaliza({});
      return doc;
    },

    // Aplica un cambio local. Devuelve el documento nuevo.
    aplicar(fn) {
      const f = typeof fn === "function" ? fn : () => fn;
      pendientes.push(f);
      doc = normaliza(f(doc ?? normaliza({})));
      return doc;
    },

    // Sube los cambios pendientes. Devuelve "ok" | "nada" | lanza error.
    subir() {
      if (enCurso) return enCurso.then(() => st.subir());
      enCurso = (async () => {
        try {
          for (let i = 0; i < MAX_INTENTOS; i++) {
            if (!pendientes.length) return "nada";

            if (!baseConocida) {
              // La carga inicial falló: antes de escribir nada, saber qué hay.
              const remoto = await cargar();
              st.iniciar(remoto);
              alCambiar(doc, "remoto");
              continue;
            }

            const lote = pendientes.length;
            const nuevaRev = (revBase ?? 0) + 1;
            const aSubir = conRev(doc, nuevaRev);

            let ok;
            if (revBase === null) {
              await guardarNuevo(aSubir);
              ok = true;
            } else {
              ok = await guardarSiRev(aSubir, revBase);
            }

            if (ok) {
              revBase = nuevaRev;
              pendientes = pendientes.slice(lote);
              doc = conRev(doc, nuevaRev);
              if (!pendientes.length) return "ok";
              continue; // llegaron más cambios mientras subía
            }

            // Conflicto: otro dispositivo guardó antes. Traer lo suyo y reaplicar lo nuestro.
            const remoto = await cargar();
            revBase = remoto ? revDe(remoto) : null;
            doc = rebasar(remoto || {}, pendientes, normaliza);
            alCambiar(doc, "remoto");
          }
          throw new Error("Demasiados conflictos seguidos al guardar");
        } finally {
          enCurso = null;
        }
      })();
      return enCurso;
    },

    // Trae cambios de otros dispositivos si no hay nada nuestro pendiente.
    async refrescar() {
      if (enCurso || pendientes.length || !baseConocida) return false;
      const remoto = await cargar();
      if (enCurso || pendientes.length) return false; // el usuario tocó algo mientras tanto
      if (!remoto || revDe(remoto) === revBase) return false;
      revBase = revDe(remoto);
      doc = normaliza(remoto);
      alCambiar(doc, "remoto");
      return true;
    },
  };
  return st;
}
