import { describe, it, expect } from "vitest";
import { crearOriginalFinanzas } from "./finanzas.reference.js";
import * as F from "../finanzas/logica.js";
import {
  mesesEfectivos,
  conflictosIngresos,
  ingresosCalculados,
  metricasLeads,
  tieneVentas,
  CORTE_INGRESOS,
} from "../finanzas/ingresos.js";
import { calcular } from "../ventas/logica.js";

const O = crearOriginalFinanzas();

// ── Datos aleatorios reproducibles ──
function rng(semilla) {
  let s = semilla >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function datos(semilla) {
  const r = rng(semilla);
  const ent = (a, b) => a + Math.floor(r() * (b - a + 1));
  const elige = (xs) => xs[Math.floor(r() * xs.length)];
  const fecha = () => `${elige([2025, 2026])}-${String(ent(1, 12)).padStart(2, "0")}-${String(ent(1, 28)).padStart(2, "0")}`;
  const clientes = [];
  const cobros = [];
  for (let i = 0; i < ent(5, 25); i++) {
    const id = "c" + i;
    const n = ent(0, 3);
    const ciclos = [];
    let f = fecha();
    for (let j = 0; j <= n; j++) {
      const sem = elige([12, 26, 30, 52]);
      ciclos.push({ fecha: f, modalidad: "x", importe: elige([447, 697, 1247, 149]), semanasTotal: sem, motivo: j ? "renovacion" : "alta" });
      const d = new Date(f + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() + sem * 7 + ent(-20, 5));
      f = d.toISOString().slice(0, 10);
    }
    clientes.push({
      id,
      estado: elige(["Activo", "Renovado", "Finalizado", "Baja"]),
      fechaInicio: ciclos[ciclos.length - 1].fecha,
      semanasTotal: ciclos[ciclos.length - 1].semanasTotal,
      importe: ciclos[ciclos.length - 1].importe,
      historialCiclos: r() < 0.9 ? ciclos : undefined,
    });
    for (let k = 0; k < ent(0, 5); k++)
      cobros.push({
        id: id + "-" + k,
        clienteId: id,
        fechaPago: r() < 0.95 ? fecha() : null,
        concepto: elige(["Programa completo", "Cuota 1/3", "Cuota 2/3", "Cuota 3/3", "Renovación"]),
        importe: ent(50, 900),
        estado: r() < 0.8 ? "Cobrado" : "Pendiente",
      });
  }
  const categorias = O.DEFAULT_CATEGORIAS.map((c) => (r() < 0.1 ? { ...c, esImpuesto: r() < 0.5 } : c));
  const gastos = [];
  const mesesData = {};
  for (const y of [2025, 2026])
    for (let m = 1; m <= 12; m++) {
      const k = O.mesKey(y, m);
      categorias.forEach((c) => {
        if (r() < 0.5) gastos.push({ id: k + c.nombre, mes: k, categoria: c.nombre, importe: ent(0, 600) + (r() < 0.3 ? 0.5 : 0) });
      });
      if (r() < 0.6)
        mesesData[k] = {
          mes: k,
          cobrado: r() < 0.5 ? ent(1000, 6000) : null,
          facturacion: r() < 0.5 ? ent(1000, 7000) : undefined,
          seguidores_nuevos: r() < 0.7 ? ent(0, 3000) : null,
          seguidores_totales: r() < 0.7 ? ent(20000, 45000) : null,
        };
    }
  const leads = Array.from({ length: ent(0, 60) }, () => ({
    fuente: elige(["Inbound DM", "Inbound Comentario", "Bienvenida", "Otro", "Lead Magnet"]),
    etapa: elige(["Cerrada", "Perdida", "Agendada"]),
    fecha_creacion: fecha(),
    fecha_agendada: r() < 0.6 ? fecha() : null,
    fecha_realizada: r() < 0.4 ? fecha() : null,
    fecha_cierre: r() < 0.3 ? fecha() : null,
    valor_contratado: ent(0, 1300),
    recaudado: ent(0, 700),
  }));
  const bienvenidas = Array.from({ length: ent(0, 40) }, () => ({ fecha: fecha(), cantidad: ent(0, 80) }));
  return { doc: { clientes, cobros }, categorias, gastos, mesesData, leads, bienvenidas, objetivos: O.DEFAULT_OBJETIVOS };
}

const MESES_26 = Array.from({ length: 12 }, (_, i) => F.mesKey(2026, i + 1));
const grupos = () => [...MESES_26.map((m) => [m]), ...[0, 1, 2, 3].map((t) => MESES_26.slice(t * 3, t * 3 + 3)), MESES_26];

describe("Finanzas: mismas cifras que ftr-finanzas", () => {
  for (let s = 1; s <= 40; s++) {
    it(`datos aleatorios #${s}`, () => {
      const d = datos(s);
      // CRM mes a mes
      const crmP = F.crmPorMes(d.doc);
      expect(crmP).toEqual(O.crmPorMes(d.doc));
      // Datos efectivos y métricas financieras por mes, trimestre y año
      const effP = F.mesesEffDe(d.mesesData, crmP);
      expect(effP).toEqual(O.mesesEffDe(d.mesesData, O.crmPorMes(d.doc)));
      for (const g of grupos()) {
        expect(F.finMetrics(g, d.gastos, effP, d.categorias)).toEqual(O.finMetrics(g, d.gastos, effP, d.categorias));
        expect(F.crmAgg(g, d.doc, crmP)).toEqual(O.crmAgg(g, d.doc, crmP));
        expect(F.leadMetrics(d.leads, d.bienvenidas, `${g[0]}-01`, F.lastDay(g[g.length - 1]))).toEqual(
          O.leadMetrics(d.leads, d.bienvenidas, `${g[0]}-01`, O.lastDay(g[g.length - 1]))
        );
      }
      // Sugerencias de gasto
      for (const c of d.categorias) for (const m of MESES_26) expect(F.sugerencia(c, m, d.gastos)).toBe(O.sugerencia(c, m, d.gastos));
      // Filas del cuadro de mandos
      const sP = F.buildSecciones(d.objetivos);
      const sO = O.buildSecciones(d.objetivos);
      expect(sP.map((x) => x.filas.map((f) => f.label))).toEqual(sO.map((x) => x.filas.map((f) => f.label)));
    });
  }

  it("parseNum y formatos para el Excel", () => {
    for (const t of ["1.234,56", "85,5", "4973", " 12 € ", "", "abc", null, "-3,2"]) {
      const a = F.parseNum(t);
      const b = O.parseNum(t);
      expect(Number.isNaN(a) ? "NaN" : a).toEqual(Number.isNaN(b) ? "NaN" : b);
    }
    for (const v of [0, 0.1234, 1234.5, null, NaN, 1 / 0])
      for (const f of ["int", "pct", "eur", "eur3"]) {
        expect(F.tsvBy(v, f)).toBe(O.tsvBy(v, f));
        expect(F.fmtBy(v, f)).toBe(O.fmtBy(v, f));
      }
  });
});

describe("Regla de ingresos desde noviembre de 2026", () => {
  const crmMes = {
    "2026-10": { cobrado: 1000, nCobros: 2, facturacion: 1500, nVentas: 1 },
    "2026-11": { cobrado: 2000, nCobros: 3, facturacion: 2500, nVentas: 2 },
    "2026-12": { cobrado: 0, nCobros: 0, facturacion: 0, nVentas: 0 },
  };
  it("hasta octubre: igual que ftr-finanzas (otros ingresos no cuentan)", () => {
    const md = { "2026-10": { mes: "2026-10", cobrado: null } };
    const e = mesesEfectivos(md, crmMes, { "2026-10": 500 });
    expect(e["2026-10"].cobrado).toBe(1000);
    expect(e["2026-10"]).toEqual(O.mesesEffDe(md, crmMes)["2026-10"]);
  });
  it("desde noviembre: CRM + otros ingresos, en cobrado y en facturación", () => {
    const e = mesesEfectivos({}, crmMes, { "2026-11": 350.5 });
    expect(e["2026-11"]).toMatchObject({ cobrado: 2350.5, facturacion: 2850.5 });
  });
  it("mes sin nada en el CRM pero con otros ingresos", () => {
    const e = mesesEfectivos({}, crmMes, { "2026-12": 200, "2027-01": 90 });
    expect(e["2026-12"]).toMatchObject({ cobrado: 200, facturacion: 200 });
    expect(e["2027-01"]).toMatchObject({ mes: "2027-01", cobrado: 90, facturacion: 90 });
  });
  it("sin CRM ni otros: vacío (no 0)", () => {
    expect(mesesEfectivos({}, crmMes, {})["2026-12"]).toMatchObject({ cobrado: null, facturacion: null });
  });
  it("lo escrito a mano sigue mandando, y se avisa si no cuadra", () => {
    const md = {
      "2026-11": { mes: "2026-11", cobrado: 4000, facturacion: null, seguidores_nuevos: 10 },
      "2026-12": { mes: "2026-12", cobrado: 200 },
      "2026-10": { mes: "2026-10", cobrado: 9999 },
    };
    const otros = { "2026-12": 200 };
    const e = mesesEfectivos(md, crmMes, otros);
    expect(e["2026-11"]).toMatchObject({ cobrado: 4000, facturacion: 2500, seguidores_nuevos: 10 });
    expect(conflictosIngresos(md, crmMes, otros)).toEqual([{ mes: "2026-11", campo: "cobrado", manual: 4000, calculado: 2000 }]);
  });
  it("ingresosCalculados", () => {
    expect(ingresosCalculados(crmMes, { "2026-11": "100" }, "2026-11")).toEqual({ cobrado: 2100, facturacion: 2600, otros: 100 });
    expect(CORTE_INGRESOS).toBe("2026-11");
  });
});

describe("Leads del cuadro de mandos", () => {
  const vacio = { llamadas: [], wa: [], meses: [], historico: [], lms: [] };
  for (let s = 1; s <= 15; s++) {
    it(`sin datos de Ventas = tablas antiguas, como ftr-finanzas (#${s})`, () => {
      const d = datos(100 + s);
      for (const g of grupos()) {
        const a = metricasLeads({ V: vacio, leads: d.leads, bienvenidas: d.bienvenidas }, g);
        const b = O.leadMetrics(d.leads, d.bienvenidas, `${g[0]}-01`, O.lastDay(g[g.length - 1]));
        for (const k of Object.keys(b)) {
          if (b[k] === null) expect(a[k]).toBeNull();
          else expect(a[k]).toBeCloseTo(b[k], 6);
        }
      }
    });
  }
  it("meses con Ventas usan las cifras de Ventas (show up = realizadas / (realizadas + no show))", () => {
    const V = {
      ...vacio,
      meses: [{ mes: "2026-11", ig_outbound: 200, ig_inbound: 10, ig_lm: 5 }],
      llamadas: [
        { id: 1, estado: "Cerrada", origen: "Inbound", canal: "Instagram", fecha_agendada: "2026-11-02", fecha_llamada: "2026-11-04", fecha_cierre: "2026-11-04", recaudado: 697, contratado: 697 },
        { id: 2, estado: "No show", origen: "Outbound", canal: "Instagram", fecha_agendada: "2026-11-03", fecha_llamada: "2026-11-05" },
        { id: 3, estado: "No cerrada", origen: "Lead Magnet", canal: "Instagram", fecha_agendada: "2026-11-06", fecha_llamada: "2026-11-07" },
      ],
    };
    expect(tieneVentas(V, "2026-11")).toBe(true);
    expect(tieneVentas(V, "2026-10")).toBe(false);
    const r = calcular(V, ["2026-11"]);
    const m = metricasLeads({ V, leads: [], bienvenidas: [] }, ["2026-11"]);
    expect(m).toMatchObject({
      outbound: 200, agOut: 1, inbound: 10, agIn: 1, lm: 5, agLM: 1, agendadas: 3,
      realizadas: r.realizadas, cerradas: 1, recaudado: 697, contratado: 697, origen: ["ventas"],
    });
    expect(m.showUp).toBeCloseTo(2 / 3);
    expect(m.cierre).toBeCloseTo(1 / 2);
  });
  it("un trimestre mezcla meses antiguos y de Ventas sumando", () => {
    const V = { ...vacio, meses: [{ mes: "2026-12", ig_outbound: 100 }] };
    const bienvenidas = [{ fecha: "2026-10-10", cantidad: 30 }, { fecha: "2026-12-10", cantidad: 999 }];
    const m = metricasLeads({ V, leads: [], bienvenidas }, ["2026-10", "2026-11", "2026-12"]);
    expect(m.outbound).toBe(130); // oct de la tabla antigua + dic de Ventas (la antigua de dic se ignora)
    expect(m.origen.sort()).toEqual(["antigua", "ventas"]);
  });
});
