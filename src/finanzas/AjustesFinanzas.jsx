// Ajustes de Finanzas: categorías de gasto y objetivos (los mismos que en ftr-finanzas).
import { useState } from "react";
import { Boton } from "../components/ui.jsx";
import { esImpuesto } from "./logica.js";
import { NumInput } from "./Piezas.jsx";

const CAMPOS_OBJETIVO = [
  ["margen", "Margen de beneficio mínimo (%)"],
  ["cps", "Coste por seguidor máximo (€)"],
  ["renovacion", "% renovación mínimo"],
  ["indOut", "% inducción outbound mínimo"],
  ["indIn", "% inducción inbound mínimo"],
  ["showUp", "% show up mínimo"],
  ["cierre", "% cierre mínimo"],
  ["irpfPct", "IRPF a apartar (% del beneficio)"],
];

const Frecuencia = ({ value, onChange }) => (
  <select className="campo-input" value={value} onChange={(e) => onChange(e.target.value)}>
    <option value="mensual">Mensual</option>
    <option value="trimestral">Trimestral</option>
    <option value="puntual">Puntual</option>
  </select>
);

export default function AjustesFinanzas({ F }) {
  const { categorias, objetivos, gastos, acciones } = F;
  const [nueva, setNueva] = useState({ nombre: "", frecuencia: "mensual" });
  const [err, setErr] = useState("");
  const setCat = (i, patch) => acciones.saveCategorias(categorias.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const mover = (i, d) => {
    const a = [...categorias];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    acciones.saveCategorias(a);
  };
  const quitar = (i) => {
    const c = categorias[i];
    if (gastos.some((g) => g.categoria === c.nombre)) return window.alert(`«${c.nombre}» tiene gastos guardados. No la borro para no perder histórico.`);
    acciones.saveCategorias(categorias.filter((_, j) => j !== i));
  };
  const anadir = () => {
    const n = nueva.nombre.trim();
    if (!n) return setErr("Escribe un nombre");
    if (categorias.some((c) => c.nombre.toLowerCase() === n.toLowerCase())) return setErr("Ya existe esa categoría");
    acciones.saveCategorias([...categorias, { nombre: n, frecuencia: nueva.frecuencia }]);
    setNueva({ nombre: "", frecuencia: "mensual" });
    setErr("");
  };
  return (
    <div>
      <section className="bloque">
        <h3 className="bloque-titulo">Categorías de gasto</h3>
        <p className="pista v-intro">
          Mensual: te propone el importe del mes anterior. Trimestral: el de hace 3 meses en enero, abril, julio y octubre. Puntual: te propone
          0. Las marcadas como «Impuesto» no se restan en el % antes de impuestos.
        </p>
        {categorias.map((c, i) => (
          <div key={c.nombre} className="f-cat">
            <b>
              {c.nombre} {c.esPublicidad && <span className="pill f-pill-ambar">inversión ads</span>}
            </b>
            <label className="f-check">
              <input type="checkbox" checked={esImpuesto(c)} onChange={(e) => setCat(i, { esImpuesto: e.target.checked })} /> Impuesto
            </label>
            <Frecuencia value={c.frecuencia} onChange={(v) => setCat(i, { frecuencia: v })} />
            <Boton onClick={() => mover(i, -1)}>↑</Boton>
            <Boton onClick={() => mover(i, 1)}>↓</Boton>
            <Boton onClick={() => quitar(i)}>✕</Boton>
          </div>
        ))}
        <div className="f-cat-nueva">
          <input className="campo-input" placeholder="Nueva categoría" value={nueva.nombre} onChange={(e) => (setNueva({ ...nueva, nombre: e.target.value }), setErr(""))} />
          <Frecuencia value={nueva.frecuencia} onChange={(v) => setNueva({ ...nueva, frecuencia: v })} />
          <Boton variante="primario" onClick={anadir}>
            Añadir
          </Boton>
        </div>
        {err && <div className="f-error-txt">{err}</div>}
      </section>
      <section className="bloque">
        <h3 className="bloque-titulo">Objetivos</h3>
        <div className="f-datos">
          {CAMPOS_OBJETIVO.map(([k, t]) => (
            <label key={k} className="campo">
              <span className="campo-label">{t}</span>
              <NumInput ancho="100%" align="left" value={objetivos[k]} onSave={(n) => n !== null && acciones.saveObjetivos({ ...objetivos, [k]: n })} />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
