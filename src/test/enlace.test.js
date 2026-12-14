import { describe, it, expect } from "vitest";
import {
  altaDesdeVenta,
  ventaDeLlamada,
  clienteDeVenta,
  mapaVentas,
  coincidenciasCliente,
  normaNombre,
  ventasDeLaSemana,
} from "../ventas/enlace.js";
import { nuevoCliente } from "../lib/clientes.js";
import { normaliza } from "../lib/store.jsx";

const llamada = (x = {}) => ({
  id: 41,
  nombre: "Ana López",
  contacto: "+34 600 111 222",
  canal: "WhatsApp",
  origen: "Inbound",
  fuente: "Lead Magnet",
  lead_magnet: "Guía 21K",
  estado: "Cerrada",
  plan: "6 meses",
  contratado: 697,
  recaudado: 697,
  fecha_llamada: "2026-12-10",
  fecha_cierre: "2026-12-11",
  ...x,
});
const cliente = (x = {}) => ({ ...nuevoCliente({ nombre: "X", fechaInicio: "2026-01-01", importe: 447 }), ...x });

describe("altaDesdeVenta", () => {
  it("pago único: modalidad, importe, fechas y primer cobro", () => {
    const a = altaDesdeVenta(llamada());
    expect(a).toMatchObject({
      nombre: "Ana López",
      modalidad: "6 meses",
      importe: 697,
      fechaInicio: "2026-12-11",
      fechaPago: "2026-12-11",
      fraccionado: false,
      primeraCobrada: true,
      prueba: false,
    });
  });
  it("a plazos: cuotas = contratado / primer pago", () => {
    expect(altaDesdeVenta(llamada({ contratado: 697, recaudado: 233 }))).toMatchObject({ fraccionado: true, numCuotas: "3" });
    expect(altaDesdeVenta(llamada({ contratado: 1247, recaudado: 104 }))).toMatchObject({ fraccionado: true, numCuotas: "12" });
    expect(altaDesdeVenta(llamada({ contratado: 697, recaudado: 600 }))).toMatchObject({ fraccionado: true, numCuotas: "2" });
  });
  it("sin cobrar todavía: primer cobro pendiente", () => {
    expect(altaDesdeVenta(llamada({ recaudado: 0 }))).toMatchObject({ fraccionado: false, primeraCobrada: false });
  });
  it("planes especiales", () => {
    expect(altaDesdeVenta(llamada({ plan: "Programa anual" })).modalidad).toBe("12 meses");
    expect(altaDesdeVenta(llamada({ plan: "6+1 meses" })).modalidad).toBe("6+1 meses");
    expect(altaDesdeVenta(llamada({ plan: "Mes de prueba", contratado: 149, recaudado: 149 }))).toMatchObject({
      prueba: true,
      importe: 149,
      fraccionado: false,
    });
    expect(altaDesdeVenta(llamada({ plan: "Otro" })).modalidad).toBe("3 meses");
  });
  it("sin fecha de cierre usa el día de la llamada", () => {
    expect(altaDesdeVenta(llamada({ fecha_cierre: null })).fechaInicio).toBe("2026-12-10");
  });
});

describe("enlace venta → cliente", () => {
  it("ventaDeLlamada guarda el id como texto y el origen", () => {
    expect(ventaDeLlamada(llamada())).toEqual({
      id: "41",
      fechaCierre: "2026-12-11",
      canal: "WhatsApp",
      origen: "Inbound",
      fuente: "Lead Magnet",
      leadMagnet: "Guía 21K",
      contacto: "+34 600 111 222",
      plan: "6 meses",
      contratado: 697,
      recaudado: 697,
    });
    expect(ventaDeLlamada(llamada({ fuente: "Sin dato" })).fuente).toBeNull();
  });
  it("encuentra el cliente de una venta aunque el id venga como número o texto", () => {
    const c = cliente({ venta: { id: "41" } });
    expect(clienteDeVenta([cliente(), c], 41)).toBe(c);
    expect(clienteDeVenta([c], "41")).toBe(c);
    expect(clienteDeVenta([c], 42)).toBeNull();
    expect(mapaVentas([c, cliente()]).get("41")).toBe(c);
  });
  it("el campo venta sobrevive a la normalización del documento", () => {
    const c = cliente({ venta: ventaDeLlamada(llamada()) });
    expect(normaliza({ clientes: [c] }).clientes[0].venta.id).toBe("41");
  });
});

