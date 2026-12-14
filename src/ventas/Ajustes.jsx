import { useState } from "react";
import { Boton } from "../components/ui.jsx";
import { DEMO, authVentas } from "./db.js";

export default function Ajustes({ V, acciones, desconectar }) {
  const [nuevo, setNuevo] = useState("");
  const anadir = () => {
    const n = nuevo.trim();
    if (!n || V.lms.some((x) => x.nombre === n)) return;
    acciones.anadirLeadMagnet(n);
    setNuevo("");
  };
  return (
    <div>
      <section className="bloque">
        <h3 className="bloque-titulo">Lead magnets</h3>
        {V.lms.map((l) => (
          <div className="v-fila-lm" key={l.nombre}>
            <span style={l.activo ? undefined : { opacity: 0.45, textDecoration: "line-through" }}>{l.nombre}</span>
            <Boton onClick={() => acciones.alternarLeadMagnet(l)}>{l.activo ? "Ocultar" : "Activar"}</Boton>
          </div>
        ))}
        <div className="v-filtros" style={{ marginTop: 10 }}>
          <input className="campo-input" placeholder="Nuevo lead magnet" value={nuevo} onChange={(e) => setNuevo(e.target.value)} />
          <Boton variante="primario" onClick={anadir}>
            Añadir
          </Boton>
        </div>
      </section>
      <section className="bloque">
        <h3 className="bloque-titulo">Conexión con Ventas</h3>
        <p className="pista v-intro">
          {DEMO
            ? "Modo demo: los datos son inventados y no se guardan."
            : `Conectado como ${authVentas.emailSesion() || "—"}. Son las mismas tablas que usa la app ftr-llamadas.`}
        </p>
        {!DEMO && <Boton onClick={desconectar}>Desconectar Ventas en este dispositivo</Boton>}
      </section>
    </div>
  );
}
