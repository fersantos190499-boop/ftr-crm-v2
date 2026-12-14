// Lo que Ventas necesita saber del CRM (clientes y cómo abrir/crear fichas),
// sin tener que pasarlo pantalla por pantalla.
import { createContext, useContext } from "react";

export const CrmContexto = createContext({ clientes: [], porVenta: new Map(), abrirFicha: null });
export const useCrm = () => useContext(CrmContexto);
