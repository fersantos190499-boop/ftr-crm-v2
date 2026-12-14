// ─── ALTA DE CLIENTE ──────────────────────────────
// Distingue FECHA DE INICIO (real, manda en semana de programa y renovaciones)
// de FECHA DE PAGO (cuándo entra el dinero → mes de facturación en Cobros).

import { useState } from "react";
import { Modal, Campo, Selector, Interruptor, Boton, Aviso } from "../components/ui.jsx";
import { LISTA_MODALIDADES } from "../lib/logica.js";
import { nuevoCliente, cobrosParaCiclo, METODOS_PAGO } from "../lib/clientes.js";
import { conPrueba } from "../lib/prueba.js";
import { altaDesdeVenta, ventaDeLlamada, clienteDeVenta, coincidenciasCliente, textoCoincidencia } from "../ventas/enlace.js";

const hoyIso = () => new Date().toISOString().slice(0, 10);

// `llamada` (opcional): venta cerrada de la que sale el alta. Rellena el formulario
// y deja el cliente enlazado a ella (cliente.venta). `doc` hace falta para avisar
// de duplicados y para vincular con un cliente que ya existe.
export default function NuevoClienteForm({ onCerrar, actualizar, doc, llamada, onCreado, onYaEsCliente }) {
  const ini = llamada ? altaDesdeVenta(llamada) : {};
  const [nombre, setNombre] = useState(ini.nombre || "");
  const [modalidad, setModalidad] = useState(ini.modalidad || "3 meses");
  const [fechaInicio, setFechaInicio] = useState(ini.fechaInicio || hoyIso());
  const [fechaPago, setFechaPago] = useState(ini.fechaPago || hoyIso());
  const [importe, setImporte] = useState(ini.importe != null ? String(ini.importe) : "");
  const [fraccionado, setFraccionado] = useState(!!ini.fraccionado);
  const [numCuotas, setNumCuotas] = useState(ini.numCuotas || "3");
  const [metodo, setMetodo] = useState("Stripe");
  const [primeraCobrada, setPrimeraCobrada] = useState(ini.primeraCobrada ?? true);
  const [objetivoCorto, setObjetivoCorto] = useState("");
  const [objetivoLargo, setObjetivoLargo] = useState("");
  const [prueba, setPrueba] = useState(!!ini.prueba);
  const [error, setError] = useState("");

  const clientes = doc?.clientes || [];
  const yaEnlazado = llamada ? clienteDeVenta(clientes, llamada.id) : null;
  const parecidos = coincidenciasCliente(clientes, { nombre, contacto: llamada?.contacto }).filter(
    (x) => x.cliente.id !== yaEnlazado?.id
  );

  // Persona que ya está en el CRM: se le pone la venta y no se crea otra ficha.
  const vincular = (cliente) => {
    const venta = ventaDeLlamada(llamada);
    actualizar((d) => ({
      ...d,
      clientes: d.clientes.map((c) => (c.id === cliente.id ? { ...c, venta, actualizadoEn: new Date().toISOString() } : c)),
    }));
    onCreado?.(cliente, "vinculado");
    onCerrar();
  };

  const total = parseFloat(importe) || 0;
  const n = fraccionado ? Math.max(2, parseInt(numCuotas) || 3) : 1;
  const cuota = n > 1 ? Math.round(total / n) : total;

  const guardar = () => {
    if (!nombre.trim()) return setError("El nombre es obligatorio.");
    if (!fechaInicio) return setError("La fecha de inicio es obligatoria.");
    if (!fechaPago) return setError("La fecha de pago es obligatoria.");
    if (!(total > 0)) return setError("El importe debe ser mayor que 0.");

    if (llamada && clienteDeVenta(clientes, llamada.id))
      return setError("Esta venta ya tiene su cliente creado.");
    const base0 = nuevoCliente({
      nombre,
      modalidad,
      fechaInicio,
      importe: total,
      fraccionado,
      metodoPago: metodo,
      estadoPago: primeraCobrada && !fraccionado ? "Pagado" : "Pendiente",
      objetivoCorto,
      objetivoLargo,
    });
    const base = llamada ? { ...base0, venta: ventaDeLlamada(llamada) } : base0;
    const cliente = prueba ? conPrueba(base) : base;

    const cobros = cobrosParaCiclo({
      clienteId: cliente.id,
      fechaPago,
      importeTotal: total,
      fraccionado,
      numCuotas: n,
      metodo,
      conceptoBase: "Programa completo",
      estadoPrimera: primeraCobrada ? "Cobrado" : "Pendiente",
    });

    actualizar((d) => {
      // Doble comprobación sobre el documento más reciente (otro dispositivo pudo crearlo ya).
      if (llamada && clienteDeVenta(d.clientes, llamada.id)) return d;
      return { ...d, clientes: [...d.clientes, cliente], cobros: [...d.cobros, ...cobros] };
    });
    onCreado?.(cliente, "creado");
    onCerrar();
  };

  return (
    <Modal
      titulo={llamada ? `Alta de cliente · ${llamada.nombre}` : "Nuevo cliente"}
      subtitulo={llamada ? "Datos sacados de la venta: revisa y completa." : undefined}
      onCerrar={onCerrar}
    >
      {llamada && !yaEnlazado && onYaEsCliente && (
        <div className="f-ya-cliente">
          <span>¿Ya la tenías creada como cliente?</span>
          <Boton onClick={onYaEsCliente}>Sí: buscar su ficha y vincular</Boton>
        </div>
      )}
      {yaEnlazado && (
        <div className="v-aviso-ambar">
          Esta venta ya tiene cliente: <b>{yaEnlazado.nombre}</b>. No hace falta crearlo otra vez.
        </div>
      )}
      {parecidos.length > 0 && (
        <div className="v-aviso-ambar">
          <div style={{ marginBottom: llamada ? 6 : 0 }}>
            <b>¿Es la misma persona?</b>
          </div>
          {parecidos.slice(0, 4).map((x) => (
            <div className="v-coincide" key={x.cliente.id}>
              <span>{textoCoincidencia(x)}</span>
              {llamada && !yaEnlazado && (
                <Boton onClick={() => vincular(x.cliente)}>{x.activo ? "Es esta: vincular" : "Es esta: vincular venta"}</Boton>
              )}
            </div>
          ))}
          {llamada && !yaEnlazado && (
            <div className="pista" style={{ marginTop: 4 }}>
              Si vuelve una ex-clienta, vincúlala y después usa «Renovar» en su ficha en vez de crear otra.
            </div>
          )}
        </div>
      )}
      <div className="form-grid">
        <Campo label="Nombre completo *" value={nombre} onChange={setNombre} ancho={2} />

        <Selector
          label="Modalidad *"
          value={modalidad}
          onChange={setModalidad}
          opciones={LISTA_MODALIDADES}
        />
        <Campo label="Importe total (€) *" type="number" value={importe} onChange={setImporte} />

        <Campo
          label="Fecha de inicio real *"
          type="date"
          value={fechaInicio}
          onChange={setFechaInicio}
        />
        <Campo label="Fecha de pago *" type="date" value={fechaPago} onChange={setFechaPago} />
        <div className="pista" style={{ gridColumn: "1 / -1", marginTop: -4 }}>
          <strong>Inicio</strong>: controla la semana de programa y las renovaciones. ·{" "}
          <strong>Pago</strong>: cuándo entra el dinero (mes de facturación). Pueden ser distintas.
        </div>

        <Selector label="Método de pago" value={metodo} onChange={setMetodo} opciones={METODOS_PAGO} />
        <Selector
          label="Primer cobro"
          value={primeraCobrada ? "Cobrado" : "Pendiente"}
          onChange={(v) => setPrimeraCobrada(v === "Cobrado")}
          opciones={["Cobrado", "Pendiente"]}
        />

        <div style={{ gridColumn: "1 / -1" }}>
          <Interruptor label="Mes de prueba (decide al terminar el mes)" checked={prueba} onChange={setPrueba} />
        </div>
        {prueba && (
          <div className="pista" style={{ gridColumn: "1 / -1", marginTop: -4 }}>
            Pon el importe de la mensualidad que paga ahora. A las 4 semanas te avisaré en Semana para registrar si
            se va o sigue hasta 3 o 6 meses pagando el resto.
          </div>
        )}

        <div style={{ gridColumn: "1 / -1" }}>
          <Interruptor label="Pago fraccionado en varias cuotas" checked={fraccionado} onChange={setFraccionado} />
        </div>
        {fraccionado && (
          <>
            <Campo label="Nº de cuotas" type="number" value={numCuotas} onChange={setNumCuotas} />
            <div className="pista" style={{ alignSelf: "end", paddingBottom: 8 }}>
              {n} cuotas de ~{cuota} € · 1ª el {fechaPago}, el resto cada ~30 días.
            </div>
          </>
        )}

        <Campo label="Objetivo a corto plazo" value={objetivoCorto} onChange={setObjetivoCorto} ancho={2} />
        <Campo label="Objetivo a largo plazo" value={objetivoLargo} onChange={setObjetivoLargo} ancho={2} />
      </div>

      {error && (
        <div style={{ marginTop: 12 }}>
          <Aviso tono="error">{error}</Aviso>
        </div>
      )}

      <div className="modal-acciones">
        <Boton variante="primario" onClick={guardar}>
          Añadir cliente
        </Boton>
        <Boton onClick={onCerrar}>Cancelar</Boton>
      </div>
    </Modal>
  );
}
