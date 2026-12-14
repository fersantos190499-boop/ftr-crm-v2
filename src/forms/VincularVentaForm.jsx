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
    <div className="v-coincide f-vinc">
      <span>
        <b>{c.nombre}</b> <EtiquetaEstado estado={c.estado} />
        <span className="pista">
          {" "}
          · {c.modalidad} · inicio {fmtF(c.fechaInicio)}
          {motivo ? ` · ${motivo}` : ""}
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
  const encontrados = buscarClientes(clientes, texto).filter((c) => !sugeridos.some((s) => s.cliente.id === c.id));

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
      {sugeridos.length > 0 && (
        <>
          <div className="campo-label" style={{ marginBottom: 4 }}>
            Puede ser
          </div>
          {sugeridos.slice(0, 5).map((x) => (
            <FilaCliente key={x.cliente.id} c={x.cliente} motivo={x.motivo} onVincular={vincular} />
          ))}
        </>
      )}
      <label className="campo" style={{ marginTop: 12, display: "block" }}>
        <span className="campo-label">{sugeridos.length ? "¿No es ninguna? Búscala o elígela de la lista" : "Búscala o elígela de la lista"}</span>
        <input className="campo-input" autoFocus placeholder="Nombre o apellido (aunque sea con alguna errata)" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <div className="pista" style={{ margin: "4px 0" }}>
        {texto.trim() ? `${encontrados.length} ${encontrados.length === 1 ? "cliente" : "clientes"}` : `Todos tus clientes (${encontrados.length}), activos primero`}
      </div>
      <div className="f-vinc-lista">
        {encontrados.length ? (
          encontrados.map((c) => <FilaCliente key={c.id} c={c} onVincular={vincular} />)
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
