// ─── PESTAÑA VENTAS ───────────────────────────────
// Lo que antes era la app ftr-llamadas, dentro del CRM. Usa las mismas tablas
// de Supabase (ver ventas/db.js), así que las dos apps funcionan a la vez.

import { useMemo, useState } from "react";
import { Boton } from "../components/ui.jsx";
import Icono from "../components/Icono.jsx";
import Hoy from "./Hoy.jsx";
import Llamadas from "./Llamadas.jsx";
import Recontactar from "./Recontactar.jsx";
import Resumen from "./Resumen.jsx";
import Evolucion from "./Evolucion.jsx";
import Ajustes from "./Ajustes.jsx";
import { LlamadaForm, CerrarForm, NoCerrarForm, LeadWAForm, RecontactoForm } from "./Formularios.jsx";
import { DEMO } from "./db.js";
import { CrmContexto } from "./contexto.js";
import { mapaVentas } from "./enlace.js";
import NuevoClienteForm from "../forms/NuevoClienteForm.jsx";
import VincularVentaForm from "../forms/VincularVentaForm.jsx";

const SUBTABS = [
  ["hoy", "Hoy"],
  ["llamadas", "Llamadas"],
  ["resumen", "Resumen"],
  ["evolucion", "Evolución"],
  ["recontactar", "Recontactar"],
  ["ajustes", "Ajustes"],
];

async function copiarTexto(lineas, msg, avisar) {
  const txt = lineas.join("\n");
  try {
    await navigator.clipboard.writeText(txt);
    avisar(msg);
  } catch {
    window.prompt("Copia esto:", txt);
  }
}

export function Conectar({ conectar }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const enviar = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setCargando(true);
    setError("");
    try {
      await conectar(email.trim(), password);
    } catch (err) {
      setError(err.message || "No se ha podido conectar.");
    } finally {
      setCargando(false);
    }
  };
  return (
    <form className="bloque v-conectar" onSubmit={enviar}>
      <h3 className="bloque-titulo">
        <Icono nombre="candado" size={16} /> Conectar con Ventas
      </h3>
      <p className="pista v-intro">
        Ventas usa los mismos datos que la app de llamadas. Entra con el usuario que usas allí (el mismo que en la app de finanzas).
        Solo hace falta una vez en cada dispositivo.
      </p>
      <label className="campo">
        <span className="campo-label">Email</span>
        <input className="campo-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="campo" style={{ marginTop: 10 }}>
        <span className="campo-label">Contraseña</span>
        <input className="campo-input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && (
        <div className="login-error">
          <Icono nombre="aviso" size={15} /> {error}
        </div>
      )}
      <div className="modal-acciones">
        <button type="submit" className="btn primario" disabled={cargando}>
          {cargando ? "Conectando…" : "Conectar"}
        </button>
      </div>
    </form>
  );
}

