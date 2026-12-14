import { describe, it, expect } from "vitest";
import { crearOriginal } from "./llamadas.reference.js";
import * as L from "../ventas/logica.js";

// ── Generador de datos aleatorios reproducible ──
function rng(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const HOY = "2026-12-14";
function datosAleatorios(semilla) {
  const r = rng(semilla);
  const elige = (arr) => arr[Math.floor(r() * arr.length)];
  const fecha = (rango = 200) => L.sumaDias(HOY, -Math.floor(r() * rango) + 20);
  const quizas = (v, p = 0.5) => (r() < p ? v : null);
  const tels = ["+34 600 111 222", "+34 611 222 333", "600111222", "@ana.run", "@pepe", "+34 699 000 111", "", null, "+34 622 333 444"];
  const lms = ["Guía 21K", "Test del corredor", "Calculadora de déficit"];
  const llamadas = [];
  for (let i = 0; i < 60; i++) {
    const fa = fecha();
    const fl = quizas(L.sumaDias(fa, Math.floor(r() * 6)), 0.85);
    const estado = elige(L.ESTADOS);
    const canal = elige(["Instagram", "WhatsApp"]);
    llamadas.push({
      id: "c" + i,
      nombre: "Persona " + i,
      contacto: elige(tels),
      canal,
      origen: canal === "WhatsApp" ? "Inbound" : elige(L.ORIGENES),
      fuente: canal === "WhatsApp" ? elige([...L.FUENTES_WA, "Sin dato"]) : quizas("Referido", 0.2),
      lead_magnet: quizas(elige(lms), 0.3),
      fecha_agendada: fa,
      fecha_llamada: fl,
      estado,
      plan: estado === "Cerrada" ? elige(L.PLANES).n : null,
      contratado: estado === "Cerrada" ? elige([447, 697, 1247, 149]) : 0,
      recaudado: estado === "Cerrada" ? elige([447, 149, 300.5, 697]) : 0,
      fecha_cierre: ["Cerrada", "No cerrada"].includes(estado) ? quizas(fl || fa, 0.9) : null,
      motivo: estado === "No cerrada" ? elige(["Dinero", "No cualifica: solo quería plan", "No es el momento", null]) : null,
      recontacto_cat: quizas(elige(L.CATS), 0.1),
      revisar: r() < 0.1,
    });
  }
  const wa = [];
  for (let i = 0; i < 70; i++) {
    const f = fecha();
    const tipo = elige(["inbound", "inbound", "inbound", "propuesta", "enlace", undefined]);
    const conNombre = tipo !== "propuesta" && tipo !== "enlace" && r() < 0.7;
    wa.push({
      id: 1000 + i,
      fecha: f,
      tipo,
      fuente: elige([...L.FUENTES_WA, "Sin dato"]),
      lead_magnet: quizas(elige(lms), 0.3),
      nombre: conNombre ? "Lead " + i : null,
      telefono: conNombre ? elige(tels) : null,
      fecha_propuesta: conNombre ? quizas(L.sumaDias(f, 1), 0.6) : null,
      fecha_enlace: conNombre ? quizas(L.sumaDias(f, 2), 0.4) : null,
      llamada_id: conNombre ? quizas(elige(llamadas).id, 0.25) : null,
      descartado: conNombre && r() < 0.1,
      recontacto_cat: quizas(elige(L.CATS), 0.05),
    });
  }
  const meses = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"].map((mes) => ({
    mes,
    ig_inbound: Math.floor(r() * 30),
    ig_outbound: Math.floor(r() * 500),
    ig_lm: Math.floor(r() * 40),
    recaudado_r: Math.floor(r() * 2000),
    contratado_r: Math.floor(r() * 2500),
    prop_inbound: Math.floor(r() * 10),
    prop_outbound: Math.floor(r() * 10),
    prop_lm: Math.floor(r() * 10),
    enl_inbound: Math.floor(r() * 8),
    enl_outbound: Math.floor(r() * 8),
    enl_lm: Math.floor(r() * 8),
  }));
  const historico = [];
  for (let i = 0; i < 15; i++) {
    historico.push({
      id: "h" + i,
      nombre: "Antiguo " + i,
      contacto: elige(tels),
      canal: elige(["Instagram", "WhatsApp"]),
      fuente: elige(["Inbound DM", "Lead Magnet", "Bienvenida", null]),
      etapa: elige(["Sin respuesta", "No cualifica", "Setter", null]),
      categoria: quizas(elige(L.CATS), 0.3),
      fecha: fecha(300),
    });
  }
  return { llamadas, wa, meses, historico, lms: [] };
}

// Quita las listas (filas) para comparar solo las cifras.
const cifras = (r) => Object.fromEntries(Object.entries(r).filter(([, v]) => !Array.isArray(v)));

