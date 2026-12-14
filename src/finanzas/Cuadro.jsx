// Cuadro de mandos de la academia: mismas secciones y mismo "Copiar" que ftr-finanzas.
// Leads, agendas y cierres: de Ventas en los meses con datos de Ventas (si no, tablas antiguas).
import { useMemo, useState } from "react";
import { Boton } from "../components/ui.jsx";
import { MESES, mesKey, finMetrics, buildSecciones, crmAgg, fmtBy, tsvBy } from "./logica.js";
import { metricasLeads } from "./ingresos.js";
import { AnoNav, VERDE, ROJO } from "./Piezas.jsx";

export default function Cuadro({ ano, setAno, F, efectivos, doc, crmMes, V, copiar }) {
  const { gastos, categorias, objetivos, leads, bienvenidas, errorLeads } = F;
  const [trim, setTrim] = useState(Math.floor(new Date().getMonth() / 3));
  const [copiado, setCopiado] = useState("");
  const keys = MESES.map((_, i) => mesKey(ano, i + 1));
  const secciones = useMemo(() => buildSecciones(objetivos), [objetivos]);

  // Columnas: Ene Feb Mar T1 | Abr May Jun T2 | … | Anual
  const cols = [];
  [0, 1, 2, 3].forEach((t) => {
    keys.slice(t * 3, t * 3 + 3).forEach((k, i) => cols.push({ label: MESES[t * 3 + i], keys: [k] }));
    cols.push({ label: `T${t + 1}`, keys: keys.slice(t * 3, t * 3 + 3), real: true });
  });
  cols.push({ label: "Anual", keys, real: true });

  const data = useMemo(
    () =>
      cols.map((c) => ({
        f: finMetrics(c.keys, gastos, efectivos, categorias),
        l: metricasLeads({ V, leads, bienvenidas }, c.keys),
        c: crmAgg(c.keys, doc, crmMes),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ano, gastos, efectivos, categorias, leads, bienvenidas, doc, crmMes, V]
  );

  const deVentas = data.slice(0, -1).filter((d, i) => !cols[i].real && d.l.origen.includes("ventas")).length;

  const copiarSec = (sec) => {
    const idx = [trim * 4, trim * 4 + 1, trim * 4 + 2, trim * 4 + 3];
    copiar(
      sec.filas.map((fila) => idx.map((i) => tsvBy(fila.get(data[i].f, data[i].l, data[i].c), fila.fmt)).join("\t")),
      () => {
        setCopiado(sec.nombre);
        setTimeout(() => setCopiado(""), 2500);
      }
    );
  };

  return (
    <div>
      <div className="v-periodo">
        <AnoNav ano={ano} setAno={setAno} />
        <label className="f-trim">
          <span className="campo-label">Trimestre para copiar</span>
          <select className="campo-input" value={trim} onChange={(e) => setTrim(Number(e.target.value))}>
            {[0, 1, 2, 3].map((t) => (
              <option key={t} value={t}>
                {t + 1}º
              </option>
            ))}
          </select>
        </label>
      </div>
      {errorLeads && (
        <div className="v-aviso-ambar">No he podido leer las tablas antiguas de leads: {errorLeads}. Los meses anteriores a Ventas salen vacíos.</div>
      )}
      <p className="pista">
        «Copiar» copia los 3 meses y el REAL del trimestre elegido. En el Excel de la academia, haz clic en la celda de la primera fila de la
        sección, en el primer mes del trimestre, y pega. Clientes, renovaciones y bajas salen del CRM.{" "}
        {deVentas > 0
          ? `Conversaciones y ventas salen de Ventas en ${deVentas} ${deVentas === 1 ? "mes" : "meses"} de ${ano} (los demás, de las tablas antiguas). El % show up de esos meses es realizadas / (realizadas + no show), como en Ventas.`
          : "Conversaciones y ventas de este año salen de las tablas antiguas de leads."}
      </p>
      {secciones.map((sec) => (
        <section key={sec.nombre} className="bloque">
          <div className="f-cab">
            <div>
              <h3 className="bloque-titulo" style={{ marginBottom: 0 }}>
                {sec.nombre}
              </h3>
              <div className="pista">Hoja «{sec.hoja}»</div>
            </div>
            {!sec.extra && <Boton onClick={() => copiarSec(sec)}>{copiado === sec.nombre ? "Copiado ✓" : `Copiar T${trim + 1}`}</Boton>}
          </div>
          <div className="tabla-scroll">
            <table className="tabla f-tabla f-cuadro">
              <thead>
                <tr>
                  <th style={{ minWidth: 150 }}>Métrica</th>
                  {cols.map((c) => (
                    <th key={c.label} className={c.real ? "f-real" : ""}>
                      {c.label}
                    </th>
                  ))}
                  <th>Objetivo</th>
                </tr>
              </thead>
              <tbody>
                {sec.filas.map((fila) => (
                  <tr key={fila.label}>
                    <td>
                      <b>{fila.label}</b>
                    </td>
                    {cols.map((c, i) => {
                      const v = fila.get(data[i].f, data[i].l, data[i].c);
                      const ok = fila.ok && v !== null && v !== undefined ? fila.ok(v, data[i].f) : null;
                      return (
                        <td key={c.label} className={c.real ? "f-real" : ""} style={ok === null ? undefined : { color: ok ? VERDE : ROJO }}>
                          {fmtBy(v, fila.fmt)}
                        </td>
                      );
                    })}
                    <td className="pista">{fila.goal || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