describe("coincidenciasCliente", () => {
  const ana = cliente({ nombre: "Ana López García", estado: "Activo" });
  const ex = cliente({ nombre: "Pedro Ruiz", estado: "Finalizado", venta: { id: "9", contacto: "600 999 888" } });
  const otra = cliente({ nombre: "Ana Martín", estado: "Activo" });
  const cs = [ana, ex, otra];

  it("normaliza tildes, mayúsculas y espacios", () => {
    expect(normaNombre("  ÁNA   lópez ")).toBe("ana lopez");
  });
  it("mismo nombre + apellido = coincidencia; solo el nombre de pila no", () => {
    const r = coincidenciasCliente(cs, { nombre: "ana lopez" });
    expect(r.map((x) => x.cliente.nombre)).toEqual(["Ana López García"]);
    expect(r[0].motivo).toBe("nombre parecido");
    expect(coincidenciasCliente(cs, { nombre: "Ana" })).toEqual([]);
  });
  it("teléfono de su venta anterior, aunque el nombre esté escrito distinto", () => {
    const r = coincidenciasCliente(cs, { nombre: "Pedrito", contacto: "+34 600-999-888" });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ motivo: "mismo teléfono", activo: false });
  });
  it("nombre exacto", () => {
    expect(coincidenciasCliente(cs, { nombre: "pedro ruiz" })[0].motivo).toBe("mismo nombre");
  });
  it("sin datos no avisa de nada", () => {
    expect(coincidenciasCliente(cs, { nombre: "", contacto: "" })).toEqual([]);
    expect(coincidenciasCliente([], { nombre: "Ana López" })).toEqual([]);
  });
});

describe("ventasDeLaSemana", () => {
  const hoy = "2026-12-16"; // miércoles → semana hasta el domingo 20
  const V = {
    llamadas: [
      llamada({ id: 1, estado: "Agendada", fecha_llamada: "2026-12-15" }), // pendiente de resultado
      llamada({ id: 2, estado: "Realizada", fecha_llamada: "2026-12-14" }), // pendiente
      llamada({ id: 3, estado: "Agendada", fecha_llamada: "2026-12-18" }), // próxima esta semana
      llamada({ id: 4, estado: "Agendada", fecha_llamada: "2026-12-22" }), // semana que viene: no
      llamada({ id: 5, estado: "Cerrada", fecha_cierre: "2026-12-12" }), // sin alta
      llamada({ id: 6, estado: "Cerrada", fecha_cierre: "2026-12-13" }), // con alta
      llamada({ id: 7, estado: "Cerrada", fecha_cierre: "2026-10-01" }), // vieja: no se avisa
      llamada({ id: 8, estado: "No cerrada", fecha_llamada: "2026-12-10" }),
    ],
  };
  const clientes = [cliente({ venta: { id: "6" } })];
  it("separa pendientes, próximas y cerradas sin cliente", () => {
    const r = ventasDeLaSemana(V, clientes, hoy);
    expect(r.pendientes.map((x) => x.id)).toEqual([2, 1]);
    expect(r.proximas.map((x) => x.id)).toEqual([3]);
    expect(r.sinAlta.map((x) => x.id)).toEqual([5]);
    expect(r.total).toBe(4);
  });
  it("el domingo la semana acaba ese mismo día", () => {
    const r = ventasDeLaSemana({ llamadas: [llamada({ id: 1, estado: "Agendada", fecha_llamada: "2026-12-21" })] }, [], "2026-12-20");
    expect(r.proximas).toEqual([]);
  });
});

import { buscarClientes } from "../ventas/enlace.js";
describe("vincular a un cliente que ya existe", () => {
  const cs = [
    cliente({ nombre: "Ariadna Recio Gómez", estado: "Activo" }),
    cliente({ nombre: "Adrián Recio", estado: "Finalizado" }),
    cliente({ nombre: "Laura García", estado: "Activo" }),
  ];
  it("sugiere por apellido + inicial (errata Adriana/Ariadna)", () => {
    const r = coincidenciasCliente(cs, { nombre: "Adriana Recio" });
    expect(r.map((x) => [x.cliente.nombre, x.motivo])).toEqual([
      ["Ariadna Recio Gómez", "mismo apellido"],
      ["Adrián Recio", "mismo apellido"],
    ]);
  });
  it("no sugiere solo por apellido si cambia la inicial", () => {
    expect(coincidenciasCliente(cs, { nombre: "Marta García" })).toEqual([]);
  });
  it("buscador: palabras sueltas, principio o trozo de palabra, sin tildes", () => {
    expect(buscarClientes(cs, "recio").map((c) => c.nombre)).toEqual(["Ariadna Recio Gómez", "Adrián Recio"]);
    expect(buscarClientes(cs, "adri rec")[0].nombre).toBe("Adrián Recio"); // encaja con las 2 palabras
    expect(buscarClientes(cs, "GOMEZ").map((c) => c.nombre)).toEqual(["Ariadna Recio Gómez"]);
    expect(buscarClientes(cs, "garc").map((c) => c.nombre)).toEqual(["Laura García"]);
    expect(buscarClientes(cs, "arcí").map((c) => c.nombre)).toEqual(["Laura García"]);
    expect(buscarClientes(cs, "zzz")).toEqual([]);
  });
  it("buscador: tolera erratas (Adriana → Ariadna) y nombre más largo que la ficha", () => {
    expect(buscarClientes(cs, "Adriana")[0].nombre).toBe("Ariadna Recio Gómez");
    const adri = cliente({ nombre: "Adri Recio", estado: "Activo" });
    expect(buscarClientes([adri], "Adriana Recio").map((c) => c.nombre)).toEqual(["Adri Recio"]);
  });
  it("buscador sin texto: todos, activos primero y por nombre", () => {
    expect(buscarClientes(cs, "  ").map((c) => c.nombre)).toEqual(["Ariadna Recio Gómez", "Laura García", "Adrián Recio"]);
    expect(buscarClientes(cs, "  ")).toHaveLength(3);
  });
});