// `ventas` = useVentas() (vive en App para que Semana también lo use).
export default function VentasTab({ ventas, doc, actualizar, abrirFicha }) {
  const { V, estado, error, aviso, cerrarAviso, acciones, recargar, conectar, desconectar, hoy } = ventas;
  const clientes = doc?.clientes;
  const crm = useMemo(() => ({ clientes: clientes || [], porVenta: mapaVentas(clientes), abrirFicha }), [clientes, abrirFicha]);
  const [sub, setSub] = useState("hoy");
  const [modal, setModal] = useState(null); // { tipo, dato, pref }
  const [filtro, setFiltro] = useState({ q: "", estado: "", mes: "" });
  const [periodo, setPeriodo] = useState({ tipo: "mes", valor: null });
  const [copiado, setCopiado] = useState(null);
  const copiar = (lineas, msg) =>
    copiarTexto(lineas, msg, (m) => {
      setCopiado(m);
      setTimeout(() => setCopiado(null), 2000);
    });

  if (estado === "sinSesion") return <Conectar conectar={conectar} />;
  if (estado === "cargando")
    return (
      <div className="vacio">
        <Icono nombre="sync" size={28} className="ico-vacio" />
        <p>Cargando ventas…</p>
      </div>
    );
  if (estado === "error")
    return (
      <div className="bloque">
        <h3 className="bloque-titulo">No se han podido cargar las ventas</h3>
        <p className="pista">{error}</p>
        <Boton onClick={recargar}>Reintentar</Boton>
      </div>
    );

  const cerrarModal = () => setModal(null);
  const tras = (p) => p.then((ok) => ok && cerrarModal());

  // Acciones de las tarjetas
  const onAccion = (a, x) => {
    if (a === "cerrar") setModal({ tipo: "cerrar", dato: x });
    else if (a === "nocerrar") setModal({ tipo: "nocerrar", dato: x });
    else if (a === "noshow") acciones.estadoRapido(x, "No show");
    else if (a === "realizada") acciones.estadoRapido(x, "Realizada");
    else if (a === "editar") setModal({ tipo: "llamada", dato: x });
    else if (a === "prop") acciones.avanzarWA(x, { fecha_propuesta: hoy }, "llamada propuesta");
    else if (a === "enl") acciones.avanzarWA(x, { fecha_enlace: hoy, fecha_propuesta: x.fecha_propuesta || hoy }, "enlace enviado");
    else if (a === "editarWA") setModal({ tipo: "lead", dato: x });
    else if (a === "alta") setModal({ tipo: "alta", dato: x });
    else if (a === "vincular") setModal({ tipo: "vincular", dato: x });
    else if (a === "ficha") abrirFicha?.(x.id);
    else if (a === "agenda")
      setModal({
        tipo: "llamada",
        dato: null,
        pref: {
          nombre: x.nombre,
          contacto: x.telefono,
          canal: "WhatsApp",
          origen: "Inbound",
          fuente: x.fuente && x.fuente !== "Sin dato" ? x.fuente : null,
          lead_magnet: x.lead_magnet || null,
          _waId: x.id,
        },
      });
  };

  return (
    <CrmContexto.Provider value={crm}>
    <div>
      {DEMO && <div className="v-aviso-ambar">Modo demo: datos inventados, no se guarda nada.</div>}
      <div className="chips v-subtabs">
        {SUBTABS.map(([id, l]) => (
          <button key={id} className={`chip ${sub === id ? "activo" : ""}`} onClick={() => setSub(id)}>
            {l}
          </button>
        ))}
      </div>

      {sub === "hoy" && (
        <Hoy
          V={V}
          hoy={hoy}
          onAccion={onAccion}
          nuevoLead={() => setModal({ tipo: "lead", dato: null })}
          nuevaLlamada={() => setModal({ tipo: "llamada", dato: null })}
          verARevisar={() => {
            setFiltro({ q: "", estado: "__rev", mes: "" });
            setSub("llamadas");
          }}
        />
      )}
      {sub === "llamadas" && <Llamadas V={V} hoy={hoy} filtro={filtro} setFiltro={setFiltro} onAccion={onAccion} />}
      {sub === "resumen" && <Resumen V={V} hoy={hoy} periodo={periodo} setPeriodo={setPeriodo} acciones={acciones} copiar={copiar} />}
      {sub === "evolucion" && <Evolucion V={V} hoy={hoy} />}
      {sub === "recontactar" && (
        <Recontactar V={V} hoy={hoy} acciones={acciones} copiar={copiar} anadir={() => setModal({ tipo: "recontacto" })} />
      )}
      {sub === "ajustes" && <Ajustes V={V} acciones={acciones} desconectar={desconectar} />}

      {modal?.tipo === "llamada" && (
        <LlamadaForm
          V={V}
          llamada={modal.dato}
          pref={modal.pref}
          hoy={hoy}
          onCerrar={cerrarModal}
          onGuardar={(f) => tras(acciones.guardarLlamada(f, modal.dato, modal.pref))}
          onBorrar={() => tras(acciones.borrarLlamada(modal.dato))}
        />
      )}
      {modal?.tipo === "cerrar" && (
        <CerrarForm
          llamada={modal.dato}
          hoy={hoy}
          onCerrar={cerrarModal}
          onGuardar={(f) =>
            acciones.cerrar(modal.dato, f).then((ok) => {
              // Venta guardada → directamente al alta del cliente con los datos de la venta
              if (ok) setModal({ tipo: "alta", dato: { ...modal.dato, estado: "Cerrada", ...f, fecha_cierre: f.fecha_cierre || hoy } });
            })
          }
        />
      )}
      {modal?.tipo === "nocerrar" && (
        <NoCerrarForm llamada={modal.dato} onCerrar={cerrarModal} onGuardar={(m, d) => tras(acciones.noCerrar(modal.dato, m, d))} />
      )}
      {modal?.tipo === "lead" && (
        <LeadWAForm
          V={V}
          lead={modal.dato}
          hoy={hoy}
          onCerrar={cerrarModal}
          onGuardar={(fila) => tras(acciones.guardarLeadWA(fila, modal.dato))}
          onBorrar={() => tras(acciones.borrarLeadWA(modal.dato))}
        />
      )}
      {modal?.tipo === "alta" && (
        <NuevoClienteForm
          doc={doc}
          actualizar={actualizar}
          llamada={modal.dato}
          onCerrar={cerrarModal}
          onYaEsCliente={() => setModal({ tipo: "vincular", dato: modal.dato })}
          onCreado={(c, como) => {
            setCopiado(como === "vinculado" ? `Venta vinculada a ${c.nombre}` : `Cliente creado: ${c.nombre}`);
            setTimeout(() => setCopiado(null), 2500);
          }}
        />
      )}
      {modal?.tipo === "vincular" && (
        <VincularVentaForm
          doc={doc}
          actualizar={actualizar}
          llamada={modal.dato}
          onCerrar={cerrarModal}
          onCrearNuevo={() => setModal({ tipo: "alta", dato: modal.dato })}
          onHecho={(c) => {
            setCopiado(`Venta vinculada a ${c.nombre}`);
            setTimeout(() => setCopiado(null), 2500);
          }}
        />
      )}
      {modal?.tipo === "recontacto" && <RecontactoForm onCerrar={cerrarModal} onGuardar={(fila) => tras(acciones.anadirRecontacto(fila))} />}

      {(aviso || copiado) && (
        <div className="v-toast" role="status">
          <span>{copiado || aviso.msg}</span>
          {!copiado && aviso.deshacer && (
            <button
              onClick={() => {
                const d = aviso.deshacer;
                cerrarAviso();
                d();
              }}
            >
              Deshacer
            </button>
          )}
        </div>
      )}
    </div>
    </CrmContexto.Provider>
  );
}
