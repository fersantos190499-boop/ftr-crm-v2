import { ESTADOS, NOTA_FECHA, filtrarLlamadas, mesesDisponibles, nombreMes } from "./logica.js";
import { TarjetaLlamada } from "./Tarjetas.jsx";

export default function Llamadas({ V, hoy, filtro, setFiltro, onAccion }) {
  const lista = filtrarLlamadas(V, filtro);
  const cambia = (k) => (e) => setFiltro({ ...filtro, [k]: e.target.value });
  return (
    <div>
      <div className="v-filtros">
        <input className="campo-input" placeholder="Buscar nombre, @usuario, teléfono…" value={filtro.q} onChange={cambia("q")} />
        <select className="campo-input" value={filtro.estado} onChange={cambia("estado")}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((x) => (
            <option key={x}>{x}</option>
          ))}
          <option value="__rev">A revisar</option>
        </select>
        <select className="campo-input" value={filtro.mes} onChange={cambia("mes")}>
          <option value="">Todos los meses</option>
          {mesesDisponibles(V, hoy).map((m) => (
            <option key={m} value={m}>
              {nombreMes(m)}
            </option>
          ))}
        </select>
      </div>
      <p className="pista v-intro">
        {lista.length} llamadas
        {filtro.mes && filtro.estado !== "__rev" ? ` · ${NOTA_FECHA[filtro.estado] || ""}` : ""}
      </p>
      {lista.length ? (
        <div className="v-lista">
          {lista.map((c) => (
            <TarjetaLlamada key={c.id} c={c} conAcciones={["Agendada", "Realizada"].includes(c.estado)} onAccion={onAccion} />
          ))}
        </div>
      ) : (
        <div className="vacio">Sin resultados</div>
      )}
    </div>
  );
}
