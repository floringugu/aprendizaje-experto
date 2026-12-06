import {
  esAutoexplicacionPendiente,
  esEjemploPendiente,
  esInstruccionPendiente,
  type ColaDeSesion,
} from '../../../../src/dominio/recu/reintentos.ts';

/**
 * La cola como texto, en el orden en que se presenta: el ítem que vuelve lleva ↺ detrás, el ejemplo va entre
 * corchetes y la instrucción entre ángulos y su autoexplicación entre paréntesis.
 */
export const enTexto = (cola: ColaDeSesion): string[] =>
  cola.pendientes.map((pendiente) => {
    if (esEjemploPendiente(pendiente)) {
      return `[${pendiente.ejemplo}]`;
    }
    if (esInstruccionPendiente(pendiente)) {
      return `<${pendiente.instruccion}>`;
    }
    if (esAutoexplicacionPendiente(pendiente)) {
      return `(${pendiente.autoexplicacion})`;
    }
    return pendiente.reintento ? `${pendiente.item}↺` : pendiente.item;
  });