describe("ventas: mismas cifras que ftr-llamadas", () => {
  for (let semilla = 1; semilla <= 40; semilla++) {
    it(`datos aleatorios #${semilla}`, () => {
      const V = datosAleatorios(semilla);
      const O = crearOriginal(V, HOY);

      // Periodos: todas las semanas, meses y trimestres disponibles
      const periodos = [
        ...O.semanas(30).map((valor) => ({ tipo: "semana", valor })),
        ...O.mesesDisponibles().map((valor) => ({ tipo: "mes", valor })),
        ...O.trimestres().map((valor) => ({ tipo: "tri", valor })),
      ];
      expect(L.semanas(HOY, 30)).toEqual(O.semanas(30));
      expect(L.mesesDisponibles(V, HOY)).toEqual(O.mesesDisponibles());
      for (const p of periodos) {
        V.periodo = p; // el original lee el periodo de su estado global (S.periodo)
        const R =
          p.tipo === "semana"
            ? { desde: p.valor, hasta: O.finSemana(p.valor), meses: [] }
            : O.rangoMeses(O.mesesDelPeriodo());
        expect(L.rangoPeriodo(p)).toEqual(R);
        expect(cifras(L.calcular(V, L.rangoPeriodo(p)))).toEqual(cifras(O.calcular(R)));
      }
      expect(L.recontactos(V, HOY)).toEqual(O.recontactos());
      V.wa.forEach((w) => expect(L.etapaWA(w)).toBe(O.etapaWA(w)));
    });
  }
});

describe("ventas: semanas de la academia", () => {
  it("se cortan al cambiar de mes", () => {
    expect(L.inicioSemana("2026-11-30")).toBe("2026-11-30");
    expect(L.finSemana("2026-11-30")).toBe("2026-11-30");
    expect(L.inicioSemana("2026-12-03")).toBe("2026-12-01");
    expect(L.finSemana("2026-12-01")).toBe("2026-12-06");
    expect(L.semanas("2026-12-14", 4)).toEqual(["2026-12-14", "2026-12-07", "2026-12-01", "2026-11-30"]);
  });
});

describe("ventas: formulario de llamada", () => {
  it("WhatsApp siempre es Inbound y guarda la fuente", () => {
    const f = { nombre: " Ana ", canal: "WhatsApp", origen: "Outbound", fuente: "Lead Magnet", lead_magnet: "Guía 21K" };
    const row = L.filaLlamada(f, null, HOY);
    expect(row).toMatchObject({ nombre: "Ana", origen: "Inbound", fuente: "Lead Magnet", lead_magnet: "Guía 21K", estado: "Agendada", fecha_agendada: HOY });
  });
  it("al dejar de estar cerrada se limpian plan e importes", () => {
    const orig = { estado: "Cerrada", plan: "6 meses", contratado: 697, recaudado: 697, fecha_cierre: "2026-12-01" };
    const row = L.filaLlamada({ canal: "Instagram", origen: "Inbound", estado: "No cerrada", fecha_llamada: "2026-12-01" }, orig, HOY);
    expect(row).toMatchObject({ plan: null, contratado: 0, recaudado: 0, fecha_cierre: "2026-12-01" });
  });
  it("lead magnet solo si el origen o la fuente es Lead Magnet", () => {
    const row = L.filaLlamada({ canal: "Instagram", origen: "Inbound", lead_magnet: "Guía 21K" }, null, HOY);
    expect(row.lead_magnet).toBeNull();
  });
});

describe("ventas: duplicados y enlace con WhatsApp", () => {
  const V = {
    llamadas: [{ id: "c1", nombre: "Pepa", contacto: "+34 600 111 222", estado: "Agendada", fecha_agendada: "2026-12-10" }],
    wa: [
      { id: 1, tipo: "inbound", nombre: "Pepa", telefono: "600111222", fecha: "2026-12-09" },
      { id: 2, tipo: "inbound", nombre: "Pepa", telefono: "600 111 222", fecha: "2026-12-12" },
    ],
    meses: [],
    historico: [],
    lms: [],
  };
  it("detecta el mismo teléfono escrito distinto", () => {
    expect(L.duplicadosWA(V, "+34 600-111-222", null, HOY)).toHaveLength(3);
  });
  it("engancha la llamada al lead más reciente con ese teléfono", () => {
    expect(L.leadParaLlamada(V, "600111222", null).id).toBe(2);
  });
});

describe("ventas: formulario de la academia", () => {
  it("suma WhatsApp + setter IA", () => {
    const r = { enlInWA: 3, propInWA: 2, agendadas: 5, agIG: 3, agWA: 2, realizadas: 4, noshow: 1 };
    const c = L.camposAcademia(r, { enl: 10, out: 40, leads: "7" });
    expect(c.map((x) => x.total)).toEqual([13, 40, 9, 5, 4, 1]);
  });
});
