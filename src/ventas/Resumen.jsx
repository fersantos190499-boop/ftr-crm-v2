// Resumen por semana / mes / trimestre, con el formulario semanal y el
// accountability mensual de la academia. Mismas cifras que ftr-llamadas.

import { useEffect, useState } from "react";
import { Boton } from "../components/ui.jsx";
import {
  calcular,
  rangoPeriodo,
  semanas,
  nombreSemana,
  mesesDisponibles,
  trimestres,
  nombreMes,
  camposAcademia,
  videollamadas,
  cohorteWA,
  desgloseLeadMagnets,
  fuentesWA,
  motivosNoCierre,
  columnaExcel,
  eur,
  pct,
  pctNum,
  numES,
} from "./logica.js";
import { AccountabilityModal } from "./Formularios.jsx";

// Números del setter IA por semana. Misma clave que ftr-llamadas: como las dos
// apps están en la misma web (github.io), los números ya apuntados se conservan.
const claveSetter = (desde) => "ftr_setter_" + desde;
function leerSetter(desde) {
  try {
    return JSON.parse(localStorage.getItem(claveSetter(desde)) || "{}");
  } catch {
    return {};
  }
}

function Tabla({ titulo, color, filas }) {
  return (
    <div className="v-blk">
      <div className="v-blk-cab" style={{ background: color }}>
        {titulo}
      </div>
      <table>
        <tbody>
          {filas.map(([k, v, esPct], i) => (
            <tr key={i} className={esPct ? "v-pct" : ""}>
              <td>{k}</td>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const Suave = ({ children }) => <span className="pista">{children}</span>;

const CAMPOS_MES = [
  ["ig_outbound", "Outbound IG (bienvenidas)"],
  ["ig_inbound", "Inbound IG"],
  ["ig_lm", "Lead Magnet IG"],
  ["prop_inbound", "Propuestas Inbound"],
  ["prop_outbound", "Propuestas Outbound"],
  ["prop_lm", "Propuestas Lead Magnet"],
  ["enl_inbound", "Enlaces Inbound"],
  ["enl_outbound", "Enlaces Outbound"],
  ["enl_lm", "Enlaces Lead Magnet"],
  ["recaudado_r", "Recaudado renovaciones (€)"],
  ["contratado_r", "Contratado renovaciones (€)"],
];

function DatosDelMes({ mes, fila, onGuardar }) {
  const [f, setF] = useState({});
  useEffect(() => setF(Object.fromEntries(CAMPOS_MES.map(([k]) => [k, fila?.[k] || 0]))), [mes, fila]);
  return (
    <section className="bloque">
      <h3 className="bloque-titulo">Datos del mes que se meten a mano</h3>
      <p className="pista v-intro">
        Instagram (totales, propuestas y enlaces): los saca Claude de las conversaciones del setter. Lo de WhatsApp se suma solo con
        «Hoy». Renovaciones: del CRM.
      </p>
      <div className="v-grid3">
        {CAMPOS_MES.map(([k, l]) => (
          <label className="campo" key={k}>
            <span className="campo-label">{l}</span>
            <input className="campo-input" type="number" step="0.01" value={f[k] ?? 0} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <div className="modal-acciones">
        <Boton variante="primario" onClick={() => onGuardar({ mes, ...Object.fromEntries(CAMPOS_MES.map(([k]) => [k, +f[k] || 0])) })}>
          Guardar datos del mes
        </Boton>
      </div>
    </section>
  );
}

export default function Resumen({ V, hoy, periodo, setPeriodo, acciones, copiar }) {
  const meses = mesesDisponibles(V, hoy);
  const [acc, setAcc] = useState(false);
  const valido = periodo.valor && !(periodo.tipo === "mes" && !meses.includes(periodo.valor));
  const p = valido ? periodo : { tipo: "mes", valor: meses[0] };
  const R = rangoPeriodo(p);
  const r = calcular(V, R);
  const esSem = p.tipo === "semana";
  const esMes = p.tipo === "mes";

  const [setter, setSetter] = useState(() => (esSem ? leerSetter(R.desde) : {}));
  useEffect(() => setSetter(esSem ? leerSetter(R.desde) : {}), [esSem, R.desde]);
  const cambiaSetter = (k, v) => {
    const nuevo = { ...setter, [k]: v === "" ? undefined : +v };
    setSetter(nuevo);
    try {
      localStorage.setItem(claveSetter(R.desde), JSON.stringify(nuevo));
    } catch {}
  };

  const opciones = esSem
    ? semanas(hoy).map((l) => [l, nombreSemana(l)])
    : esMes
      ? meses.map((m) => [m, nombreMes(m)])
      : trimestres(V, hoy).map((t) => [t, t.replace("-T", " · T")]);
  const cambiaTipo = (tipo) =>
    setPeriodo({ tipo, valor: tipo === "semana" ? semanas(hoy)[0] : tipo === "mes" ? meses[0] : trimestres(V, hoy)[0] });

  const campos = camposAcademia(r, setter);
  const vids = esSem ? videollamadas(V, R) : [];
  const cz = cohorteWA(V, R);
  const lms = desgloseLeadMagnets(r);
  const motivos = motivosNoCierre(V, R);
  const porFuenteWA = Object.entries(r.wa.reduce((o, w) => ((o[w.fuente || "Sin dato"] = (o[w.fuente || "Sin dato"] || 0) + 1), o), {}));

  return (
    <div>
      <div className="v-periodo">
        <div className="chips">
          {[
            ["semana", "Semana"],
            ["mes", "Mes"],
            ["tri", "Trimestre"],
          ].map(([t, l]) => (
            <button key={t} className={`chip ${p.tipo === t ? "activo" : ""}`} onClick={() => cambiaTipo(t)}>
              {l}
            </button>
          ))}
        </div>
        <select className="campo-input" value={p.valor} onChange={(e) => setPeriodo({ ...p, valor: e.target.value })}>
          {opciones.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {esSem && (
        <>
          <section className="bloque">
            <h3 className="bloque-titulo">
              Formulario de la academia · {R.desde} — {R.hasta}
            </h3>
            <p className="pista v-intro">
              Mismo orden que su formulario. Lo de Instagram lo apunta el setter IA: mete sus números y te suma el total de cada casilla.
            </p>
            {campos.map((f) => (
              <div className="v-casilla" key={f.k}>
                <div className="v-casilla-txt">
                  <div className="v-casilla-titulo">{f.t}</div>
                  <div className="pista">
                    {f.app != null && (
                      <>
                        {f.appTxt}: <b>{f.app}</b>
                      </>
                    )}
                    {f.setter && (
                      <>
                        {f.app != null ? " + " : ""}setter IA{" "}
                        <input
                          className="campo-input v-input-corto"
                          type="number"
                          min="0"
                          value={setter[f.k] ?? ""}
                          onChange={(e) => cambiaSetter(f.k, e.target.value)}
                        />
                      </>
                    )}
                    {f.nota && <div>{f.nota}</div>}
                  </div>
                </div>
                <div className="v-casilla-valor">
                  <strong>{f.total}</strong>
                  <Boton onClick={() => copiar([f.total], "Copiado")}>Copiar</Boton>
                </div>
              </div>
            ))}
            <div className="modal-acciones">
              <Boton variante="primario" onClick={() => copiar([`Semana ${R.desde} — ${R.hasta}`, ...campos.map((f) => `${f.t}: ${f.total}`)], "Casillas copiadas")}>
                Copiar las 6 casillas
              </Boton>
            </div>
          </section>

          <section className="bloque">
            <h3 className="bloque-titulo">
              Videollamadas de la semana <span className="cuenta">{vids.length}</span>
            </h3>
            <p className="pista v-intro">Las que se agendaron o tenían la videollamada esta semana, con el resultado ya traducido a los estados de la academia.</p>
            {vids.length ? (
              <>
                <div className="tabla-scroll">
                  <table className="tabla">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Nombre</th>
                        <th>Móvil</th>
                        <th>Resultado</th>
                        <th>Contexto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vids.map((v) => (
                        <tr key={v.id}>
                          <td>
                            {v.fecha}
                            {v.sinDia && <Suave> (sin día)</Suave>}
                          </td>
                          <td>{v.nombre}</td>
                          <td>{v.movil}</td>
                          <td>
                            <b>{v.res}</b>
                          </td>
                          <td className="pista">{v.ctx}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="modal-acciones">
                  <Boton
                    onClick={() =>
                      copiar(
                        [
                          `Videollamadas de la academia · semana ${R.desde} — ${R.hasta}`,
                          "Fecha\tNombre\tMóvil\tResultado\tContexto",
                          ...vids.map((v) => [v.fecha, v.nombre, v.movil, v.res, v.ctx].join("\t")),
                        ],
                        `${vids.length} videollamadas copiadas`
                      )
                    }
                  >
                    Copiar videollamadas
                  </Boton>
                </div>
              </>
            ) : (
              <p className="pista">Ninguna videollamada esta semana.</p>
            )}
          </section>

          <div className="v-grid2">
            <Tabla
              titulo="WHATSAPP"
              color="#2f6b3a"
              filas={[
                [<><b>Inbound WhatsApp</b> <Suave>(personas que escribieron)</Suave></>, r.inboundWA],
                ...porFuenteWA.map(([k, v]) => [<Suave>· {k}</Suave>, v]),
                ["Llamadas propuestas", r.propInWA],
                ["Enlaces de agenda enviados", r.enlInWA],
                ["Agendadas por WhatsApp", r.agWA],
                [<>% Inducción WhatsApp <Suave>(agendadas / inbound)</Suave></>, pct(r.agWA, r.inboundWA), true],
              ]}
            />
            <Tabla
              titulo="LLAMADAS (Instagram + WhatsApp)"
              color="#24467a"
              filas={[
                [<>Agendadas <Suave>(IG {r.agIG} + WA {r.agWA})</Suave></>, r.agendadas],
                ["Realizadas", r.realizadas],
                ["No show", r.noshow],
                ...(r.pendientes ? [["Pendientes o próximas", r.pendientes]] : []),
                ["% Show up", pct(r.realizadas, r.realizadas + r.noshow), true],
                ["Cerradas", r.cerradas],
                ["% Cierre", pct(r.cerradas, r.realizadas), true],
                ["Recaudado (ventas nuevas)", eur(r.recaudado)],
                ["Contratado (ventas nuevas)", eur(r.contratado)],
              ]}
            />
          </div>
          <p className="pista">
            Cada cifra cuenta lo que pasó esa semana: inbound = día que te escribió, propuestas y enlaces = día que los enviaste, agendadas = día
            que reservó. Instagram (outbound, inbound IG) se mete por mes y no sale aquí.
          </p>
        </>
      )}

      {!esSem && (
        <>
          {esMes ? (
            <>
              <DatosDelMes mes={R.meses[0]} fila={V.meses.find((x) => x.mes === R.meses[0])} onGuardar={acciones.guardarMes} />
              <div className="modal-acciones" style={{ marginBottom: 14 }}>
                <Boton variante="primario" onClick={() => setAcc(true)}>
                  Rellenar accountability de {nombreMes(R.meses[0])}
                </Boton>
              </div>
            </>
          ) : (
            <p className="pista">Vista de trimestre: suma de los 3 meses. Los datos manuales se editan mes a mes.</p>
          )}

          <h3 className="v-h">Para la academia</h3>
          <div className="v-grid2">
            <Tabla
              titulo="CONVERSACIONES"
              color="#2f6b3a"
              filas={[
                ["Outbound", r.outbound],
                ["Agendadas Outbound", r.agOut],
                ["% Inducción Outbound", pct(r.agOut, r.outbound), true],
                [<>Inbound <Suave>(IG {r.inboundIG} + WA {r.inboundWA})</Suave></>, r.inbound],
                ["Agendadas Inbound", r.agIn],
                ["% Inducción Inbound", pct(r.agIn, r.inbound), true],
              ]}
            />
            <Tabla
              titulo="LEAD MAGNET"
              color="#e8734a"
              filas={[
                ["Lead Magnet (IG)", r.lm],
                ["Agendadas Lead Magnet", r.agLM],
                ["% Inducción Lead Magnet", pct(r.agLM, r.lm), true],
              ]}
            />
          </div>

          <div className="v-blk">
            <div className="v-blk-cab" style={{ background: "#3d5a80" }}>
              EMBUDO POR ORIGEN
            </div>
            <div className="tabla-scroll">
              <table className="v-embudo">
                <thead>
                  <tr>
                    <th></th>
                    <th>Inbound</th>
                    <th>Outbound</th>
                    <th>LM</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Conversaciones", r.inbound, r.outbound, r.lm, r.inbound + r.outbound + r.lm],
                    ["Propuestas", r.propIn, r.propOut, r.propLM, r.propuestas],
                    ["Enlaces", r.enlIn, r.enlOut, r.enlLM, r.enlaces],
                    ["Agendadas", r.agIn, r.agOut, r.agLM, r.agendadas],
                  ].map(([k, ...vs]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      {vs.map((v, i) => (
                        <td key={i}>{v}</td>
                      ))}
                    </tr>
                  ))}
                  {[
                    ["% Conv. → propuesta", [r.propIn, r.inbound], [r.propOut, r.outbound], [r.propLM, r.lm], [r.propuestas, r.inbound + r.outbound + r.lm]],
                    ["% Propuesta → enlace", [r.enlIn, r.propIn], [r.enlOut, r.propOut], [r.enlLM, r.propLM], [r.enlaces, r.propuestas]],
                    ["% Enlace → agenda", [r.agIn, r.enlIn], [r.agOut, r.enlOut], [r.agLM, r.enlLM], [r.agendadas, r.enlaces]],
                  ].map(([k, ...vs]) => (
                    <tr key={k} className="v-pct">
                      <td>{k}</td>
                      {vs.map(([a, b], i) => (
                        <td key={i}>{pct(a, b)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="pista" style={{ padding: "0 12px 10px", margin: 0 }}>
              Inbound = Instagram + WhatsApp (WA: {r.inboundWA} inbound, {r.propInWA} propuestas, {r.enlInWA} enlaces).
            </p>
          </div>

          <div className="v-grid2">
            <Tabla
              titulo="LEADS (para la academia)"
              color="#3d5a80"
              filas={[
                ["Llamadas propuestas totales", r.propuestas],
                ["% Agendadas / propuestas", pct(r.agendadas, r.propuestas), true],
                [<><b>Leads</b> <Suave>(inbound + propuestas outbound y LM)</Suave></>, r.leads],
                ["% Agendadas / leads", pct(r.agendadas, r.leads), true],
              ]}
            />
            <Tabla
              titulo="VENTAS"
              color="#24467a"
              filas={[
                [<>Agendadas <Suave>(reservadas este periodo)</Suave></>, r.agendadas],
                [<>Llamadas del periodo <Suave>(la videollamada caía en estas fechas)</Suave></>, r.llamadasPeriodo],
                ["Realizadas", r.realizadas],
                ["No show", r.noshow],
                ...(r.pendientes ? [["Pendientes o próximas", r.pendientes]] : []),
                [<>% Show up <Suave>(realizadas / realizadas + no show)</Suave></>, pct(r.realizadas, r.realizadas + r.noshow), true],
                ["Cerradas (= altas programa)", r.cerradas],
                [<>% Cierre <Suave>(cerradas / realizadas)</Suave></>, pct(r.cerradas, r.realizadas), true],
              ]}
            />
            <Tabla
              titulo="RECAUDACIÓN"
              color="#6a1f3a"
              filas={[
                ["Recaudado", eur(r.recaudado)],
                ["Contratado", eur(r.contratado)],
                ["Recaudado R", eur(r.recaudadoR)],
                ["Contratado R", eur(r.contratadoR)],
                [<b>Total Recaudado</b>, eur(r.totalRecaudado)],
                [<b>Total Contratado</b>, eur(r.totalContratado)],
              ]}
            />
          </div>
          <div className="modal-acciones" style={{ justifyContent: "flex-start", flexWrap: "wrap" }}>
            <Boton variante="primario" onClick={() => copiar(columnaExcel(r), "Columna copiada")}>
              Copiar columna para el Excel
            </Boton>
            <Boton onClick={() => copiar([r.lm, r.agLM, numES(pctNum(r.agLM, r.lm)) + "%"], "Lead Magnet copiado")}>Copiar Lead Magnet</Boton>
            <Boton
              onClick={() =>
                copiar(
                  [
                    ["", "Inbound", "Outbound", "Lead Magnet", "Total"],
                    ["Conversaciones", r.inbound, r.outbound, r.lm, r.inbound + r.outbound + r.lm],
                    ["Propuestas", r.propIn, r.propOut, r.propLM, r.propuestas],
                    ["Enlaces", r.enlIn, r.enlOut, r.enlLM, r.enlaces],
                    ["Agendadas", r.agIn, r.agOut, r.agLM, r.agendadas],
                  ].map((f) => f.join("\t")),
                  "Embudo copiado"
                )
              }
            >
              Copiar embudo
            </Boton>
          </div>
          <p className="pista">Se copia en el mismo orden que tu hoja (Outbound → Total Contratado). Pega en la primera celda de la columna del mes.</p>
        </>
      )}

      <h3 className="v-h">Solo para ti</h3>
      <section className="bloque">
        <h3 className="bloque-titulo">¿Hasta dónde llegan los inbound de WhatsApp?</h3>
        <p className="pista v-intro">Personas que escribieron en este periodo, con su avance hasta hoy.</p>
        {cz.total ? (
          <div className="tabla-scroll">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Etapa</th>
                  <th>Personas</th>
                  <th>% del total</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Escribieron", cz.total],
                  ["Les propusiste llamada", cz.prop],
                  ["Les enviaste enlace", cz.enl],
                  ["Agendaron", cz.ag],
                  ["Hicieron la llamada", cz.real],
                  ["Cerraron", cz.cer],
                  ["Descartados", cz.desc],
                  ["Aún en curso / sin respuesta", cz.curso],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{v}</td>
                    <td>{pct(v, cz.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="pista">Aún no hay inbound de WhatsApp registrados con nombre en este periodo.</p>
        )}
      </section>
      <div className="v-grid2">
        <Tabla titulo="Inbound WhatsApp por fuente" color="#2f6b3a" filas={fuentesWA(r)} />
        <Tabla titulo="Motivos de no cierre" color="#c0392b" filas={motivos.length ? motivos : [["Ninguno", ""]]} />
      </div>
      <section className="bloque">
        <h3 className="bloque-titulo">Por lead magnet <span className="pista">(IG + WA)</span></h3>
        {lms.length ? (
          <div className="tabla-scroll">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Lead magnet</th>
                  <th>Inbound WA</th>
                  <th>Agendadas</th>
                  <th>Cerradas</th>
                  <th>Recaudado</th>
                </tr>
              </thead>
              <tbody>
                {lms.map(([n, v]) => (
                  <tr key={n}>
                    <td>{n}</td>
                    <td>{v.wa}</td>
                    <td>{v.ag}</td>
                    <td>{v.cer}</td>
                    <td>{eur(v.rec)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="pista">Sin datos de lead magnets en este periodo.</p>
        )}
      </section>
      <div className="kpi-grid">
        {[
          ["Llamadas sin resultado", r.pendientes],
          ["Ticket medio", r.cerradas ? eur(r.contratado / r.cerradas) : "—"],
          ["Agendadas → venta", pct(r.cerradas, r.agendadas)],
        ].map(([t, v]) => (
          <div className="kpi" key={t}>
            <div className="kpi-cuerpo">
              <div className="kpi-valor">{v}</div>
              <div className="kpi-etiqueta">{t}</div>
            </div>
          </div>
        ))}
      </div>

      {acc && <AccountabilityModal mes={R.meses[0]} r={r} copiar={copiar} onCerrar={() => setAcc(false)} />}
    </div>
  );
}
