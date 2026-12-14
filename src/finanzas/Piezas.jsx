// Piezas de pantalla de Finanzas (mismo comportamiento que en ftr-finanzas).
import { useEffect, useState } from "react";
import { Boton } from "../components/ui.jsx";
import { fmtInput, parseNum, round2, shiftMes, mesLabel } from "./logica.js";

// Número que se guarda al salir del campo o con Enter. Vacío = null.
export function NumInput({ value, placeholder, onSave, integer, ancho, align = "right" }) {
  const [v, setV] = useState(fmtInput(value));
  const [err, setErr] = useState(false);
  useEffect(() => setV(fmtInput(value)), [value]);
  const commit = () => {
    const n = parseNum(v);
    if (Number.isNaN(n)) return setErr(true);
    setErr(false);
    const out = n === null ? null : integer ? Math.round(n) : round2(n);
    if (out !== (value === undefined ? null : value)) onSave(out);
  };
  return (
    <input
      className={`campo-input f-num ${err ? "f-error" : ""}`}
      style={{ width: ancho || 110, textAlign: align }}
      inputMode="decimal"
      value={v}
      placeholder={placeholder}
      onChange={(e) => {
        setV(e.target.value);
        setErr(false);
      }}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
    />
  );
}

// Gasto sin confirmar: propone el importe en gris; vacío + Confirmar = el propuesto.
export function FilaPendiente({ sug, onConfirm }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState(false);
  const ir = () => {
    const n = parseNum(v);
    if (Number.isNaN(n)) return setErr(true);
    onConfirm(n === null ? null : round2(n));
  };
  return (
    <>
      <input
        className={`campo-input f-num f-pendiente ${err ? "f-error" : ""}`}
        style={{ width: 110 }}
        inputMode="decimal"
        value={v}
        placeholder={fmtInput(sug)}
        onChange={(e) => {
          setV(e.target.value);
          setErr(false);
        }}
        onKeyDown={(e) => e.key === "Enter" && ir()}
      />
      <Boton onClick={ir}>Confirmar</Boton>
    </>
  );
}

export function Stat({ titulo, valor, color, pista }) {
  return (
    <div className="f-stat">
      <div className="campo-label">{titulo}</div>
      <div className="f-stat-valor" style={color ? { color } : undefined}>
        {valor}
      </div>
      {pista && <div className="pista">{pista}</div>}
    </div>
  );
}

export function MesNav({ mes, setMes }) {
  return (
    <div className="f-nav">
      <Boton onClick={() => setMes(shiftMes(mes, -1))}>‹</Boton>
      <strong className="f-nav-txt" style={{ textTransform: "capitalize" }}>
        {mesLabel(mes)}
      </strong>
      <Boton onClick={() => setMes(shiftMes(mes, 1))}>›</Boton>
    </div>
  );
}

export function AnoNav({ ano, setAno }) {
  return (
    <div className="f-nav">
      <Boton onClick={() => setAno(ano - 1)}>‹</Boton>
      <strong className="f-nav-txt">{ano}</strong>
      <Boton onClick={() => setAno(ano + 1)}>›</Boton>
    </div>
  );
}

export const VERDE = "#4a9d6f";
export const ROJO = "#c0392b";
export const colorMargen = (m, objetivos) => (m === null || m === undefined ? null : m * 100 >= objetivos.margen ? VERDE : ROJO);
