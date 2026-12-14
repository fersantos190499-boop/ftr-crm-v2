// Formularios de Ventas: llamada, cierre, no cierre, lead de WhatsApp,
// añadir a recontactar y accountability. Mismas reglas que ftr-llamadas.

import { useState } from "react";
import { Modal, Boton, Campo, Selector, TextArea, Interruptor } from "../components/ui.jsx";
import { useCrm } from "./contexto.js";
import { coincidenciasCliente, textoCoincidencia } from "./enlace.js";

// Aviso si la persona ya es (o fue) cliente del CRM. Solo avisa: no bloquea.
function AvisoCliente({ nombre, contacto }) {
  const { clientes } = useCrm();
  if (!nombre || String(nombre).trim().length < 3) return null;
  const cs = coincidenciasCliente(clientes, { nombre, contacto });
  if (!cs.length) return null;
  return (
    <div className="v-aviso-ambar">
      {cs.slice(0, 3).map((x) => (
        <div key={x.cliente.id}>{textoCoincidencia(x)}</div>
      ))}
      {cs.some((x) => !x.activo) && !cs.some((x) => x.activo) && <div className="pista">Si cierra, sería una recuperación: vincúlala a su ficha al dar el alta.</div>}
    </div>
  );
}
import {
  PLANES,
  MOTIVOS,
  ESTADOS,
  ORIGENES,
  FUENTES_WA,
  CATS,
  lmActivos,
  duplicadosWA,
  eur,
  nombreMes,
  accountability,
  numES,
} from "./logica.js";

