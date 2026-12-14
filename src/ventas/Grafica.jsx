// Gráfica sencilla en SVG (barras, barras apiladas o líneas) para Evolución.
// Sin librerías: así no se carga nada de fuera y funciona sin conexión.

import { useState } from "react";

export default function Grafica({ titulo, etiquetas, series, tipo = "bar", apilada = false, formato = (v) => v }) {
  const [hover, setHover] = useState(null);
  // Medidas pensadas para media columna (dos gráficas por fila): así el texto se lee.
  const W = 340;
  const H = 180;
  const izq = 38;
  const base = H - 24;
  const arriba = 12;
  const n = etiquetas.length;
  const paso = (W - izq) / Math.max(n, 1);
  const valores = (i) => series.map((s) => s.datos[i]).filter((v) => v != null);
  const max = Math.max(
    1,
    ...etiquetas.map((_, i) => (apilada ? valores(i).reduce((a, b) => a + b, 0) : Math.max(0, ...valores(i))))
  );
  const y = (v) => base - (v / max) * (base - arriba);
  const lineas = [0, 0.5, 1].map((f) => max * f);
  const anchoBarra = apilada || tipo === "line" ? Math.min(28, paso * 0.5) : Math.min(16, (paso * 0.7) / series.length);

  return (
    <div className="bloque v-grafica">
      <h3 className="bloque-titulo">{titulo}</h3>
      {series.length > 1 && (
        <div className="grafica-leyenda">
          {series.map((s) => (
            <span key={s.nombre}>
              <i style={{ background: s.color }} />
              {s.nombre}
            </span>
          ))}
        </div>
      )}
      <div className="grafica-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="grafica" preserveAspectRatio="xMidYMid meet" role="img" aria-label={titulo}>
          {lineas.map((v) => (
            <g key={v}>
              <line x1={izq} x2={W} y1={y(v)} y2={y(v)} stroke="#eef1f4" />
              <text x={izq - 6} y={y(v) + 4} textAnchor="end" className="grafica-eje">
                {formato(Math.round(v))}
              </text>
            </g>
          ))}
          {etiquetas.map((e, i) => {
            const cx = izq + paso * i + paso / 2;
            let acumulado = 0;
            return (
              <g key={e} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={izq + paso * i} y={arriba} width={paso} height={base - arriba} fill={hover === i ? "#f4f7f9" : "transparent"} />
                {tipo === "bar" &&
                  series.map((s, j) => {
                    const v = s.datos[i] || 0;
                    if (apilada) {
                      const y0 = y(acumulado);
                      acumulado += v;
                      return <rect key={s.nombre} x={cx - anchoBarra / 2} y={y(acumulado)} width={anchoBarra} height={Math.max(0, y0 - y(acumulado))} fill={s.color} />;
                    }
                    const x = cx - (anchoBarra * series.length) / 2 + anchoBarra * j;
                    return <rect key={s.nombre} x={x} y={y(v)} width={anchoBarra - 2} height={base - y(v)} rx={3} fill={s.color} />;
                  })}
                <text x={cx} y={H - 6} textAnchor="middle" className="grafica-eje">
                  {e}
                </text>
              </g>
            );
          })}
          {tipo === "line" &&
            series.map((s) => {
              const puntos = s.datos.map((v, i) => (v == null ? null : [izq + paso * i + paso / 2, y(v)])).filter(Boolean);
              return (
                <g key={s.nombre}>
                  <polyline points={puntos.map((p) => p.join(",")).join(" ")} fill="none" stroke={s.color} strokeWidth={2} />
                  {puntos.map(([px, py], i) => (
                    <circle key={i} cx={px} cy={py} r={4} fill={s.color} stroke="#fff" strokeWidth={2} />
                  ))}
                </g>
              );
            })}
        </svg>
        {hover != null && (
          <div className="grafica-tip" style={{ left: `${((izq + paso * hover + paso / 2) / W) * 100}%` }}>
            <b>{etiquetas[hover]}</b>
            {series.map((s) => (
              <span key={s.nombre}>
                {s.nombre}: {s.datos[hover] == null ? "—" : formato(s.datos[hover])}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
