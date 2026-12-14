// ─── ESTADO DE FINANZAS ───────────────────────────
// Lee y escribe las MISMAS tablas que la app ftr-finanzas (proyecto de Ventas),
// fila a fila, igual que ella: si un guardado falla se avisa y se recarga.

import { useCallback, useEffect, useState } from "react";
import { db, TABLAS_LEADS_ANTIGUAS, SinSesion } from "../ventas/db.js";
import { DEFAULT_CATEGORIAS, DEFAULT_OBJETIVOS } from "./logica.js";
import { CLAVE_OTROS } from "./ingresos.js";

export function useFinanzas() {
  const [gastos, setGastos] = useState([]);
  const [mesesData, setMesesData] = useState({});
  const [categorias, setCategorias] = useState(DEFAULT_CATEGORIAS);
  const [objetivos, setObjetivos] = useState(DEFAULT_OBJETIVOS);
  const [otros, setOtros] = useState({});
  const [leads, setLeads] = useState([]);
  const [bienvenidas, setBienvenidas] = useState([]);
  const [estado, setEstado] = useState("cargando"); // cargando | listo | error | sinSesion
  const [error, setError] = useState("");
  const [errorLeads, setErrorLeads] = useState("");
  const [errorGuardado, setErrorGuardado] = useState("");

  const cargar = useCallback(async () => {
    try {
      const [g, m, c] = await Promise.all([db.todas("ftr_fin_gastos"), db.todas("ftr_fin_mes"), db.todas("ftr_fin_config")]);
      setGastos(g || []);
      setMesesData(Object.fromEntries((m || []).map((r) => [r.mes, r])));
      const cfg = Object.fromEntries((c || []).map((r) => [r.clave, r.valor]));
      setCategorias(Array.isArray(cfg.categorias) && cfg.categorias.length ? cfg.categorias : DEFAULT_CATEGORIAS);
      setObjetivos({ ...DEFAULT_OBJETIVOS, ...(cfg.objetivos || {}) });
      setOtros(cfg[CLAVE_OTROS] && typeof cfg[CLAVE_OTROS] === "object" ? cfg[CLAVE_OTROS] : {});
      setError("");
      setEstado("listo");
    } catch (e) {
      if (e instanceof SinSesion) return setEstado("sinSesion");
      setError(e.message || String(e));
      setEstado("error");
      return;
    }
    try {
      const [l, b] = await Promise.all(TABLAS_LEADS_ANTIGUAS.map((t) => db.todas(t)));
      setLeads(l || []);
      setBienvenidas(b || []);
      setErrorLeads("");
    } catch (e) {
      setErrorLeads(e.message || String(e));
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Cada cambio se ve al momento y se guarda; si falla, se avisa y se recarga lo que hay en Supabase.
  const guard = async (fn) => {
    try {
      await fn();
      setErrorGuardado("");
    } catch (e) {
      setErrorGuardado(`No se ha guardado el último cambio: ${e.message || e}. He recargado los datos.`);
      cargar();
    }
  };

  const acciones = {
    addGastos: (rows) => {
      setGastos((p) => [...p, ...rows]);
      guard(() => Promise.all(rows.map((r) => db.guardar("ftr_fin_gastos", r))));
    },
    updateGasto: (row) => {
      setGastos((p) => p.map((g) => (g.id === row.id ? row : g)));
      guard(() => db.guardar("ftr_fin_gastos", row));
    },
    deleteGasto: (id) => {
      setGastos((p) => p.filter((g) => g.id !== id));
      guard(() => db.borrar("ftr_fin_gastos", id));
    },
    updateMes: (mes, patch) => {
      const row = { ...(mesesData[mes] || { mes }), ...patch, mes };
      setMesesData((p) => ({ ...p, [mes]: row }));
      guard(() => db.guardar("ftr_fin_mes", row));
    },
    saveCategorias: (cats) => {
      setCategorias(cats);
      guard(() => db.guardar("ftr_fin_config", { clave: "categorias", valor: cats }));
    },
    saveObjetivos: (o) => {
      setObjetivos(o);
      guard(() => db.guardar("ftr_fin_config", { clave: "objetivos", valor: o }));
    },
    // Otros ingresos de un mes. Se relee la fila justo antes para no pisar otro mes
    // apuntado desde otro dispositivo.
    setOtrosMes: (mes, importe) => {
      setOtros((p) => {
        const n = { ...p };
        if (importe === null) delete n[mes];
        else n[mes] = importe;
        return n;
      });
      guard(async () => {
        const filas = await db.todas("ftr_fin_config");
        const actual = filas.find((r) => r.clave === CLAVE_OTROS)?.valor || {};
        const nuevo = { ...actual };
        if (importe === null) delete nuevo[mes];
        else nuevo[mes] = importe;
        await db.guardar("ftr_fin_config", { clave: CLAVE_OTROS, valor: nuevo });
        setOtros(nuevo);
      });
    },
  };

  return {
    gastos, mesesData, categorias, objetivos, otros, leads, bienvenidas,
    estado, error, errorLeads, errorGuardado, acciones, recargar: cargar,
  };
}
