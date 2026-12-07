import type { CasosDeAutoexplicaciones } from '../ayud/autoexplicaciones.ts';
import type { CasosDeBucle } from '../bucl/bucle.ts';
import { crearCasosDeAutoexplicaciones } from '../ayud/casos-de-autoexplicaciones.ts';
import { crearCasosDeBucle } from '../bucl/casos-de-bucle.ts';
import { crearCasosDeDescarga } from '../mate/casos-de-descarga.ts';
import { crearCasosDeDominio } from '../mast/casos-de-dominio.ts';
import { crearCasosDeEmparejamiento } from '../pant/casos-de-emparejamiento.ts';
import { crearCasosDeExperimento } from '../cali/casos-de-experimento.ts';
import { crearCasosDeExportacion } from '../inst/casos-de-exportacion.ts';
import { crearCasosDeMaterial } from '../mate/casos-de-material.ts';
import { crearCasosDePantallas } from '../pant/casos-de-pantallas.ts';
import { crearCasosDePreferencias } from '../pant/casos-de-preferencias.ts';
import { crearCasosDeSesiones } from '../recu/casos-de-sesiones.ts';
import { crearCasosDeTareas } from '../tare/casos-de-tareas.ts';
import { crearCasosDeTemas } from '../pant/casos-de-temas.ts';
import type { CasosDeClaudeCode } from '../mate/claude-code.ts';
import type { Dependencias } from './dependencias.ts';
import type { CasosDeDescarga } from '../mate/descarga.ts';
import type { CasosDeDominio } from '../mast/dominio.ts';
import type { CasosDeEmparejamiento } from '../pant/emparejamiento.ts';
import type { Entorno } from './estado.ts';
import { EstadoPersona } from './estado.ts';
import type { CasosDeExperimento } from '../cali/experimento.ts';
import type { CasosDeExportacion } from '../inst/exportacion.ts';
import { crearInicioSesion } from '../mate/inicio-sesion.ts';
import type { CasosDeMaterial } from '../mate/material.ts';
import type { CasosDePantallas } from '../pant/pantallas.ts';
import type { CasosDePreferencias } from '../pant/preferencias.ts';
import type { CasosDePreguntasAbiertas } from '../recu/preguntas-abiertas.ts';
import { cargarProgreso, guardandoProgreso } from './persistencia.ts';
import { aceptar } from './resultado.ts';
import type { Resultado } from './resultado.ts';
import type { CasosDeSesiones } from './sesiones.ts';
import { sinImplementar } from './sin-implementar.ts';
import type { CasosDeTareas } from '../tare/tareas.ts';
import type { CasosDeTemas } from '../pant/temas.ts';

/**
 * Todos los casos de uso de una persona, que reúnen `crearAplicacion` y `abrirAplicacion`. Cada llamada es
 * una persona distinta, con su propio progreso (los escenarios de calibración comparan a dos personas).
 */
export type Aplicacion = Interseccion<GruposDeCasos>;

/**
 * Los grupos de casos de uso, uno por línea y en orden alfabético. Una tupla y no `CasosDeBucle & …`: con
 * `&`, un grupo nuevo al principio o al final cambia también la línea del `=` o la del `;`.
 */
type GruposDeCasos = [
  CasosDeAutoexplicaciones,
  CasosDeBucle,
  CasosDeClaudeCode,
  CasosDeDescarga,
  CasosDeDominio,
  CasosDeEmparejamiento,
  CasosDeExperimento,
  CasosDeExportacion,
  CasosDeMaterial,
  CasosDeNombresEIconos,
  CasosDePantallas,
  CasosDePreferencias,
  CasosDePreguntasAbiertas,
  CasosDeSesiones,
  CasosDeTareas,
  CasosDeTemas,
];

/** Un objetivo y lo que dice la revisión «Nombres e iconos» de él (MATE-10.11). */
interface PropuestaDeNombre {
  /** El id: viaja para las acciones (`corregirNombreEIcono`), pero la pantalla no lo enseña (MATE-10.11). */
  readonly objetivo: string;
  /** La instrucción del objetivo, con la que la persona lo reconoce mientras no tiene nombre (MATE-10.14). */
  readonly instruccion: string;
  /** «Propuesto por la IA» si la propuesta es de la IA y la persona no la ha cambiado (MATE-10.11). */
  readonly marca: string;
  readonly nombre: string;
  readonly icono: string;
  /** La rejilla de 12 iconos: el elegido y después los 11 sugeridos (MATE-10.17). */
  readonly rejilla: readonly string[];
}

/** El catálogo entero, por ámbitos y en su orden, con el elegido marcado (MATE-10.18). */
interface CatalogoParaElegir {
  readonly elegido: string;
  readonly ambitos: readonly { readonly ambito: string; readonly iconos: readonly string[] }[];
}

/**
 * El nombre y el icono de los objetivos (MATE-10). Las firmas las escribió `mate-pasos-iconos` para los pasos de
 * aceptación; `mate-iconos-datos` y `mate-iconos-revision` las implementan y pueden cambiarlas.
 */
