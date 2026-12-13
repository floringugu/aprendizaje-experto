import type { CasosDeAutoexplicaciones } from '../ayud/autoexplicaciones.ts';
import type { CasosDeBucle } from '../bucl/bucle.ts';
import { crearCasosDeAutoexplicaciones } from '../ayud/casos-de-autoexplicaciones.ts';
import { crearCasosDeBucle } from '../bucl/casos-de-bucle.ts';
import { crearCasosDeDescarga } from '../mate/casos-de-descarga.ts';
import { crearCasosDeDominio } from '../mast/casos-de-dominio.ts';
import { crearCasosDeEmparejamiento } from '../pant/casos-de-emparejamiento.ts';
import { crearCasosDeExperimento } from '../cali/casos-de-experimento.ts';
import { crearCasosDeExportacion } from '../inst/casos-de-exportacion.ts';
import { crearCasosDeLaWeb } from '../pant/casos-de-la-web.ts';
import { crearCasosDelMovil } from '../movil/casos-del-movil.ts';
import { crearCasosDeMaterial } from '../mate/casos-de-material.ts';
import { crearCasosDePantallas } from '../pant/casos-de-pantallas.ts';
import { crearCasosDeParametros } from '../plan/casos-de-parametros.ts';
import { crearCasosDePreferencias } from '../pant/casos-de-preferencias.ts';
import { crearCasosDeRedactarEnElMovil } from '../movil/casos-de-redactar-en-el-movil.ts';
import { crearCasosDeRevisarEnElMovil } from '../movil/casos-de-revisar-en-el-movil.ts';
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
import type { CasosDeLaWeb } from '../pant/la-web.ts';
import type { CasosDelMovil, DependenciasDelMovil } from '../movil/movil.ts';
import { crearInicioSesion } from '../mate/inicio-sesion.ts';
import type { CasosDeMaterial } from '../mate/material.ts';
import { crearCasosDeNombresEIconos } from '../mate/nombres-e-iconos.ts';
import type { CasosDeNombresEIconos } from '../mate/nombres-e-iconos-tipos.ts';
import type { CasosDePantallas } from '../pant/pantallas.ts';
import type { CasosDeParametros } from '../plan/parametros-adaptativos.ts';
import type { CasosDePreferencias } from '../pant/preferencias.ts';
import type { CasosDePreguntasAbiertas } from '../recu/preguntas-abiertas.ts';
import type { CasosDeRedactarEnElMovil } from '../movil/redactar.ts';
import type { CasosDeRevisarEnElMovil } from '../movil/revisar.ts';
import { cargarProgreso, guardandoProgreso } from './persistencia.ts';
import { aceptar } from './resultado.ts';
import { sinImplementar } from './sin-implementar.ts';
import type { Resultado } from './resultado.ts';
import type { CasosDeSesiones } from './sesiones.ts';
import type { CasosDeTareas } from '../tare/tareas.ts';
import type { CasosDeTemas } from '../pant/temas.ts';

export type { CasosDeNombresEIconos };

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
  CasosDeLaWeb,
  CasosDelMovil,
  CasosDeMaterial,
  CasosDeNombresEIconos,
  CasosDePantallas,
  CasosDeParametros,
  CasosDePreferencias,
  CasosDePreguntasAbiertas,
  CasosDeRedactarEnElMovil,
  CasosDeRevisarEnElMovil,
  CasosDeSesiones,
  CasosDeTareas,
  CasosDeTemas,
];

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
 * La aplicación del móvil: el mismo núcleo que el servidor del PC, con el progreso en el almacenamiento del móvil. Ahí sí se
 * responde, y la persona practica sin conexión (PANT-1, MOVI-4); en el servidor del PC no (PANT-1.5). Lo que se practica en la
 * app se guarda con las reglas de siempre: al declarar la confianza, antes del feedback, y un reintento al responderlo (PANT-2.2,
 * PANT-2.3). Abrirla otra vez, tras cerrarla, es otra llamada sobre los mismos ficheros. Rechaza, sin pisar nada, si
 * `progreso.json` existe y no cumple el formato.
 */
export function abrirAplicacionDelMovil(dependencias: DependenciasDelMovil): Resultado<Aplicacion> {
  return sinImplementar(dependencias);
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
    ...crearCasosDeLaWeb(entorno),
    ...crearCasosDelMovil(entorno),
    ...crearCasosDeMaterial(entorno),
    ...crearCasosDeNombresEIconos(dependencias),
    ...crearCasosDePantallas(entorno),
    ...crearCasosDeParametros(entorno),
    ...crearCasosDePreferencias(entorno),
    ...crearCasosDeRedactarEnElMovil(entorno),
    ...crearCasosDeRevisarEnElMovil(entorno),
    ...crearCasosDeSesiones(entorno),
    ...crearCasosDeTareas(entorno),
    ...crearCasosDeTemas(entorno),
  };
}
