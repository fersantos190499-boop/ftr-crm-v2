// ─── STORE ────────────────────────────────────────
// Estado global del CRM: un único documento { clientes, cobros, meta }.
// - Cache en localStorage para pintar rápido y trabajar sin conexión.
// - Supabase es la fuente de verdad: no se guarda NADA hasta haber cargado
//   primero de Supabase (si falló, se carga justo antes del primer guardado).
// - Guardado con "debounce": los cambios se agrupan y suben 1,5 s después.
// - Protección contra sobrescrituras entre dispositivos/pestañas: ver lib/sincro.js.

import { useState, useRef, useCallback, useEffect } from "react";
import { cargar, guardar, guardarSiRev } from "./supabase.js";
import { crearSincro } from "./sincro.js";
import { normalizaContenido, CONTENIDO_VACIO } from "./contenido.js";

export const DOCUMENTO_VACIO = { clientes: [], cobros: [], tareas: {}, contenido: CONTENIDO_VACIO, meta: { version: 1 } };

export const SYNC = {
  INICIAL: "inicial",
  CARGANDO: "cargando",
  SINCRONIZADO: "sincronizado",
  GUARDANDO: "guardando",
  ERROR: "error",
};

const CLAVE_LOCAL = "ftr_crm_v2";
const REFRESCO_MS = 60_000; // con la pestaña visible, mirar cada minuto si otro dispositivo guardó

export function normaliza(d) {
  return {
    clientes: Array.isArray(d?.clientes) ? d.clientes : [],
    cobros: Array.isArray(d?.cobros) ? d.cobros : [],
    tareas: d && typeof d.tareas === "object" && d.tareas ? d.tareas : {},
    contenido: normalizaContenido(d?.contenido),
    meta: { version: 1, ...(d && typeof d.meta === "object" ? d.meta : {}) },
  };
}

function aCache(doc) {
  try {
    localStorage.setItem(CLAVE_LOCAL, JSON.stringify(doc));
  } catch {}
}

export function useStore() {
  const [data, setData] = useState(DOCUMENTO_VACIO);
  const [listo, setListo] = useState(false);
  const [sync, setSync] = useState(SYNC.INICIAL);
  const [ultimaSync, setUltimaSync] = useState(null);
  const [aviso, setAviso] = useState(null);

  const cargado = useRef(false); // ⚑ bloquea guardados hasta intentar cargar de Supabase
  const timer = useRef(null);
  const sincro = useRef(null);

  if (!sincro.current) {
    sincro.current = crearSincro({
      cargar,
      guardarSiRev,
      guardarNuevo: guardar,
      normaliza,
      alCambiar: (doc, motivo) => {
        setData(doc);
        aCache(doc);
        if (motivo === "remoto" && cargado.current) {
          setAviso("Se han traído cambios hechos en otro dispositivo o pestaña.");
        }
      },
    });
  }

  const subir = useCallback(async () => {
    if (!cargado.current) return;
    const s = sincro.current;
    setSync(SYNC.GUARDANDO);
    try {
      await s.subir();
      setData(s.doc);
      aCache(s.doc);
      setSync(SYNC.SINCRONIZADO);
      setUltimaSync(new Date());
    } catch (e) {
      console.warn("Supabase guardar:", e.message);
      setSync(SYNC.ERROR);
    }
  }, []);

  const refrescar = useCallback(async () => {
    if (!cargado.current) return;
    try {
      await sincro.current.refrescar();
    } catch (e) {
      console.warn("Supabase refrescar:", e.message);
    }
  }, []);

  useEffect(() => {
    const s = sincro.current;
    (async () => {
      // 1) cache local
      try {
        const cache = localStorage.getItem(CLAVE_LOCAL);
        if (cache) {
          s.desdeCache(JSON.parse(cache));
          setData(s.doc);
        }
      } catch {
        /* cache corrupta: se ignora */
      }
      setListo(true);
      setSync(SYNC.CARGANDO);

      // 2) Supabase manda
      try {
        const remoto = await cargar();
        const doc = s.iniciar(remoto);
        setData(doc);
        aCache(doc);
        cargado.current = true;
        setSync(SYNC.SINCRONIZADO);
        setUltimaSync(new Date());
        if (s.pendientes) subir(); // cambios hechos mientras cargaba
      } catch (e) {
        console.warn("Supabase cargar:", e.message);
        cargado.current = true; // permite trabajar con la cache; se recarga antes de guardar
        setSync(SYNC.ERROR);
      }
    })();

    const alVolver = () => {
      if (document.visibilityState === "visible") refrescar();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("focus", alVolver);
    const intervalo = setInterval(alVolver, REFRESCO_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("focus", alVolver);
      clearInterval(intervalo);
    };
  }, [subir, refrescar]);

  const programarGuardado = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setSync(SYNC.GUARDANDO);
    timer.current = setTimeout(subir, 1500);
  }, [subir]);

  // actualizar(fn) — fn recibe el documento actual y devuelve el nuevo.
  // Importante: fn debe trabajar sobre el documento que recibe (por id), porque
  // si hay conflicto se vuelve a aplicar sobre la versión de otro dispositivo.
  const actualizar = useCallback(
    (fn) => {
      const s = sincro.current;
      const next = s.aplicar((d) => {
        const n = normaliza(typeof fn === "function" ? fn(d) : fn);
        n.meta = { ...n.meta, actualizado: new Date().toISOString() };
        return n;
      });
      setData(next);
      aCache(next);
      programarGuardado();
    },
    [programarGuardado]
  );

  const sincronizarAhora = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    if (sincro.current.pendientes) await subir();
    else {
      setSync(SYNC.CARGANDO);
      await refrescar();
      setSync(SYNC.SINCRONIZADO);
      setUltimaSync(new Date());
    }
  }, [subir, refrescar]);

  const exportar = useCallback(() => {
    const blob = new Blob([JSON.stringify(sincro.current.doc, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ftr-crm-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }, []);

  // importar(texto) — reemplaza TODO el documento con el del backup.
  const importar = useCallback(
    (jsonStr) => {
      let parsed;
      try {
        parsed = JSON.parse(jsonStr);
      } catch {
        return { ok: false, error: "El archivo no es un JSON válido." };
      }
      const p = normaliza(parsed);
      // Se conserva la revisión actual para que el guardado no choque consigo mismo.
      const next = sincro.current.aplicar((d) => ({ ...p, meta: { ...p.meta, rev: d.meta?.rev } }));
      setData(next);
      aCache(next);
      cargado.current = true;
      programarGuardado();
      return { ok: true, clientes: p.clientes.length, cobros: p.cobros.length };
    },
    [programarGuardado]
  );

  const cerrarAviso = useCallback(() => setAviso(null), []);

  return { data, actualizar, listo, sync, ultimaSync, sincronizarAhora, exportar, importar, aviso, cerrarAviso };
}