export interface CasosDeNombresEIconos {
  /**
   * Lo que hace la aplicación al abrir una pantalla del dominio: pide a la IA configurada, sin ningún documento, el
   * nombre, el icono y los sugeridos de los objetivos aprobados que no los tienen y no tienen propuesta ni petición en
   * curso (O3, MATE-10.7 y 10.8). Las propuestas válidas van a `contenido/borradores/<dominio>.json`; la que no vale se
   * aparta y se devuelve en `apartadas` con su `motivo` (MATE-10.9, 10.10 y 10.20). Sin IA configurada no pide nada
   * (MATE-10.14).
   */
  pedirNombresEIconos(peticion: {
    readonly dominio: string;
  }): Promise<Resultado<{ readonly apartadas: readonly { readonly objetivo: string; readonly motivo: string }[] }>>;
  /** La revisión «Nombres e iconos»: una propuesta por objetivo, sin su id a la vista (MATE-10.11, 10.14, 10.17). */
  abrirRevisionDeNombres(peticion: { readonly dominio: string }): Resultado<{
    readonly propuestas: readonly PropuestaDeNombre[];
    /** Sin propuesta de la IA no hay sugeridos y se enseña el catálogo entero (MATE-10.14). */
    readonly catalogoEntero: boolean;
  }>;
  /** Cambia el nombre o el icono de una propuesta, o los escribe la persona si no hay IA (MATE-10.12, 10.14). */
  corregirNombreEIcono(peticion: {
    readonly dominio: string;
    readonly objetivo: string;
    readonly nombre?: string;
    readonly icono?: string;
  }): Resultado<null>;
  /** «Aprobar los nombres y los iconos»: los pasa al contenido aprobado, todos a la vez (MATE-10.13). */
  aprobarNombresEIconos(peticion: { readonly dominio: string }): Resultado<null>;
  /** La rejilla de un objetivo del borrador o de una propuesta, y el botón «Ver todos» (MATE-10.17). */
  verRejillaDeIconos(peticion: {
    readonly dominio: string;
    readonly objetivo: string;
  }): Resultado<{ readonly iconos: readonly string[]; readonly elegido: string; readonly verTodos: boolean }>;
  /** «Ver todos»: el catálogo entero con el elegido marcado (MATE-10.18). */
  verTodosLosIconos(peticion: { readonly dominio: string; readonly objetivo: string }): Resultado<CatalogoParaElegir>;
  /** Los apartados con aviso de la pantalla «Material»: título y marca (MATE-10.9 y 10.13). */
  apartadosDeMaterial(peticion: {
    readonly dominio: string;
  }): Resultado<readonly { readonly titulo: string; readonly marca: string }[]>;
}

/** Aún sin implementar: lanza «Sin implementar» hasta `mate-iconos-datos` y `mate-iconos-revision`. */
const casosDeNombresEIconos: CasosDeNombresEIconos = {
  pedirNombresEIconos: sinImplementar,
  abrirRevisionDeNombres: sinImplementar,
  corregirNombreEIcono: sinImplementar,
  aprobarNombresEIconos: sinImplementar,
  verRejillaDeIconos: sinImplementar,
  verTodosLosIconos: sinImplementar,
  apartadosDeMaterial: sinImplementar,
};

/** `[A, B, C]` da `A & B & C`. */
type Interseccion<Tipos extends unknown[]> = Tipos extends [infer Primero, ...infer Resto]
  ? Primero & Interseccion<Resto>
  : unknown;

/**
 * Una persona nueva, con su propio progreso, en memoria: no lee ni escribe `progreso.json`. La usan los
 * escenarios para las personas que no son la 0, que comparten los ficheros de prueba y no deben pisarse.
 */
export function crearAplicacion(dependencias: Dependencias): Aplicacion {
  return reunirCasos({ dependencias, persona: new EstadoPersona() });
}

/**
 * La misma aplicación, pero con el progreso de la carpeta de datos: lo carga de `progreso.json` al abrir
 * (`cargarProgreso`) y lo guarda tras cada caso de uso que lo cambia (`guardandoProgreso`). Las preferencias y
 * los dispositivos están en sus propios ficheros (`preferencias.json` y `dispositivos.json`). La usan el
 * servidor y, en los escenarios, la persona 0; un reinicio del servidor es otra llamada sobre los mismos
 * ficheros. Rechaza, sin pisar nada, si `progreso.json` existe y no cumple el formato (PANT-2).
 */
export function abrirAplicacion(dependencias: Dependencias): Resultado<Aplicacion> {
  const persona = cargarProgreso(dependencias.ficheros);
  if (!persona.ok) {
    return persona;
  }
  const casos = reunirCasos({ dependencias, persona: persona.valor });
  return aceptar(guardandoProgreso(casos, persona.valor, dependencias.ficheros));
}

/**
 * Reúne los grupos de casos de uso, en el orden de `GruposDeCasos`. Cada grupo sale de `crearCasosDe<Grupo>`,
 * en `casos-de-<grupo>.ts`, que solo importa este fichero: implementar un caso cambia su línea allí, y un
 * grupo nuevo es aquí una línea y su `import`. Los casos que aún faltan lanzan «Sin implementar» desde su
 * grupo, para que sus escenarios de aceptación fallen de verdad. `CasosDeClaudeCode` sale de
 * `crearInicioSesion`, que solo necesita Claude Code y el temporizador.
 */
function reunirCasos(entorno: Entorno): Aplicacion {
  const { dependencias } = entorno;
  return {
    ...crearCasosDeAutoexplicaciones(entorno),
    ...crearCasosDeBucle(entorno),
    ...crearInicioSesion(dependencias.claudeCode, dependencias.temporizador),
    ...crearCasosDeDescarga(entorno),
    ...crearCasosDeDominio(entorno),
    ...crearCasosDeEmparejamiento(entorno),
    ...crearCasosDeExperimento(entorno),
    ...crearCasosDeExportacion(entorno),
    ...crearCasosDeMaterial(entorno),
    ...casosDeNombresEIconos,
    ...crearCasosDePantallas(entorno),
    ...crearCasosDePreferencias(entorno),
    ...crearCasosDeSesiones(entorno),
    ...crearCasosDeTareas(entorno),
    ...crearCasosDeTemas(entorno),
  };
}
