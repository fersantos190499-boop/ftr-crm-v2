// Resultado anual: mes a mes, hucha de impuestos y gastos por categoría.
import { MESES, mesKey, finMetrics, fmtMoney, fmtPct, avg } from "./logica.js";
import { Stat, AnoNav, colorMargen } from "./Piezas.jsx";

export default function Resultado({ ano, setAno, F, efectivos }) {
  const { gastos, categorias, objetivos } = F;
  const keys = MESES.map((_, i) => mesKey(ano, i + 1));
  const porMes = keys.map((k) => finMetrics([k], gastos, efectivos, categorias));
  const anual = finMetrics(keys, gastos, efectivos, categorias);
  const trimestres = [0, 1, 2, 3].map((t) => {
    const f = finMetrics(keys.slice(t * 3, t * 3 + 3), gastos, efectivos, categorias);
    return { t: t + 1, ...f, irpf: f.benAntes !== null ? (Math.max(f.benAntes, 0) * objetivos.irpfPct) / 100 : null };
  });
  const color = (m) => colorMargen(m, objetivos) || undefined;

  return (
    <div>
      <div className="v-periodo">
        <AnoNav ano={ano} setAno={setAno} />
      </div>
      <section className="bloque">
        <div className="f-stats">
          <Stat titulo={`Facturación ${ano}`} valor={fmtMoney(anual.facturacion, 0)} />
          <Stat titulo={`Cash collected ${ano}`} valor={fmtMoney(anual.cobrado, 0)} />
          <Stat titulo="Gastos" valor={fmtMoney(anual.gastos, 0)} pista={`Impuestos: ${fmtMoney(anual.impuestos, 0)}`} />
          <Stat titulo="Beneficio real" valor={fmtMoney(anual.benDespues, 0)} />
          <Stat titulo={`% antes de impuestos (objetivo ${objetivos.margen}%)`} valor={fmtPct(anual.margenAntes)} color={color(anual.margenAntes)} />
          <Stat titulo="% después de impuestos" valor={fmtPct(anual.margenDespues)} />
        </div>
      </section>

      <section className="bloque">
        <h3 className="bloque-titulo">Mes a mes</h3>
        <div className="tabla-scroll">
          <table className="tabla f-tabla">
            <thead>
              <tr>
                {["Mes", "Facturación", "Cash collected", "Gastos", "Impuestos", "Beneficio real", "% antes imp.", "% después imp."].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {porMes.map((m, i) => (
                <tr key={i}>
                  <td>
                    <b>{MESES[i]}</b>
                  </td>
                  <td className="pista">{fmtMoney(m.facturacion)}</td>
                  <td>{fmtMoney(m.cobrado)}</td>
                  <td>{fmtMoney(m.gastos)}</td>
                  <td className="pista">{fmtMoney(m.impuestos)}</td>
                  <td>
                    <b>{fmtMoney(m.benDespues)}</b>
                  </td>
                  <td style={{ color: color(m.margenAntes), fontWeight: 700 }}>{fmtPct(m.margenAntes)}</td>
                  <td>{fmtPct(m.margenDespues)}</td>
                </tr>
              ))}
              <tr className="f-total">
                <td>Media</td>
                <td>{fmtMoney(avg(porMes.map((m) => m.facturacion)))}</td>
                <td>{fmtMoney(avg(porMes.map((m) => m.cobrado)))}</td>
                <td>{fmtMoney(avg(porMes.map((m) => m.gastos)))}</td>
                <td>{fmtMoney(avg(porMes.map((m) => m.impuestos)))}</td>
                <td>{fmtMoney(avg(porMes.map((m) => m.benDespues)))}</td>
                <td></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="bloque">
        <h3 className="bloque-titulo">Hucha de impuestos por trimestre</h3>
        <p className="pista v-intro">
          Estimación de IRPF: {objetivos.irpfPct}% del beneficio antes de impuestos del trimestre (cámbialo en Ajustes con lo que te diga tu
          gestor).
        </p>
        <div className="f-stats">
          {trimestres.map((t) => (
            <Stat
              key={t.t}
              titulo={`${t.t}º trimestre`}
              valor={fmtMoney(t.irpf, 0)}
              pista={t.benAntes === null ? "Sin cash collected" : `Beneficio antes de imp. ${fmtMoney(t.benAntes, 0)}`}
            />
          ))}
        </div>
      </section>

      <section className="bloque">
        <h3 className="bloque-titulo">Gastos por categoría</h3>
        <div className="tabla-scroll">
          <table className="tabla f-tabla">
            <thead>
              <tr>
                <th>Categoría</th>
                {MESES.map((m) => (
                  <th key={m}>{m}</th>
                ))}
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {categorias.map((c) => {
                const vals = keys.map((k) => {
                  const r = gastos.filter((g) => g.mes === k && g.categoria === c.nombre);
                  return r.length ? r.reduce((s, g) => s + Number(g.importe || 0), 0) : null;
                });
                return (
                  <tr key={c.nombre}>
                    <td>
                      <b>{c.nombre}</b>
                    </td>
                    {vals.map((v, i) => (
                      <td key={i} className={v ? "" : "pista"}>
                        {v === null ? "" : fmtMoney(v)}
                      </td>
                    ))}
                    <td>
                      <b>{fmtMoney(vals.reduce((s, v) => s + (v || 0), 0))}</b>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