// Botones de opción única (como los "seg" de ftr-llamadas)
export function Segmentos({ label, opciones, valor, onChange }) {
  return (
    <div className="campo">
      {label && <span className="campo-label">{label}</span>}
      <div className="v-seg">
        {opciones.map((o) => (
          <button key={o} type="button" className={valor === o ? "activo" : ""} onClick={() => onChange(o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

const opcionesLM = (V, actual) => ["", ...new Set([...lmActivos(V), actual].filter(Boolean))].map((n) => ({ v: n, l: n || "—" }));

// ── Llamada (nueva o editar) ──
export function LlamadaForm({ V, llamada, pref = {}, hoy, onGuardar, onBorrar, onCerrar }) {
  const nuevo = !llamada;
  const base = llamada || { canal: "Instagram", origen: "Inbound", fecha_agendada: hoy, estado: "Agendada", ...pref };
  const [f, setF] = useState({
    ...base,
    referido: base.fuente === "Referido",
    contarComoInbound: true,
    revisar: !!base.revisar,
  });
  const cambia = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const wa = f.canal === "WhatsApp";
  const usaLM = (!wa && f.origen === "Lead Magnet") || (wa && f.fuente === "Lead Magnet");
  const cambiaPlan = (p) => {
    const plan = PLANES.find((x) => x.n === p);
    setF((x) => ({ ...x, plan: p, contratado: plan?.p && !+x.contratado ? plan.p : x.contratado }));
  };

  return (
    <Modal titulo={nuevo ? "Nueva llamada agendada" : "Editar llamada"} onCerrar={onCerrar}>
      {base.revisar && (
        <div className="v-aviso-ambar">
          Ficha migrada del pipeline antiguo: revisa fechas, origen o lead magnet y desmarca «Revisar».
        </div>
      )}
      <div className="form-grid">
        <Campo label="Nombre" value={f.nombre} onChange={cambia("nombre")} />
        <Campo label="@usuario o teléfono" value={f.contacto} onChange={cambia("contacto")} />
      </div>
      {nuevo && <AvisoCliente nombre={f.nombre} contacto={f.contacto} />}
      <Segmentos label="Canal" opciones={["Instagram", "WhatsApp"]} valor={f.canal} onChange={cambia("canal")} />
      {wa ? (
        <Segmentos label="Fuente (WhatsApp)" opciones={FUENTES_WA} valor={f.fuente} onChange={cambia("fuente")} />
      ) : (
        <>
          <Segmentos label="Origen" opciones={ORIGENES} valor={f.origen} onChange={cambia("origen")} />
          <Interruptor label="Viene referido por un cliente" checked={f.referido} onChange={cambia("referido")} />
        </>
      )}
      {usaLM && <Selector label="¿Qué lead magnet?" value={f.lead_magnet || ""} onChange={cambia("lead_magnet")} opciones={opcionesLM(V, f.lead_magnet)} />}
      <div className="form-grid">
        <Campo label="Día que agenda" type="date" value={f.fecha_agendada} onChange={cambia("fecha_agendada")} />
        <Campo label="Día de la llamada" type="date" value={f.fecha_llamada} onChange={cambia("fecha_llamada")} />
      </div>
      {!nuevo && (
        <>
          <Selector label="Estado" value={f.estado} onChange={cambia("estado")} opciones={ESTADOS} />
          {f.estado === "Cerrada" && (
            <div className="form-grid">
              <Selector
                label="Plan"
                value={f.plan || ""}
                onChange={cambiaPlan}
                opciones={["", ...new Set([...PLANES.map((p) => p.n), f.plan].filter(Boolean))].map((n) => ({ v: n, l: n || "—" }))}
              />
              <Campo label="Fecha de cierre" type="date" value={f.fecha_cierre} onChange={cambia("fecha_cierre")} />
              <Campo label="Contratado (€)" type="number" value={f.contratado} onChange={cambia("contratado")} />
              <Campo label="Recaudado (€)" type="number" value={f.recaudado} onChange={cambia("recaudado")} />
            </div>
          )}
          <Campo label="Motivo (si no cierra / cancela)" value={f.motivo} onChange={cambia("motivo")} />
          {base.revisar && <Interruptor label="Revisar" checked={f.revisar} onChange={cambia("revisar")} />}
        </>
      )}
      <TextArea label="Observaciones" value={f.observaciones} onChange={cambia("observaciones")} />
      {nuevo && !pref._waId && wa && (
        <Interruptor
          label="Si no está en «WhatsApp en curso», contarlo también como inbound de WhatsApp"
          checked={f.contarComoInbound}
          onChange={cambia("contarComoInbound")}
        />
      )}
      <div className="modal-acciones">
        <Boton variante="primario" onClick={() => onGuardar(f)}>
          Guardar
        </Boton>
        <Boton onClick={onCerrar}>Cancelar</Boton>
        {!nuevo && (
          <Boton
            variante="peligro"
            style={{ marginLeft: "auto" }}
            onClick={() => window.confirm(`¿Borrar la ficha de ${llamada.nombre}? No se puede deshacer.`) && onBorrar()}
          >
            Borrar
          </Boton>
        )}
      </div>
    </Modal>
  );
}

// ── Cerrada: elegir plan e importes ──
export function CerrarForm({ llamada, hoy, onGuardar, onCerrar }) {
  const [plan, setPlan] = useState(null);
  const [f, setF] = useState({ contratado: "", recaudado: "", fecha_cierre: hoy });
  const cambia = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const elegir = (p) => {
    setPlan(p.n);
    setF((x) => ({ ...x, contratado: p.p || "", recaudado: p.p || "" }));
  };
  return (
    <Modal titulo={`Cerrada: ${llamada.nombre}${plan ? " · " + plan : ""}`} onCerrar={onCerrar} ancho={480}>
      {!plan ? (
        <div className="v-opciones">
          {PLANES.map((p) => (
            <button key={p.n} type="button" onClick={() => elegir(p)}>
              {p.n}
              {p.p ? ` · ${eur(p.p)}` : ""}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="form-grid">
            <Campo label="Contratado (€)" type="number" value={f.contratado} onChange={cambia("contratado")} />
            <Campo label="Recaudado hoy (€)" type="number" value={f.recaudado} onChange={cambia("recaudado")} />
          </div>
          <p className="pista">Recaudado = lo que te ha pagado ya (si paga a plazos, solo el primer pago).</p>
          <Campo label="Fecha de cierre" type="date" value={f.fecha_cierre} onChange={cambia("fecha_cierre")} />
          <div className="modal-acciones">
            <Boton variante="primario" onClick={() => onGuardar({ plan, ...f })}>
              Guardar cierre
            </Boton>
            <Boton onClick={onCerrar}>Cancelar</Boton>
          </div>
        </>
      )}
    </Modal>
  );
}

// ── No cerrada: motivo ──
export function NoCerrarForm({ llamada, onGuardar, onCerrar }) {
  const [detalle, setDetalle] = useState("");
  return (
    <Modal titulo={`No cerrada: ${llamada.nombre}`} subtitulo="Elige el motivo" onCerrar={onCerrar} ancho={480}>
      <Campo label="Detalle (opcional)" value={detalle} onChange={setDetalle} />
      <div className="v-opciones" style={{ marginTop: 12 }}>
        {MOTIVOS.map((m) => (
          <button key={m} type="button" onClick={() => onGuardar(m, detalle.trim())}>
            {m}
          </button>
        ))}
      </div>
    </Modal>
  );
}

// ── Lead de WhatsApp (nuevo o editar) ──
export function LeadWAForm({ V, lead, hoy, onGuardar, onBorrar, onCerrar }) {
  const nuevo = !lead;
  const base = lead || { fecha: hoy, fuente: "Link bio" };
  const [f, setF] = useState({ ...base });
  const cambia = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const dups = duplicadosWA(V, f.telefono, lead?.id, hoy);

  const guardar = () => {
    const nombre = (f.nombre || "").trim();
    if (!nombre) return;
    const fuente = f.fuente || "Sin dato";
    const fila = {
      nombre,
      telefono: (f.telefono || "").trim() || null,
      fuente,
      lead_magnet: fuente === "Lead Magnet" ? f.lead_magnet || null : null,
      fecha: f.fecha || hoy,
      notas: (f.notas || "").trim() || null,
    };
    if (nuevo) {
      if (dups.length && !window.confirm(`Este teléfono ya está registrado:\n\n${dups.join("\n")}\n\n¿Contarlo como un inbound nuevo igualmente?`)) return;
    } else {
      fila.fecha_propuesta = f.fecha_propuesta || null;
      fila.fecha_enlace = f.fecha_enlace || null;
      if (fila.fecha_enlace && !fila.fecha_propuesta) fila.fecha_propuesta = fila.fecha_enlace; // si mandaste enlace, hubo propuesta
      fila.descartado = !!f.descartado;
    }
    onGuardar(fila);
  };

  return (
    <Modal titulo={nuevo ? "Nuevo inbound WhatsApp" : `Editar: ${lead.nombre}`} onCerrar={onCerrar} ancho={500}>
      <div className="form-grid">
        <Campo label="Nombre" value={f.nombre} onChange={cambia("nombre")} />
        <Campo label="Teléfono" type="tel" value={f.telefono} onChange={cambia("telefono")} placeholder="+34 600 000 000" />
      </div>
      {nuevo && <AvisoCliente nombre={f.nombre} contacto={f.telefono} />}
      {dups.length > 0 && (
        <div className="v-aviso-ambar">
          {dups.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
      )}
      <Segmentos label="¿De dónde viene?" opciones={FUENTES_WA} valor={f.fuente} onChange={cambia("fuente")} />
      {f.fuente === "Lead Magnet" && (
        <Selector label="¿Qué lead magnet?" value={f.lead_magnet || ""} onChange={cambia("lead_magnet")} opciones={opcionesLM(V, f.lead_magnet)} />
      )}
      <Campo label="Día que escribió" type="date" value={f.fecha} onChange={cambia("fecha")} />
      {!nuevo && (
        <>
          <div className="form-grid">
            <Campo label="Propuse llamada" type="date" value={f.fecha_propuesta} onChange={cambia("fecha_propuesta")} />
            <Campo label="Envié enlace" type="date" value={f.fecha_enlace} onChange={cambia("fecha_enlace")} />
          </div>
          {lead.llamada_id && <p className="pista">Ya tiene llamada agendada: el resultado se gestiona en la llamada.</p>}
          <Interruptor label="Descartado (no cualifica / no le interesa)" checked={f.descartado} onChange={cambia("descartado")} />
        </>
      )}
      <TextArea label="Notas" value={f.notas} onChange={cambia("notas")} />
      <div className="modal-acciones">
        <Boton variante="primario" onClick={guardar}>
          Guardar
        </Boton>
        <Boton onClick={onCerrar}>Cancelar</Boton>
        {!nuevo && (
          <Boton
            variante="peligro"
            style={{ marginLeft: "auto" }}
            onClick={() => window.confirm(`¿Borrar el inbound de ${lead.nombre}? Dejará de contar en las métricas.`) && onBorrar()}
          >
            Borrar
          </Boton>
        )}
      </div>
    </Modal>
  );
}

// ── Añadir a recontactar ──
export function RecontactoForm({ onGuardar, onCerrar }) {
  const [f, setF] = useState({ canal: "Instagram", categoria: "Inbound sin llamada" });
  const cambia = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const guardar = () => {
    const nombre = (f.nombre || "").trim();
    if (!nombre) return;
    onGuardar({
      nombre,
      contacto: (f.contacto || "").trim() || null,
      canal: f.canal,
      fuente: f.categoria === "Inbound sin llamada" ? "Inbound" : null,
      categoria: f.categoria,
      observaciones: (f.observaciones || "").trim() || null,
    });
  };
  return (
    <Modal titulo="Añadir para recontactar" onCerrar={onCerrar} ancho={480}>
      <div className="form-grid">
        <Campo label="Nombre" value={f.nombre} onChange={cambia("nombre")} />
        <Campo label="@usuario o teléfono" value={f.contacto} onChange={cambia("contacto")} />
        <Selector label="Canal" value={f.canal} onChange={cambia("canal")} opciones={["Instagram", "WhatsApp"]} />
        <Selector
          label="Categoría"
          value={f.categoria}
          onChange={cambia("categoria")}
          opciones={CATS.filter((c) => ["Inbound sin llamada", "Frío", "Descartado"].includes(c))}
        />
      </div>
      <TextArea label="Notas" value={f.observaciones} onChange={cambia("observaciones")} />
      <div className="modal-acciones">
        <Boton variante="primario" onClick={guardar}>
          Guardar
        </Boton>
        <Boton onClick={onCerrar}>Cancelar</Boton>
      </div>
    </Modal>
  );
}

// ── Accountability mensual ──
export function AccountabilityModal({ mes, r, copiar, onCerrar }) {
  const { secciones, avisos } = accountability(r);
  return (
    <Modal titulo={`Accountability · ${nombreMes(mes)}`} subtitulo="En el mismo orden que el formulario de la academia" onCerrar={onCerrar} ancho={620}>
      {avisos.length > 0 && (
        <div className="v-aviso-ambar">
          {avisos.map((a) => (
            <div key={a}>{a}</div>
          ))}
        </div>
      )}
      {secciones.map(([titulo, preguntas]) => (
        <div key={titulo}>
          <div className="v-seccion">{titulo}</div>
          {preguntas.map(([q, v, fuente]) => (
            <div className="v-casilla" key={q}>
              <div className="v-casilla-txt">
                <div>{q}</div>
                <div className="pista">{fuente?.fuera ? `→ ${fuente.fuera}` : fuente}</div>
              </div>
              {v != null && (
                <div className="v-casilla-valor">
                  <strong>{numES(v)}</strong>
                  <Boton onClick={() => copiar([numES(v)], "Copiado")}>Copiar</Boton>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
      <p className="pista">La valoración final (objetivos, en qué necesitas ayuda y plan a 30 días) la escribes tú.</p>
    </Modal>
  );
}
