import { describe, it, expect } from "vitest";
import { crearSincro, revDe, rebasar } from "../lib/sincro.js";

// Normaliza mínima para los tests (la real vive en store.jsx).
const normaliza = (d) => ({
  clientes: Array.isArray(d?.clientes) ? d.clientes : [],
  cobros: Array.isArray(d?.cobros) ? d.cobros : [],
  meta: { version: 1, ...(d?.meta || {}) },
});

// Supabase falso: una fila con el documento; guardarSiRev es atómico como el real.
function servidorFalso(inicial) {
  const srv = {
    fila: inicial ? JSON.parse(JSON.stringify(inicial)) : null,
    escrituras: 0,
    async cargar() {
      return srv.fila ? JSON.parse(JSON.stringify(srv.fila)) : null;
    },
    async guardarSiRev(doc, revBase) {
      if (!srv.fila || revDe(srv.fila) !== revBase) return false;
      srv.fila = JSON.parse(JSON.stringify(doc));
      srv.escrituras++;
      return true;
    },
    async guardarNuevo(doc) {
      srv.fila = JSON.parse(JSON.stringify(doc));
      srv.escrituras++;
    },
  };
  return srv;
}

function dispositivo(srv) {
  const vistos = [];
  const s = crearSincro({
    cargar: srv.cargar,
    guardarSiRev: srv.guardarSiRev,
    guardarNuevo: srv.guardarNuevo,
    normaliza,
    alCambiar: (doc, motivo) => vistos.push(motivo),
  });
  return { s, vistos };
}

const anadeCliente = (id, nombre) => (d) => ({ ...d, clientes: [...d.clientes, { id, nombre }] });
const renombra = (id, nombre) => (d) => ({
  ...d,
  clientes: d.clientes.map((c) => (c.id === id ? { ...c, nombre } : c)),
});

