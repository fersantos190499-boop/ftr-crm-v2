import { useState } from "react";
import Grafica from "./Grafica.jsx";
import { calcular, mesesEvolucion, mesCorto, nombreMes, eur, pct, showUp, cierre, induccion } from "./logica.js";

const COL = { in: "#2a78d6", out: "#eb6834", lm: "#1baf7a", azul: "#1d3557" };
const fPct = (v) => (v == null ? "—" : v.toLocaleString("es-ES") + " %");
const fEur = (v) => (v >= 1000 ? (v / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 }) + "k €" : eur(v));

function Delta({ a, b, suf }) {
  if (a == null || b == null) return <span className="pista">sin dato anterior</span>;
  const d = Math.round((a - b) * 10) / 10;
  if (!d) return <span className="pista">= que el mes anterior</span>;
  return (
    <span className={d > 0 ? "v-sube" : "v-baja"}>
      {d > 0 ? "▲" : "▼"} {Math.abs(d).toLocaleString("es-ES")}
      {suf} vs mes anterior
    </span>
  );
}

export default function Evolucion({ V, hoy }) {
  const [n, setN] = useState(6);
  const ms = mesesEvolucion(V, hoy, n);
  const D = ms.map((m) => ({ m, ...calcular(V, [m]) }));
  const cur = D[D.length - 1];
  const prev = D[D.length - 2];
  const et = D.map((r) => mesCorto(r.m));
  const kpis = [
    ["% Show up", showUp(cur), prev && showUp(prev), " pts", fPct],
    ["% Cierre", cierre(cur), prev && cierre(prev), " pts", fPct],
    ["Agendadas", cur.agendadas, prev && prev.agendadas, "", (v) => v],
    ["Recaudado total", cur.totalRecaudado, prev && prev.totalRecaudado, " €", eur],
  ];
  const graficas = [
    { t: "Outbound (bienvenidas)", series: [["Outbound", D.map((r) => r.outbound), COL.out]] },
    { t: "Inbound y Lead Magnet", series: [["Inbound", D.map((r) => r.inbound), COL.in], ["Lead Magnet", D.map((r) => r.lm), COL.lm]] },
    { t: "Agendadas por origen", apilada: true, series: [["Inbound", D.map((r) => r.agIn), COL.in], ["Outbound", D.map((r) => r.agOut), COL.out], ["Lead Magnet", D.map((r) => r.agLM), COL.lm]] },
    { t: "% Inducción por origen", tipo: "line", f: fPct, series: [["Inbound", D.map((r) => induccion(r.agIn, r.inbound)), COL.in], ["Outbound", D.map((r) => induccion(r.agOut, r.outbound)), COL.out], ["Lead Magnet", D.map((r) => induccion(r.agLM, r.lm)), COL.lm]] },
    { t: "% Show up y % cierre", tipo: "line", f: fPct, series: [["% Show up", D.map(showUp), COL.in], ["% Cierre", D.map(cierre), COL.out]] },
    { t: "Ventas cerradas", series: [["Cerradas", D.map((r) => r.cerradas), COL.azul]] },
    { t: "Recaudado y contratado (total, con renovaciones)", tipo: "line", f: fEur, series: [["Recaudado", D.map((r) => r.totalRecaudado), COL.in], ["Contratado", D.map((r) => r.totalContratado), COL.out]] },
    { t: "Ticket medio (ventas nuevas)", tipo: "line", f: fEur, series: [["Ticket medio", D.map((r) => (r.cerradas ? r.ticket : null)), COL.azul]] },
  ];

  return (
    <div>
      <div className="v-periodo">
        <div className="chips">
          {[6, 12].map((x) => (
            <button key={x} className={`chip ${n === x ? "activo" : ""}`} onClick={() => setN(x)}>
              {x} meses
            </button>
          ))}
        </div>
        <span className="pista">El mes en curso ({nombreMes(cur.m)}) aún no está cerrado.</span>
      </div>
      <div className="kpi-grid">
        {kpis.map(([t, v, pv, suf, f]) => (
          <div className="kpi" key={t}>
            <div className="kpi-cuerpo">
              <div className="kpi-valor">{f(v)}</div>
              <div className="kpi-etiqueta">{t}</div>
              <div className="pista">
                <Delta a={v} b={pv} suf={suf} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="v-grid2">
        {graficas.map((g) => (
          <Grafica
            key={g.t}
            titulo={g.t}
            etiquetas={et}
            tipo={g.tipo || "bar"}
            apilada={g.apilada}
            formato={g.f}
            series={g.series.map(([nombre, datos, color]) => ({ nombre, datos, color }))}
          />
        ))}
      </div>
      <section className="bloque">
        <h3 className="bloque-titulo">Tabla de datos</h3>
        <div className="tabla-scroll">
          <table className="tabla">
            <thead>
              <tr>
                {["Mes", "Outbound", "Inbound", "LM", "Agend.", "% Ind. In", "% Show up", "% Cierre", "Cerradas", "Recaudado", "Contratado", "Ticket"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {D.map((r) => (
                <tr key={r.m}>
                  <td>{mesCorto(r.m)}</td>
                  <td>{r.outbound}</td>
                  <td>{r.inbound}</td>
                  <td>{r.lm}</td>
                  <td>{r.agendadas}</td>
                  <td>{pct(r.agIn, r.inbound)}</td>
                  <td>{pct(r.realizadas, r.realizadas + r.noshow)}</td>
                  <td>{pct(r.cerradas, r.realizadas)}</td>
                  <td>{r.cerradas}</td>
                  <td>{eur(r.totalRecaudado)}</td>
                  <td>{eur(r.totalContratado)}</td>
                  <td>{r.cerradas ? eur(r.ticket) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
