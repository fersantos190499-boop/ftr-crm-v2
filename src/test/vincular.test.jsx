// La ventana "Ya es cliente" tiene que enseñar SIEMPRE a la persona sugerida
// en la lista (antes se quitaba de la lista porque salía en otra zona, y Fer
// no la encontraba: Adriana Recio ↔ Ariadna Recio, Christie Perelló).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { nuevoCliente } from "../lib/clientes.js";

vi.mock("../components/ui.jsx", async (orig) => ({
  ...(await orig()),
  Modal: ({ titulo, children }) => (
    <div>
      <h2>{titulo}</h2>
      {children}
    </div>
  ),
}));
const { default: VincularVentaForm } = await import("../forms/VincularVentaForm.jsx");

const cliente = (nombre, estado = "Activo") => ({
  ...nuevoCliente({ nombre, fechaInicio: "2026-01-01", importe: 447 }),
  estado,
});
const doc = {
  clientes: [cliente("Ariadna Recio"), cliente("Christie Perelló"), cliente("Laura García"), cliente("Pepe Viejo", "Finalizado")],
  cobros: [],
};
const venta = (nombre) => ({ id: "v-" + nombre, nombre, estado: "Cerrada", fechaCierre: "2026-11-14", plan: "3 meses" });
const filas = (html) => [...html.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]);

describe("Ya es cliente: lista", () => {
  for (const [vta, ficha] of [
    ["Adriana Recio", "Ariadna Recio"],
    ["Christie Perelló", "Christie Perelló"],
    ["Christie Perello", "Christie Perelló"],
  ]) {
    it(`venta «${vta}»: «${ficha}» sale la primera, marcada como posible, y el resto también`, () => {
      const html = renderToStaticMarkup(<VincularVentaForm doc={doc} actualizar={() => {}} llamada={venta(vta)} onCerrar={() => {}} />);
      const ns = filas(html);
      expect(ns[0]).toBe(ficha);
      expect(ns).toHaveLength(4); // nadie desaparece de la lista
      expect(new Set(ns).size).toBe(4); // y nadie sale repetido
      expect(html).toContain("posible");
    });
  }
});
