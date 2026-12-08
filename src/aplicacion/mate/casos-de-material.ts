import type { Entorno } from '../comun/estado.ts';
import {
  anadirMaterial,
  listarMaterial,
  pedirMasReservados,
  redactarBorrador,
  type CasosDeMaterial,
} from './material.ts';
import { documentosDeMaterial } from './paginas-a-redactar.ts';
import { crearRevisionDelMaterial, verFuente } from './revision-del-material.ts';

/**
 * Los casos del material del dominio (MATE): añadirlo, redactar el borrador con la IA, revisarlo y ver la
 * fuente de una pieza. Cada llamada crea su propia revisión, con sus huecos de deshacer.
 */
export function crearCasosDeMaterial(entorno: Entorno): CasosDeMaterial {
  const { dependencias } = entorno;
  return {
    anadirMaterial: (peticion) => anadirMaterial(dependencias, peticion),
    listarMaterial: (peticion) => listarMaterial(dependencias.ficheros, peticion),
    documentosDeMaterial: (peticion) => documentosDeMaterial(dependencias, peticion),
    redactarBorrador: (peticion) => redactarBorrador(dependencias, peticion),
    pedirMasReservados: (peticion) => pedirMasReservados(dependencias, peticion),
    verFuente: (peticion) => verFuente(entorno, peticion),
    ...crearRevisionDelMaterial(dependencias),
  };
}
