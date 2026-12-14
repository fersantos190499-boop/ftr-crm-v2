// Cierre de mes: gastos por categoría, ingresos y resultado del mes.
import { useState } from "react";
import { Boton } from "../components/ui.jsx";
import { gastosMes, sugerencia, finMetrics, fmtMoney, fmtPct, uid, parseNum, round2, mesLabel } from "./logica.js";
import { usaReglaNueva, ingresosCalculados, CORTE_INGRESOS } from "./ingresos.js";
import { NumInput, FilaPendiente, Stat, MesNav, colorMargen } from "./Piezas.jsx";

const hay = (v) => v !== null && v !== undefined;

function Gastos({ mes, F }) {
  const { gastos, categorias, acciones } = F;
  const delMes = gastosMes(gastos, mes);
  const [abierto, setAbierto] = useState(false);
  const [nuevo, setNuevo] = useState({ categoria: "Otros", importe: "", nota: "" });
  const [err, setErr] = useState("");
  const pendientes = categorias.filter((c) => !delMes.some((g) => g.categoria === c.nombre));
  const confirmadas = categorias.length - pendientes.length;

  const confirmarPendientes = () => {
    const rows = pendientes.map((c) => ({ id: uid(), mes, categoria: c.nombre, importe: sugerencia(c, mes, gastos), nota: null }));
    if (rows.length) acciones.addGastos(rows);
  };
  const anadir = () => {
    const n = parseNum(nuevo.importe);
    if (n === null || Number.isNaN(n)) return setErr("Escribe un importe válido");
    if (nuevo.categoria === "Otros" && !nuevo.nota.trim()) return setErr("En Otros, apunta el motivo (por ejemplo, Fontanero)");
    acciones.addGastos([{ id: uid(), mes, categoria: nuevo.categoria, importe: round2(n), nota: nuevo.nota.trim() || null }]);
    setNuevo({ categoria: nuevo.categoria, importe: "", nota: "" });
    setErr("");
    setAbierto(false);
  };

  return (
    <section className="bloque">
      <div className="f-cab">
        <h3 className="bloque-titulo">Gastos</h3>
        <span className="f-cab-der">
          <span className={`pill ${pendientes.length ? "f-pill-ambar" : "f-pill-verde"}`}>
            {confirmadas} de {categorias.length} confirmados
          </span>
          {pendientes.length > 0 && (
            <Boton variante="primario" onClick={confirmarPendientes}>
              Confirmar pendientes
            </Boton>
          )}
        </span>
      </div>
      <p className="pista v-intro">En gris, lo que se confirmará si pulsas «Confirmar».</p>
      {categorias.map((c) => {
        const filas = delMes.filter((g) => g.categoria === c.nombre);
        const sug = sugerencia(c, mes, gastos);
        return (
          <div key={c.nombre} className="f-gasto">
            <div className="f-gasto-fila">
              <span>
                <b>{c.nombre}</b> <span className="pista">{c.frecuencia}</span>
              </span>
              {filas.length === 0 && (
                <FilaPendiente
                  sug={sug}
                  onConfirm={(n) => acciones.addGastos([{ id: uid(), mes, categoria: c.nombre, importe: n === null ? sug : n, nota: null }])}
                />
              )}
              {filas.length === 1 && (
                <>
                  <NumInput
                    value={Number(filas[0].importe)}
                    onSave={(n) => (n === null ? acciones.deleteGasto(filas[0].id) : acciones.updateGasto({ ...filas[0], importe: n }))}
                  />
                  <Boton onClick={() => acciones.deleteGasto(filas[0].id)}>✕</Boton>
                </>
              )}
              {filas.length > 1 && (
                <>
                  <b className="f-num-fijo">{fmtMoney(filas.reduce((s, g) => s + Number(g.importe || 0), 0))}</b>
                  <span style={{ width: 38 }} />
                </>
              )}
            </div>
            {filas.length === 1 && filas[0].nota && <div className="pista">{filas[0].nota}</div>}
            {filas.length > 1 &&
              filas.map((g) => (
                <div key={g.id} className="f-gasto-fila f-gasto-sub">
                  <span className="pista">{g.nota || "Sin nota"}</span>
                  <NumInput
                    value={Number(g.importe)}
                    ancho={100}
                    onSave={(n) => (n === null ? acciones.deleteGasto(g.id) : acciones.updateGasto({ ...g, importe: n }))}
                  />
                  <Boton onClick={() => acciones.deleteGasto(g.id)}>✕</Boton>
                </div>
              ))}
          </div>
        );
      })}
      <div style={{ marginTop: 12 }}>
        {!abierto ? (
          <Boton onClick={() => setAbierto(true)}>+ Añadir gasto con nota</Boton>
        ) : (
          <div className="f-nuevo">
            <label className="campo">
              <span className="campo-label">Categoría</span>
              <select className="campo-input" value={nuevo.categoria} onChange={(e) => setNuevo({ ...nuevo, categoria: e.target.value })}>
                {categorias.map((c) => (
                  <option key={c.nombre}>{c.nombre}</option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span className="campo-label">Importe (€)</span>
              <input className="campo-input" inputMode="decimal" placeholder="85,50" value={nuevo.importe} onChange={(e) => (setNuevo({ ...nuevo, importe: e.target.value }), setErr(""))} />
            </label>
            <label className="campo">
              <span className="campo-label">Motivo</span>
              <input className="campo-input" placeholder="Fontanero" value={nuevo.nota} onChange={(e) => (setNuevo({ ...nuevo, nota: e.target.value }), setErr(""))} />
            </label>
            <span style={{ display: "flex", gap: 6, alignSelf: "end" }}>
              <Boton variante="primario" onClick={anadir}>
                Añadir
              </Boton>
              <Boton onClick={() => (setAbierto(false), setErr(""))}>Cancelar</Boton>
            </span>
            {err && <div className="f-error-txt">{err}</div>}
          </div>
        )}
        <p className="pista">Si en una categoría hay más de un gasto, se suman y se ven por separado.</p>
      </div>
    </section>
  );
}

// Ingresos hasta octubre de 2026: como ftr-finanzas (lo escrito manda; vacío = CRM).
function IngresosAntiguos({ mes, md, cm, acciones }) {
  const pista = (campo, n) => {
    if (!cm || !n) return "El CRM no tiene datos este mes";
    const v = fmtMoney(cm[campo]);
    return hay(md[campo]) ? `Manda lo que has escrito. El CRM dice ${v}; borra el campo para usarlo.` : `Del CRM: ${v}. Escribe solo si quieres corregirlo.`;
  };
  return (
    <>
      <label className="campo">
        <span className="campo-label">Facturación (vendido este mes, €)</span>
        <NumInput ancho="100%" align="left" value={md.facturacion ?? null} placeholder={cm?.nVentas ? String(round2(cm.facturacion)).replace(".", ",") : ""} onSave={(n) => acciones.updateMes(mes, { facturacion: n })} />
        <span className="pista">{pista("facturacion", cm?.nVentas)}</span>
      </label>
      <label className="campo">
        <span className="campo-label">Cash collected (cobrado este mes, €)</span>
        <NumInput ancho="100%" align="left" value={md.cobrado ?? null} placeholder={cm?.nCobros ? String(round2(cm.cobrado)).replace(".", ",") : ""} onSave={(n) => acciones.updateMes(mes, { cobrado: n })} />
        <span className="pista">{pista("cobrado", cm?.nCobros)}</span>
      </label>
    </>
  );
}

// Ingresos desde noviembre de 2026: CRM + otros ingresos. Lo escrito a mano manda, con aviso.
function IngresosNuevos({ mes, md, crmMes, otros, acciones }) {
  const calc = ingresosCalculados(crmMes, otros, mes);
  const cm = crmMes[mes];
  const fila = (campo, titulo, crm, n) => {
    const manual = hay(md[campo]);
    const total = calc[campo];
    return (
      <div className="f-ingreso">
        <div className="campo-label">{titulo}</div>
        <div className="f-ingreso-cuenta">
          CRM {fmtMoney(n ? crm : 0)} + otros {fmtMoney(calc.otros)} = <b>{fmtMoney(total ?? 0)}</b>
        </div>
        {manual ? (
          <div className="v-aviso-ambar" style={{ marginTop: 6 }}>
            Tienes escrito a mano <b>{fmtMoney(md[campo])}</b> y manda eso. CRM + otros dice {fmtMoney(total ?? 0)}.
            <div className="modal-acciones" style={{ justifyContent: "flex-start", marginTop: 6 }}>
              <Boton variante="primario" onClick={() => acciones.updateMes(mes, { [campo]: null })}>
                Usar CRM + otros
              </Boton>
              {round2(md[campo]) > round2(total ?? 0) && (
                <Boton
                  onClick={() => {
                    const dif = round2(md[campo] - (total ?? 0));
                    acciones.setOtrosMes(mes, round2(calc.otros + dif));
                    acciones.updateMes(mes, { [campo]: null });
                  }}
                >
                  Pasar la diferencia ({fmtMoney(md[campo] - (total ?? 0))}) a otros ingresos
                </Boton>
              )}
            </div>
          </div>
        ) : null}
      </div>
    );
  };
  return (
    <>
      <label className="campo f-ancho">
        <span className="campo-label">Otros ingresos del mes (€)</span>
        <NumInput ancho={160} align="left" value={calc.otros || null} placeholder="0" onSave={(n) => acciones.setOtrosMes(mes, n)} />
        <span className="pista">Presencial y todo lo que no pasa por los cobros del CRM. Se suma a cobrado y a facturación.</span>
      </label>
      {fila("facturacion", "Facturación (vendido este mes)", cm?.facturacion, cm?.nVentas)}
      {fila("cobrado", "Cash collected (cobrado este mes)", cm?.cobrado, cm?.nCobros)}
    </>
  );
}

export default function Cierre({ mes, setMes, F, crmMes, efectivos }) {
  const { gastos, categorias, objetivos, acciones, mesesData, otros } = F;
  const md = mesesData[mes] || {};
  const fm = finMetrics([mes], gastos, efectivos, categorias);
  const nueva = usaReglaNueva(mes);
  return (
    <div>
      <div className="v-periodo">
        <MesNav mes={mes} setMes={setMes} />
      </div>
      <Gastos mes={mes} F={F} />

      <section className="bloque">
        <h3 className="bloque-titulo">Datos del mes</h3>
        <p className="pista v-intro">
          {nueva
            ? "Desde noviembre de 2026 los ingresos salen de los cobros del CRM más «Otros ingresos»."
            : `Antes de ${mesLabel(CORTE_INGRESOS)}: como en la app de finanzas (lo que escribes manda; si está vacío, el CRM).`}
        </p>
        <div className="f-datos">
          {nueva ? (
            <IngresosNuevos mes={mes} md={md} crmMes={crmMes} otros={otros} acciones={acciones} />
          ) : (
            <IngresosAntiguos mes={mes} md={md} cm={crmMes[mes]} acciones={acciones} />
          )}
          <label className="campo f-fila-nueva">
            <span className="campo-label">Seguidores nuevos del mes</span>
            <NumInput integer ancho="100%" align="left" value={md.seguidores_nuevos ?? null} placeholder="5200" onSave={(n) => acciones.updateMes(mes, { seguidores_nuevos: n })} />
          </label>
          <label className="campo">
            <span className="campo-label">Seguidores totales a fin de mes</span>
            <NumInput integer ancho="100%" align="left" value={md.seguidores_totales ?? null} placeholder="40349" onSave={(n) => acciones.updateMes(mes, { seguidores_totales: n })} />
          </label>
        </div>
      </section>

      <section className="bloque">
        <h3 className="bloque-titulo" style={{ textTransform: "none" }}>
          Resultado de {mesLabel(mes)}
        </h3>
        <div className="f-stats">
          <Stat titulo="Facturación" valor={fmtMoney(fm.facturacion)} pista={fm.facturacion === null ? "Sin datos todavía" : null} />
          <Stat titulo="Cash collected" valor={fmtMoney(fm.cobrado)} pista={fm.cobrado === null ? "Sin datos todavía" : null} />
          <Stat titulo="Gastos confirmados" valor={fmtMoney(fm.gastos ?? 0)} pista={`Impuestos: ${fmtMoney(fm.impuestos ?? 0)}`} />
          <Stat titulo="Beneficio real" valor={fmtMoney(fm.benDespues)} pista="Cash collected menos gastos" />
          <Stat titulo={`% antes de impuestos (objetivo ${objetivos.margen}%)`} valor={fmtPct(fm.margenAntes)} color={colorMargen(fm.margenAntes, objetivos)} />
          <Stat titulo="% después de impuestos" valor={fmtPct(fm.margenDespues)} />
        </div>
      </section>
    </div>
  );
}
