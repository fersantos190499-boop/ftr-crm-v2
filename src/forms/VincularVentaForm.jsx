// ─── VINCULAR UNA VENTA A UN CLIENTE QUE YA EXISTE ─
// Para ventas cuyo cliente ya se creó a mano: no crea nada, solo guarda en su
// ficha de qué venta viene (cliente.venta). Las sugerencias salen por nombre,
// apellido y teléfono; si no aparece, se busca por nombre.

import { useState } from "react";
import { Modal, Boton, EtiquetaEstado } from "../components/ui.jsx";
import { ventaDeLlamada, clienteDeVenta, coincidenciasCliente, buscarClientes } from "../ventas/enlace.js";
import { fmtF } from "../ventas/logica.js";

function FilaCliente({ c, motivo, onVincular }) {
  return (
    <div className={`v-coincide f-vinc ${motivo ? "f-vinc-posible" : ""}`}>
      <span>
        <b>{c.nombre}</b> <EtiquetaEstado estado={c.estado} />
        {motivo && <span className="pill f-pill-ambar">posible · {motivo}</span>}
        <span className="pista">
          {" "}
          · {c.modalidad} · inicio {fmtF(c.fechaInicio)}
          {c.venta ? " · ya tiene otra venta vinculada" : ""}
        </span>
      </span>
      <Boton variante="primario" onClick={() => onVincular(c)}>
        Vincular
      </Boton>
    </div>
  );
}

export default function VincularVentaForm({ doc, actualizar, llamada, onCerrar, onHecho, onCrearNuevo }) {
  const clientes = doc?.clientes || [];
  const [texto, setTexto] = useState("");
  const yaEnlazado = clienteDeVenta(clientes, llamada.id);
  const sugeridos = coincidenciasCliente(clientes, { nombre: llamada.nombre, contacto: llamada.contacto });
  // UNA sola lista: sin texto, las posibles primero y luego todos los demás; con texto,
  // lo que encaje (las posibles siguen marcadas). Nunca se quita a nadie de la lista.
  const motivoDe = Object.fromEntries(sugeridos.map((x) => [x.cliente.id, x.motivo]));
  const encontrados = texto.trim()
    ? buscarClientes(clientes, texto)
    : [...sugeridos.map((x) => x.cliente), ...buscarClientes(clientes, "").filter((c) => !motivoDe[c.id])];

  const vincular = (cliente) => {
    if (cliente.venta && !window.confirm(`${cliente.nombre} ya tiene otra venta vinculada. ¿Cambiarla por esta?`)) return;
    const venta = ventaDeLlamada(llamada);
    actualizar((d) => ({
      ...d,
      // La venta pasa a esta ficha (si estaba en otra, p. ej. un duplicado, se le quita)
      clientes: d.clientes.map((c) => {
        if (c.id === cliente.id) return { ...c, venta, actualizadoEn: new Date().toISOString() };
        if (c.venta?.id === venta.id) {
          const { venta: _v, ...resto } = c; // eslint-disable-line no-unused-vars
          return resto;
        }
        return c;
      }),
    }));
    onHecho?.(cliente, "vinculado");
    onCerrar();
  };

  return (
    <Modal titulo={`Ya es cliente · ${llamada.nombre}`} subtitulo="Elige su ficha: no se crea nada nuevo, solo se anota de qué venta viene." onCerrar={onCerrar} ancho={560}>
      {yaEnlazado && (
        <div className="v-aviso-ambar">
          Esta venta ya está vinculada a <b>{yaEnlazado.nombre}</b>.
        </div>
      )}
      <label className="campo" style={{ display: "block" }}>
        <span className="campo-label">Busca su ficha o elígela de la lista</span>
        <input className="campo-input" placeholder="Nombre o apellido (aunque sea con alguna errata)" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <div className="pista" style={{ margin: "4px 0" }}>
        {texto.trim() ? `${encontrados.length} ${encontrados.length === 1 ? "cliente" : "clientes"}` : sugeridos.length
            ? `Todos tus clientes (${encontrados.length}): primero ${sugeridos.length === 1 ? "la que puede ser" : `las ${sugeridos.length} que pueden ser`}, luego activos`
            : `Todos tus clientes (${encontrados.length}), activos primero`}
      </div>
      <div className="f-vinc-lista">
        {encontrados.length ? (
          encontrados.map((c) => <FilaCliente key={c.id} c={c} motivo={motivoDe[c.id]} onVincular={vincular} />)
        ) : (
          <p className="pista">No hay ningún cliente con ese nombre. Borra el texto para ver la lista entera.</p>
        )}
      </div>
      <div className="modal-acciones">
        {onCrearNuevo && <Boton onClick={onCrearNuevo}>No está: crear cliente nuevo</Boton>}
        <Boton onClick={onCerrar}>Cancelar</Boton>
      </div>
    </Modal>
  );
}
