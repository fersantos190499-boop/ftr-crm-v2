// Tarjetas de llamada y de lead de WhatsApp (mismas acciones que ftr-llamadas).

import { Boton } from "../components/ui.jsx";
import { useCrm } from "./contexto.js";
import { COLOR_ESTADO_LLAMADA, ETAPA_COL, etapaWA, enlaceContacto, fmtF, haceDias } from "./logica.js";

export function Contacto({ valor }) {
  const e = enlaceContacto(valor);
  if (!e) return null;
  return e.href ? (
    <a className="v-contacto" href={e.href} target="_blank" rel="noopener noreferrer">
      {e.texto}
    </a>
  ) : (
    <span className="v-contacto">{e.texto}</span>
  );
}

export function PildoraColor({ color, children }) {
  return (
    <span className="pill" style={{ background: color + "1a", color }}>
      {children}
    </span>
  );
}

export function EstadoLlamada({ estado }) {
  const [bg, fg] = COLOR_ESTADO_LLAMADA[estado] || ["#eef1f4", "#3c4856"];
  return (
    <span className="pill" style={{ background: bg, color: fg }}>
      {estado}
    </span>
  );
}

export function TarjetaLlamada({ c, conAcciones = true, onAccion }) {
  const { porVenta } = useCrm();
  const cliente = c.estado === "Cerrada" ? porVenta.get(String(c.id)) : null;
  const sub = [
    c.canal,
    c.origen,
    c.lead_magnet,
    c.fuente && c.canal === "WhatsApp" ? c.fuente : c.fuente === "Referido" ? "Referido" : null,
  ]
    .filter((x) => x && x !== "Sin dato")
    .join(" · ");
  return (
    <div className="v-tarjeta">
      <div className="v-tarjeta-top">
        <div className="v-tarjeta-txt">
          <strong className="v-nombre">{c.nombre}</strong> <Contacto valor={c.contacto} />
          {sub && <div className="pista">{sub}</div>}
          <div className="pista">Llamada: {fmtF(c.fecha_llamada)}</div>
        </div>
        <div className="v-tarjeta-estado">
          <EstadoLlamada estado={c.estado} />
          {c.revisar && <PildoraColor color="#b9770a">Revisar</PildoraColor>}
          {cliente && <PildoraColor color="#15803d">Cliente ✓</PildoraColor>}
        </div>
      </div>
      <div className="v-acciones">
        {conAcciones && (
          <>
            <Boton variante="primario" onClick={() => onAccion("cerrar", c)}>
              Cerrada
            </Boton>
            <Boton variante="peligro" onClick={() => onAccion("nocerrar", c)}>
              No cerrada
            </Boton>
            <Boton onClick={() => onAccion("noshow", c)}>No show</Boton>
            {c.estado === "Agendada" && <Boton onClick={() => onAccion("realizada", c)}>Hecha, decide luego</Boton>}
          </>
        )}
        {c.estado === "Cerrada" &&
          (cliente ? (
            <Boton onClick={() => onAccion("ficha", cliente)}>Ver ficha</Boton>
          ) : (
            <>
              <Boton variante="primario" onClick={() => onAccion("vincular", c)}>
                Ya es cliente
              </Boton>
              <Boton onClick={() => onAccion("alta", c)}>Crear cliente</Boton>
            </>
          ))}
        <Boton onClick={() => onAccion("editar", c)}>Editar</Boton>
      </div>
    </div>
  );
}

export function TarjetaLeadWA({ w, hoy, onAccion }) {
  const etapa = etapaWA(w);
  const fuente = w.fuente === "Lead Magnet" ? w.lead_magnet || "Lead magnet" : w.fuente && w.fuente !== "Sin dato" ? w.fuente : null;
  const pasos = [w.fecha_propuesta && `propuesta ${fmtF(w.fecha_propuesta)}`, w.fecha_enlace && `enlace ${fmtF(w.fecha_enlace)}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="v-tarjeta">
      <div className="v-tarjeta-top">
        <div className="v-tarjeta-txt">
          <strong className="v-nombre">{w.nombre}</strong> <Contacto valor={w.telefono} />
          <div className="pista">{[fuente, "escribió " + haceDias(w.fecha, hoy)].filter(Boolean).join(" · ")}</div>
          {pasos && <div className="pista">{pasos}</div>}
          {w.notas && <div className="pista">{w.notas}</div>}
        </div>
        <div className="v-tarjeta-estado">
          <PildoraColor color={ETAPA_COL[etapa]}>{etapa}</PildoraColor>
        </div>
      </div>
      <div className="v-acciones">
        {!w.fecha_propuesta && !w.fecha_enlace && <Boton onClick={() => onAccion("prop", w)}>Propuse llamada</Boton>}
        {!w.fecha_enlace && <Boton onClick={() => onAccion("enl", w)}>Envié enlace</Boton>}
        <Boton variante="primario" onClick={() => onAccion("agenda", w)}>
          Agendó
        </Boton>
        <Boton onClick={() => onAccion("editarWA", w)}>Editar</Boton>
      </div>
    </div>
  );
}
