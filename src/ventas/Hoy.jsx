import { Boton } from "../components/ui.jsx";
import Icono from "../components/Icono.jsx";
import { panelHoy, DIAS_ACTIVO } from "./logica.js";
import { TarjetaLlamada, TarjetaLeadWA } from "./Tarjetas.jsx";

export default function Hoy({ V, hoy, onAccion, nuevoLead, nuevaLlamada, verARevisar }) {
  const p = panelHoy(V, hoy);
  return (
    <div>
      <div className="v-hoy-top">
        <section className="bloque v-wa">
          <h3 className="bloque-titulo">Inbound WhatsApp</h3>
          <div className="v-contadores">
            <div>
              <span className="pista">Hoy</span>
              <strong>{p.waHoy}</strong>
            </div>
            <div>
              <span className="pista">Esta semana</span>
              <strong>{p.waSemana}</strong>
            </div>
            <div>
              <span className="pista">Este mes</span>
              <strong>{p.waMes}</strong>
            </div>
          </div>
          <Boton variante="primario" onClick={nuevoLead} style={{ width: "100%" }}>
            <Icono nombre="mas" size={15} /> Nuevo inbound WhatsApp
          </Boton>
        </section>
        <section className="bloque v-wa">
          <h3 className="bloque-titulo">Este mes</h3>
          <div className="v-contadores v-contadores-2">
            <div>
              <span className="pista">Agendadas</span>
              <strong>{p.agendadasMes}</strong>
            </div>
            <div>
              <span className="pista">Cerradas</span>
              <strong>{p.cerradasMes}</strong>
            </div>
          </div>
          <Boton onClick={nuevaLlamada} style={{ width: "100%" }}>
            <Icono nombre="telefono" size={15} /> Llamada agendada
          </Boton>
        </section>
      </div>

      {p.aRevisar > 0 && (
        <div className="v-aviso-ambar">
          Hay <b>{p.aRevisar}</b> {p.aRevisar === 1 ? "ficha" : "fichas"} del histórico para revisar.{" "}
          <button className="enlace" onClick={verARevisar}>
            Verlas
          </button>
        </div>
      )}

      <section className="bloque">
        <h3 className="bloque-titulo">
          WhatsApp en curso <span className="cuenta">{p.enCurso.length}</span>
        </h3>
        <p className="pista v-intro">
          Inbound de los últimos {DIAS_ACTIVO} días que aún no han agendado. Los más antiguos pasan a «Recontactar».
        </p>
        {p.enCurso.length ? (
          <div className="v-lista">{p.enCurso.map((w) => <TarjetaLeadWA key={w.id} w={w} hoy={hoy} onAccion={onAccion} />)}</div>
        ) : (
          <p className="pista">Nadie en curso.</p>
        )}
      </section>

      <section className={`bloque ${p.pendientes.length ? "bloque-alerta" : ""}`}>
        <h3 className="bloque-titulo">
          Pendientes de resultado <span className="cuenta">{p.pendientes.length}</span>
        </h3>
        {p.pendientes.length ? (
          <div className="v-lista">{p.pendientes.map((c) => <TarjetaLlamada key={c.id} c={c} onAccion={onAccion} />)}</div>
        ) : (
          <p className="pista">Nada pendiente.</p>
        )}
      </section>

      <section className="bloque">
        <h3 className="bloque-titulo">
          Próximas llamadas <span className="cuenta">{p.proximas.length}</span>
        </h3>
        {p.proximas.length ? (
          <div className="v-lista">
            {p.proximas.map((c) => (
              <TarjetaLlamada key={c.id} c={c} conAcciones={false} onAccion={onAccion} />
            ))}
          </div>
        ) : (
          <p className="pista">No hay llamadas programadas.</p>
        )}
      </section>
    </div>
  );
}
