import { ICONO_DE_RESPALDO } from '../../dominio/mate/nombre-e-icono.ts';
import { nombreDeRespaldo } from '../../dominio/pant/nombre-de-respaldo.ts';
import type { ObjetivoContenido } from '../comun/contenido.ts';
import type { Dependencias } from '../comun/dependencias.ts';
import { leerMesa } from './mesa-guardada.ts';
import { reglasDeNombre } from './nombres-de-objetivos.ts';
import { nombresDeLosObjetivos, type NombreEIcono } from './propuestas-de-nombre.ts';

// «Con qué nombre y con qué icono se enseña este objetivo» para una pantalla que ya tiene el contenido del dominio y no
// quiere repetir la regla (PANT-14.1): la respuesta de `nombresDeLosObjetivos` sobre la mesa, con el respaldo de la
// instrucción (PANT-14.3) donde no llega.

/**
 * Pide una sola vez la respuesta de `nombresDeLosObjetivos` para `dominio` y da una función que contesta por id de
 * objetivo. Si la mesa no se puede leer (un borrador roto, por ejemplo) o no trae un objetivo de `objetivos`, ese se
 * nombra por el respaldo de su instrucción con `ICONO_DE_RESPALDO`: una pantalla no se cae por un fichero de la revisión
 * de MATE. Un id que no está en `objetivos` se nombra con el respaldo de sí mismo. No escribe nada.
 */
export function nombreEIconoDeCadaObjetivo(
  dependencias: Pick<Dependencias, 'ficheros' | 'leerParametros'>,
  dominio: string,
  objetivos: readonly ObjetivoContenido[],
): (objetivo: string) => NombreEIcono {
  const maximo = reglasDeNombre(dependencias.leerParametros()).maximo;
  const respaldo = (instruccion: string): NombreEIcono => ({
    nombre: nombreDeRespaldo(instruccion, maximo),
    icono: ICONO_DE_RESPALDO,
  });
  const mesa = leerMesa(dependencias.ficheros, dominio);
  const deLaMesa = mesa.ok
    ? new Map(nombresDeLosObjetivos(mesa.valor.mesa, maximo).map(({ objetivo, ...nombre }) => [objetivo, nombre]))
    : new Map<string, NombreEIcono>();
  const instrucciones = new Map(objetivos.map(({ id, instruccion }) => [id, instruccion]));
  return (objetivo) => deLaMesa.get(objetivo) ?? respaldo(instrucciones.get(objetivo) ?? objetivo);
}

/** Un objetivo del contenido con el nombre y el icono con que se enseña, que sustituyen a los del contenido (PANT-14.1). */
export type ObjetivoConNombre = ObjetivoContenido & NombreEIcono;

/**
 * Los `objetivos` con `nombreEIconoDeCadaObjetivo`: cada uno lleva el `nombre` y el `icono` con que se enseña, no los que
 * tenga en el contenido. Lo que hace `modeloDeProgreso` con cada fila, para quien trabaja con el objetivo entero.
 */
export function objetivosConNombre(
  dependencias: Pick<Dependencias, 'ficheros' | 'leerParametros'>,
  dominio: string,
  objetivos: readonly ObjetivoContenido[],
): readonly ObjetivoConNombre[] {
  const nombreDe = nombreEIconoDeCadaObjetivo(dependencias, dominio, objetivos);
  return objetivos.map((objetivo) => ({ ...objetivo, ...nombreDe(objetivo.id) }));
}
