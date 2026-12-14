// ─── PESTAÑA FINANZAS ─────────────────────────────
// Lo que antes era la app ftr-finanzas, dentro del CRM. Mismas tablas (proyecto
// de Ventas, mismo login que Ventas); los clientes y cobros salen del CRM.

import { useMemo, useState } from "react";
import { Boton } from "../components/ui.jsx";
import Icono from "../components/Icono.jsx";
import { Conectar } from "../ventas/VentasTab.jsx";
import { DEMO } from "../ventas/db.js";
import { useFinanzas } from "./useFinanzas.js";
import { crmPorMes, shiftMes, mesActual, mesLabel, fmtMoney } from "./logica.js";
import { mesesEfectivos, conflictosIngresos } from "./ingresos.js";
import Cierre from "./Cierre.jsx";
import Resultado from "./Resultado.jsx";
import Cuadro from "./Cuadro.jsx";
import AjustesFinanzas from "./AjustesFinanzas.jsx";

const SUBTABS = [
  ["cierre", "Cierre de mes"],
  ["resultado", "Resultado"],
  ["cuadro", "Cuadro de mandos"],
  ["ajustes", "Ajustes"],
];

async function copiarTexto(lineas, hecho) {
  const txt = lineas.join("\n");
  try {
    await navigator.clipboard.writeText(txt);
    hecho();
  } catch {
    window.prompt("Copia esto:", txt);
  }
}

function Panel({ doc, ventas }) {
  const F = useFinanzas();
  const [sub, setSub] = useState("cierre");
  const [mes, setMes] = useState(shiftMes(mesActual(), -1)); // el mes que toca cerrar
  const [ano, setAno] = useState(new Date().getFullYear());

  const crmMes = useMemo(() => crmPorMes({ clientes: doc.clientes || [], cobros: doc.cobros || [] }), [doc.clientes, doc.cobros]);
  const efectivos = useMemo(() => mesesEfectivos(F.mesesData, crmMes, F.otros), [F.mesesData, crmMes, F.otros]);
  const conflictos = useMemo(() => conflictosIngresos(F.mesesData, crmMes, F.otros), [F.mesesData, crmMes, F.otros]);

  if (F.estado === "cargando")
    return (
      <div className="vacio">
        <Icono nombre="sync" size={28} className="ico-vacio" />
        <p>Cargando finanzas…</p>
      </div>
    );
  if (F.estado === "error")
    return (
      <div className="bloque">
        <h3 className="bloque-titulo">No he podido cargar tus datos de finanzas</h3>
        <p className="pista">{F.error}. No toques nada hasta que vuelva a cargar.</p>
        <Boton onClick={F.recargar}>Reintentar</Boton>
      </div>
    );

  return (
    <div>
      {DEMO && <div className="v-aviso-ambar">Modo demo: datos inventados, no se guarda nada.</div>}
      {F.errorGuardado && <div className="login-error">{F.errorGuardado}</div>}
      {conflictos.length > 0 && sub !== "cierre" && (
        <div className="v-aviso-ambar">
          {conflictos.length === 1 ? "Un mes" : `${conflictos.length} datos`} desde noviembre de 2026 con cifra escrita a mano que no cuadra con
          CRM + otros ingresos:{" "}
          {conflictos.map((c, i) => (
            <span key={c.mes + c.campo}>
              {i > 0 && ", "}
              <button
                className="f-enlace"
                onClick={() => {
                  setMes(c.mes);
                  setSub("cierre");
                }}
              >
                {mesLabel(c.mes)} ({c.campo === "cobrado" ? "cobrado" : "facturación"}: {fmtMoney(c.manual, 0)} vs {fmtMoney(c.calculado, 0)})
              </button>
            </span>
          ))}
          . Mientras tanto manda lo escrito a mano.
        </div>
      )}
      <div className="chips v-subtabs">
        {SUBTABS.map(([id, l]) => (
          <button key={id} className={`chip ${sub === id ? "activo" : ""}`} onClick={() => setSub(id)}>
            {l}
          </button>
        ))}
      </div>
      {sub === "cierre" && <Cierre mes={mes} setMes={setMes} F={F} crmMes={crmMes} efectivos={efectivos} />}
      {sub === "resultado" && <Resultado ano={ano} setAno={setAno} F={F} efectivos={efectivos} />}
      {sub === "cuadro" && (
        <Cuadro
          ano={ano}
          setAno={setAno}
          F={F}
          efectivos={efectivos}
          doc={{ clientes: doc.clientes || [], cobros: doc.cobros || [] }}
          crmMes={crmMes}
          V={ventas.V}
          copiar={copiarTexto}
        />
      )}
      {sub === "ajustes" && <AjustesFinanzas F={F} />}
    </div>
  );
}

// `ventas` = useVentas() de App: comparte la sesión (mismo proyecto de Supabase) y
// sus datos alimentan el cuadro de mandos.
export default function FinanzasTab({ doc, ventas }) {
  if (ventas.estado === "sinSesion") return <Conectar conectar={ventas.conectar} />;
  if (ventas.estado === "cargando")
    return (
      <div className="vacio">
        <Icono nombre="sync" size={28} className="ico-vacio" />
        <p>Cargando…</p>
      </div>
    );
  if (ventas.estado === "error")
    return (
      <div className="bloque">
        <h3 className="bloque-titulo">No se han podido cargar los datos</h3>
        <p className="pista">{ventas.error}</p>
        <Boton onClick={ventas.recargar}>Reintentar</Boton>
      </div>
    );
  return <Panel doc={doc} ventas={ventas} />;
}
