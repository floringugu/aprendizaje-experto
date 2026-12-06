import type { Entorno } from '../comun/estado.ts';
import { consultarHorizontes, elegirHorizonte } from '../plan/planificador.ts';
import { estudiarEjemplo } from './ejemplos.ts';
import { iniciarSesion } from './practica.ts';
import { consultarRepasos } from '../plan/repasos.ts';
import { declararConfianza, presentarItem, responderItem } from './respuestas.ts';
import { consultarSesion, terminarSesion } from './sesion-en-curso.ts';
import type { CasosDeSesiones } from '../comun/sesiones.ts';

/**
 * Los casos de las sesiones de práctica: iniciarlas, presentar y responder los ítems, la sesión en curso
 * con los ítems que vuelven (RECU), los ejemplos resueltos (AYUD), los repasos y los horizontes (PLAN).
 */
export function crearCasosDeSesiones(entorno: Entorno): CasosDeSesiones {
  return {
    iniciarSesion: (peticion) => iniciarSesion(entorno, peticion),
    presentarItem: (peticion) => presentarItem(entorno, peticion),
    estudiarEjemplo: (peticion) => estudiarEjemplo(entorno, peticion),
    consultarSesion: (peticion) => consultarSesion(entorno, peticion),
    terminarSesion: (peticion) => terminarSesion(entorno, peticion),
    responderItem: (peticion) => responderItem(entorno, peticion),
    declararConfianza: (peticion) => declararConfianza(entorno, peticion),
    consultarRepasos: (peticion) => consultarRepasos(entorno, peticion),
    consultarHorizontes: (peticion) => consultarHorizontes(entorno, peticion),
    elegirHorizonte: (peticion) => elegirHorizonte(entorno, peticion),
  };
}
