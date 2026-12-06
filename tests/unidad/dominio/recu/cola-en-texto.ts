import {
  esEjemploPendiente,
  esInstruccionPendiente,
  type ColaDeSesion,
} from '../../../../src/dominio/recu/reintentos.ts';

/**
 * La cola como texto, en el orden en que se presenta: el ítem que vuelve lleva ↺ detrás, el ejemplo va entre
 * corchetes y la instrucción entre ángulos.
 */
export const enTexto = (cola: ColaDeSesion): string[] =>
  cola.pendientes.map((pendiente) => {
    if (esEjemploPendiente(pendiente)) {
      return `[${pendiente.ejemplo}]`;
    }
    if (esInstruccionPendiente(pendiente)) {
      return `<${pendiente.instruccion}>`;
    }
    return pendiente.reintento ? `${pendiente.item}↺` : pendiente.item;
  });
