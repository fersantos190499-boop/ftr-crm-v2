import { useState } from "react";
import { Boton } from "../components/ui.jsx";
import { CATS, CAT_INFO, recontactos, haceDias } from "./logica.js";
import { Contacto, PildoraColor } from "./Tarjetas.jsx";

export default function Recontactar({ V, hoy, acciones, copiar, anadir }) {
  const [cat, setCat] = useState("__todos");
  const [q, setQ] = useState("");
  const todos = recontactos(V, hoy);
  const cuenta = (c) => todos.filter((x) => x.cat === c).length;
  let lista = todos.filter((x) => (cat === "__todos" ? x.cat !== "Descartado" : x.cat === cat));
  if (q) {
    const t = q.toLowerCase();
    lista = lista.filter((x) => `${x.nombre} ${x.contacto || ""} ${x.detalle || ""} ${x.obs || ""}`.toLowerCase().includes(t));
  }

  return (
    <div>
      <p className="pista v-intro">
        Leads a los que volver a escribir, ordenados por prioridad. Si alguien vuelve a agendar, desaparece de aquí solo.
      </p>
      <div className="chips" style={{ marginBottom: 10 }}>
        <button className={`chip ${cat === "__todos" ? "activo" : ""}`} onClick={() => setCat("__todos")}>
          Todos <span className="chip-n">{todos.filter((x) => x.cat !== "Descartado").length}</span>
        </button>
        {CATS.map((c) => (
          <button key={c} className={`chip ${cat === c ? "activo" : ""}`} onClick={() => setCat(c)}>
            <span className="v-punto" style={{ background: CAT_INFO[c].c }} />
            {c} <span className="chip-n">{cuenta(c)}</span>
          </button>
        ))}
      </div>
      {cat !== "__todos" && <p className="pista v-intro">{CAT_INFO[cat].d}</p>}
      <div className="v-filtros">
        <input className="campo-input" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Boton onClick={() => copiar(lista.map((x) => [x.nombre, x.contacto || ""].join("\t")), `${lista.length} contactos copiados`)}>
          Copiar contactos
        </Boton>
        <Boton onClick={anadir}>Añadir</Boton>
      </div>
      <p className="pista v-intro">{lista.length} leads</p>
      <div className="v-lista">
        {lista.slice(0, 400).map((x) => (
          <div className="v-tarjeta" key={x.tipo + x.id}>
            <div className="v-tarjeta-top">
              <div className="v-tarjeta-txt">
                <strong className="v-nombre">{x.nombre}</strong> <Contacto valor={x.contacto} />
                <div className="pista">
                  {[x.canal, x.detalle, haceDias(x.fecha, hoy)].filter(Boolean).join(" · ")}
                </div>
                {x.obs && <div className="pista">{x.obs}</div>}
              </div>
              <div className="v-tarjeta-estado">
                <PildoraColor color={CAT_INFO[x.cat].c}>{x.cat}</PildoraColor>
                <select
                  className="v-mover"
                  value=""
                  aria-label="Mover a otra categoría"
                  onChange={(e) => e.target.value && acciones.moverRecontacto(x, e.target.value)}
                >
                  <option value="">Mover a…</option>
                  {CATS.filter((c) => c !== x.cat).map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
        {!lista.length && <div className="vacio">Nadie en esta categoría</div>}
      </div>
      {lista.length > 400 && <p className="pista">Mostrando 400. Usa el buscador para encontrar el resto.</p>}
    </div>
  );
}
