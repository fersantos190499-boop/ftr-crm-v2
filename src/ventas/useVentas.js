// ─── ESTADO DE VENTAS ─────────────────────────────
// Carga las tablas de Ventas y ofrece las acciones de ftr-llamadas (cada una
// guarda su fila en Supabase y actualiza la pantalla, con "Deshacer" donde la
// app original lo tenía).

import { useCallback, useEffect, useRef, useState } from "react";
import { db, TABLAS, SinSesion, DEMO, authVentas } from "./db.js";
import { hoyISO, filaLlamada, leadParaLlamada, PLANES } from "./logica.js";

const VACIO = { llamadas: [], wa: [], meses: [], historico: [], lms: [] };
const CAMPO = {
  ftr_llamadas: "llamadas",
  ftr_wa_inbounds: "wa",
  ftr_totales_mes: "meses",
  ftr_historico: "historico",
  ftr_lead_magnets: "lms",
};
const CLAVE = { ftr_llamadas: "id", ftr_wa_inbounds: "id", ftr_totales_mes: "mes", ftr_historico: "id", ftr_lead_magnets: "nombre" };

export function useVentas() {
  const [V, setV] = useState(VACIO);
  const [estado, setEstado] = useState(() => (DEMO || authVentas.hayaSesion() ? "cargando" : "sinSesion"));
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState(null); // { msg, deshacer? }
  const timerAviso = useRef(null);
  const ocupado = useRef(0); // guardados en marcha: no recargar encima

  const avisar = useCallback((msg, deshacer) => {
    if (timerAviso.current) clearTimeout(timerAviso.current);
    setAviso({ msg, deshacer });
    timerAviso.current = setTimeout(() => setAviso(null), deshacer ? 6000 : 2500);
  }, []);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setEstado("cargando");
    try {
      const filas = await Promise.all(TABLAS.map((t) => db.todas(t)));
      const nuevo = {};
      TABLAS.forEach((t, i) => (nuevo[CAMPO[t]] = filas[i]));
      nuevo.lms.sort((a, b) => a.orden - b.orden);
      setV(nuevo);
      setEstado("listo");
    } catch (e) {
      if (e instanceof SinSesion) setEstado("sinSesion");
      else if (!silencioso) {
        setError(e.message || String(e));
        setEstado("error");
      }
    }
  }, []);

  useEffect(() => {
    if (estado === "cargando") cargar();
    // Al volver a la pestaña: recargar (por si cambiaste algo desde el móvil o desde ftr-llamadas)
    const alVolver = () => {
      if (document.visibilityState === "visible" && !ocupado.current) cargar(true);
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Escrituras: siempre por fila, y la pantalla se actualiza con lo que devuelve Supabase ──
  const fijar = (t, fila) =>
    setV((v) => {
      const k = CLAVE[t];
      const lista = v[CAMPO[t]];
      const i = lista.findIndex((x) => String(x[k]) === String(fila[k]));
      const nueva = i >= 0 ? lista.map((x, j) => (j === i ? { ...x, ...fila } : x)) : [...lista, fila];
      if (t === "ftr_lead_magnets") nueva.sort((a, b) => a.orden - b.orden);
      return { ...v, [CAMPO[t]]: nueva };
    });
  const quitar = (t, clave) =>
    setV((v) => ({ ...v, [CAMPO[t]]: v[CAMPO[t]].filter((x) => String(x[CLAVE[t]]) !== String(clave)) }));

  // Ejecuta una escritura mostrando un error legible si falla. Devuelve true si fue bien.
  const seguro = useCallback(async (fn) => {
    ocupado.current++;
    try {
      await fn();
      return true;
    } catch (e) {
      console.error(e);
      if (e instanceof SinSesion) setEstado("sinSesion");
      else window.alert(`No se ha podido guardar: ${e.message || e}\n\nRevisa tu conexión y vuelve a intentarlo.`);
      return false;
    } finally {
      ocupado.current--;
    }
  }, []);

  const actualizar = async (t, clave, cambios) => {
    const fila = await db.actualizar(t, clave, cambios);
    fijar(t, fila);
    return fila;
  };
  const insertar = async (t, fila) => {
    const r = await db.insertar(t, fila);
    fijar(t, r);
    return r;
  };
  const borrar = async (t, clave) => {
    await db.borrar(t, clave);
    quitar(t, clave);
  };

  // ── Acciones (mismo comportamiento que ftr-llamadas) ──
  const hoy = hoyISO();
  const acciones = {
    async estadoRapido(c, estado) {
      const prev = { estado: c.estado, fecha_llamada: c.fecha_llamada ?? null };
      await seguro(async () => {
        const patch = { estado };
        if (!c.fecha_llamada) patch.fecha_llamada = hoy;
        await actualizar("ftr_llamadas", c.id, patch);
        avisar(`${c.nombre}: ${estado}`, () => seguro(() => actualizar("ftr_llamadas", c.id, prev)));
      });
    },

    cerrar: (c, { plan, contratado, recaudado, fecha_cierre }) =>
      seguro(async () => {
        await actualizar("ftr_llamadas", c.id, {
          estado: "Cerrada",
          plan,
          contratado: +contratado || 0,
          recaudado: +recaudado || 0,
          fecha_cierre: fecha_cierre || hoy,
          fecha_llamada: c.fecha_llamada || hoy,
          motivo: null,
        });
        avisar("Venta registrada");
      }),

    noCerrar: (c, motivo, detalle) =>
      seguro(async () => {
        await actualizar("ftr_llamadas", c.id, {
          estado: "No cerrada",
          motivo: detalle ? `${motivo}: ${detalle}` : motivo,
          fecha_cierre: hoy,
          fecha_llamada: c.fecha_llamada || hoy,
          plan: null,
          contratado: 0,
          recaudado: 0,
        });
        avisar("Guardado");
      }),

    // form = valores del formulario; original = llamada editada (o null); pref = datos de origen (_waId, _histId)
    guardarLlamada: (form, original, pref = {}) =>
      seguro(async () => {
        const row = filaLlamada(form, original, hoy);
        if (original) {
          await actualizar("ftr_llamadas", original.id, row);
          avisar("Guardado");
          return;
        }
        const r = await insertar("ftr_llamadas", row);
        if (pref._histId) await actualizar("ftr_historico", pref._histId, { recontactado: true });
        if (r.canal === "WhatsApp") {
          // Une la llamada con su lead de WhatsApp, o lo crea para que el inbound cuente.
          const f = r.fecha_agendada || hoy;
          const w = leadParaLlamada(V, r.contacto, pref._waId);
          if (w) {
            await actualizar("ftr_wa_inbounds", w.id, {
              llamada_id: String(r.id),
              fecha_propuesta: w.fecha_propuesta || f,
              fecha_enlace: w.fecha_enlace || f,
              descartado: false,
            });
          } else if (form.contarComoInbound) {
            await insertar("ftr_wa_inbounds", {
              tipo: "inbound",
              nombre: r.nombre,
              telefono: r.contacto,
              fuente: r.fuente || "Sin dato",
              lead_magnet: r.lead_magnet || null,
              fecha: f,
              fecha_propuesta: f,
              fecha_enlace: f,
              llamada_id: String(r.id),
            });
          }
        }
        avisar("Llamada registrada");
      }),

    borrarLlamada: (c) =>
      seguro(async () => {
        await borrar("ftr_llamadas", c.id);
        for (const w of V.wa.filter((x) => x.llamada_id && String(x.llamada_id) === String(c.id))) {
          await actualizar("ftr_wa_inbounds", w.id, { llamada_id: null });
        }
        avisar("Ficha borrada");
      }),

    async avanzarWA(w, patch, msg) {
      const prev = {};
      Object.keys(patch).forEach((k) => (prev[k] = w[k] ?? null));
      await seguro(async () => {
        await actualizar("ftr_wa_inbounds", w.id, patch);
        avisar(`${w.nombre}: ${msg}`, () => seguro(() => actualizar("ftr_wa_inbounds", w.id, prev)));
      });
    },

    guardarLeadWA: (fila, original) =>
      seguro(async () => {
        if (original) {
          await actualizar("ftr_wa_inbounds", original.id, fila);
          avisar("Guardado");
        } else {
          const r = await insertar("ftr_wa_inbounds", { ...fila, tipo: "inbound" });
          avisar(`Inbound WhatsApp: ${r.nombre}`, () => seguro(() => borrar("ftr_wa_inbounds", r.id)));
        }
      }),

    borrarLeadWA: (w) =>
      seguro(async () => {
        await borrar("ftr_wa_inbounds", w.id);
        avisar("Borrado");
      }),

    moverRecontacto: (item, cat) =>
      seguro(async () => {
        if (item.tipo === "llamada") await actualizar("ftr_llamadas", item.id, { recontacto_cat: cat });
        else if (item.tipo === "wa") await actualizar("ftr_wa_inbounds", item.id, { recontacto_cat: cat });
        else await actualizar("ftr_historico", item.id, { categoria: cat });
        avisar(`Movido a ${cat}`);
      }),

    anadirRecontacto: (fila) =>
      seguro(async () => {
        await insertar("ftr_historico", { ...fila, etapa: "Añadido a mano", fecha: hoy });
        avisar("Añadido");
      }),

    guardarMes: (fila) =>
      seguro(async () => {
        const r = await db.guardar("ftr_totales_mes", { ...fila, updated_at: new Date().toISOString() });
        fijar("ftr_totales_mes", r);
        avisar("Datos del mes guardados");
      }),

    alternarLeadMagnet: (l) => seguro(() => actualizar("ftr_lead_magnets", l.nombre, { activo: !l.activo })),

    anadirLeadMagnet: (nombre) =>
      seguro(async () => {
        const otro = V.lms.find((x) => x.nombre === "Otro");
        await insertar("ftr_lead_magnets", { nombre, activo: true, orden: otro ? otro.orden - 1 : V.lms.length });
        avisar("Lead magnet añadido");
      }),
  };

  const conectar = async (email, password) => {
    await authVentas.iniciarSesion(email, password);
    await cargar();
  };
  const desconectar = () => {
    authVentas.cerrarSesion();
    setV(VACIO);
    setEstado("sinSesion");
  };

  return { V, estado, error, aviso, cerrarAviso: () => setAviso(null), acciones, recargar: () => cargar(), conectar, desconectar, hoy, PLANES };
}