describe("sincro: protección contra sobrescrituras", () => {
  it("guarda normal y sube la revisión", async () => {
    const srv = servidorFalso({ clientes: [], cobros: [], meta: { version: 1 } });
    const { s } = dispositivo(srv);
    s.iniciar(await srv.cargar());
    s.aplicar(anadeCliente("a", "Ana"));
    expect(await s.subir()).toBe("ok");
    expect(srv.fila.clientes).toEqual([{ id: "a", nombre: "Ana" }]);
    expect(revDe(srv.fila)).toBe(1);
    expect(s.pendientes).toBe(0);
  });

  it("dos dispositivos con la misma versión: no se pisan, se conservan los dos cambios", async () => {
    const srv = servidorFalso({ clientes: [{ id: "a", nombre: "Ana" }], cobros: [], meta: { rev: 4 } });
    const movil = dispositivo(srv);
    const pc = dispositivo(srv);
    movil.s.iniciar(await srv.cargar());
    pc.s.iniciar(await srv.cargar());

    movil.s.aplicar(anadeCliente("b", "Bea"));
    pc.s.aplicar(renombra("a", "Ana López"));

    await movil.s.subir(); // rev 5
    await pc.s.subir(); // conflicto → recarga, reaplica, rev 6

    expect(srv.fila.clientes).toEqual([
      { id: "a", nombre: "Ana López" },
      { id: "b", nombre: "Bea" },
    ]);
    expect(revDe(srv.fila)).toBe(6);
    expect(pc.vistos).toContain("remoto");
    expect(pc.s.doc.clientes).toHaveLength(2);
  });

  it("el caso real: desmarcar una llamada en un sitio no deshace lo que se hizo en otro", async () => {
    const base = {
      clientes: [
        { id: "j", nombre: "José Luís", llamada: false },
        { id: "l", nombre: "Lourdes", llamada: false },
      ],
      meta: { rev: 10 },
    };
    const srv = servidorFalso(base);
    const a = dispositivo(srv);
    const b = dispositivo(srv);
    a.s.iniciar(await srv.cargar());
    b.s.iniciar(await srv.cargar());
    const marca = (id) => (d) => ({ ...d, clientes: d.clientes.map((c) => (c.id === id ? { ...c, llamada: true } : c)) });
    a.s.aplicar(marca("j"));
    await a.s.subir();
    b.s.aplicar(marca("l"));
    await b.s.subir();
    expect(srv.fila.clientes.every((c) => c.llamada)).toBe(true);
  });

  it("refrescar trae lo de otro dispositivo si no hay nada pendiente", async () => {
    const srv = servidorFalso({ clientes: [], meta: { rev: 1 } });
    const a = dispositivo(srv);
    const b = dispositivo(srv);
    a.s.iniciar(await srv.cargar());
    b.s.iniciar(await srv.cargar());
    a.s.aplicar(anadeCliente("x", "Xavi"));
    await a.s.subir();
    expect(await b.s.refrescar()).toBe(true);
    expect(b.s.doc.clientes).toEqual([{ id: "x", nombre: "Xavi" }]);
    expect(await b.s.refrescar()).toBe(false); // ya al día
  });

  it("refrescar NO pisa cambios locales pendientes", async () => {
    const srv = servidorFalso({ clientes: [], meta: { rev: 1 } });
    const a = dispositivo(srv);
    const b = dispositivo(srv);
    a.s.iniciar(await srv.cargar());
    b.s.iniciar(await srv.cargar());
    a.s.aplicar(anadeCliente("x", "Xavi"));
    await a.s.subir();
    b.s.aplicar(anadeCliente("y", "Yoli"));
    expect(await b.s.refrescar()).toBe(false);
    expect(b.s.doc.clientes).toEqual([{ id: "y", nombre: "Yoli" }]);
    await b.s.subir();
    expect(srv.fila.clientes.map((c) => c.id)).toEqual(["x", "y"]);
  });

  it("si la carga inicial falló, carga antes de escribir (la caché no pisa Supabase)", async () => {
    const srv = servidorFalso({ clientes: [{ id: "r", nombre: "Real" }], meta: { rev: 7 } });
    const { s } = dispositivo(srv);
    s.desdeCache({ clientes: [{ id: "v", nombre: "Viejo de caché" }], meta: { rev: 2 } });
    s.aplicar(anadeCliente("n", "Nuevo"));
    await s.subir();
    expect(srv.fila.clientes.map((c) => c.id)).toEqual(["r", "n"]);
    expect(revDe(srv.fila)).toBe(8);
  });

  it("fila vacía: el primer guardado la crea", async () => {
    const srv = servidorFalso(null);
    const { s } = dispositivo(srv);
    s.iniciar(await srv.cargar());
    s.aplicar(anadeCliente("a", "Ana"));
    await s.subir();
    expect(revDe(srv.fila)).toBe(1);
    expect(srv.fila.clientes).toHaveLength(1);
  });

  it("documentos antiguos sin meta.rev cuentan como revisión 0", async () => {
    const srv = servidorFalso({ clientes: [], meta: { version: 1 } });
    const { s } = dispositivo(srv);
    s.iniciar(await srv.cargar());
    expect(s.revBase).toBe(0);
    s.aplicar(anadeCliente("a", "Ana"));
    await s.subir();
    expect(revDe(srv.fila)).toBe(1);
  });

  it("dos subir() seguidos no se solapan", async () => {
    const srv = servidorFalso({ clientes: [], meta: { rev: 0 } });
    const { s } = dispositivo(srv);
    s.iniciar(await srv.cargar());
    s.aplicar(anadeCliente("a", "Ana"));
    const p1 = s.subir();
    s.aplicar(anadeCliente("b", "Bea"));
    const p2 = s.subir();
    await Promise.all([p1, p2]);
    expect(srv.fila.clientes.map((c) => c.id)).toEqual(["a", "b"]);
    expect(s.pendientes).toBe(0);
  });

  it("rebasar aplica los cambios en orden", () => {
    const r = rebasar({ clientes: [] }, [anadeCliente("1", "a"), renombra("1", "b")], normaliza);
    expect(r.clientes).toEqual([{ id: "1", nombre: "b" }]);
  });
});
