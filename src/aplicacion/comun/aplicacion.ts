import type { CasosDeAutoexplicaciones } from '../ayud/autoexplicaciones.ts';
import type { CasosDeBucle } from '../bucl/bucle.ts';
import { crearCasosDeAutoexplicaciones } from '../ayud/casos-de-autoexplicaciones.ts';
import { crearCasosDeBucle } from '../bucl/casos-de-bucle.ts';
import { crearCasosDeDominio } from '../mast/casos-de-dominio.ts';
import { crearCasosDeEmparejamiento } from '../pant/casos-de-emparejamiento.ts';
import { crearCasosDeExperimento } from '../cali/casos-de-experimento.ts';
import { crearCasosDeExportacion } from '../inst/casos-de-exportacion.ts';
import { crearCasosDeHoras } from '../hora/casos-de-horas.ts';
import { crearCasosDeMaterial } from '../mate/casos-de-material.ts';
import { crearCasosDePantallas } from '../pant/casos-de-pantallas.ts';
import { crearCasosDePreferencias } from '../pant/casos-de-preferencias.ts';
import { crearCasosDeSesiones } from '../recu/casos-de-sesiones.ts';
import { crearCasosDeTareas } from '../tare/casos-de-tareas.ts';
import type { CasosDeClaudeCode } from '../mate/claude-code.ts';
import type { Dependencias } from './dependencias.ts';
import type { CasosDeDominio } from '../mast/dominio.ts';
import type { CasosDeEmparejamiento } from '../pant/emparejamiento.ts';
import type { Entorno } from './estado.ts';
import { EstadoPersona } from './estado.ts';
import type { CasosDeExperimento } from '../cali/experimento.ts';
import type { CasosDeExportacion } from '../inst/exportacion.ts';
import type { CasosDeHoras } from '../hora/horas.ts';
import { crearInicioSesion } from '../mate/inicio-sesion.ts';
import type { CasosDeMaterial } from '../mate/material.ts';
import type { CasosDePantallas } from '../pant/pantallas.ts';
import type { CasosDePreferencias } from '../pant/preferencias.ts';
import type { Resultado } from './resultado.ts';
import type { CasosDeSesiones } from './sesiones.ts';
import { sinImplementar } from './sin-implementar.ts';
import type { CasosDeTareas } from '../tare/tareas.ts';

/**
 * Todos los casos de uso de una persona, que reúne `crearAplicacion`. Cada llamada a `crearAplicacion` es una
 * persona distinta, con su propio progreso, en memoria (los escenarios de calibración comparan a dos personas).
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
  CasosDeDominio,
  CasosDeEmparejamiento,
  CasosDeExperimento,
  CasosDeExportacion,
  CasosDeHoras,
  CasosDeMaterial,
  CasosDePantallas,
  CasosDePreferencias,
  CasosDeSesiones,
  CasosDeTareas,
];

/** `[A, B, C]` da `A & B & C`. */
type Interseccion<Tipos extends unknown[]> = Tipos extends [infer Primero, ...infer Resto]
  ? Primero & Interseccion<Resto>
  : unknown;

/**
 * Reúne los grupos de casos de uso, en el orden de `GruposDeCasos`. Cada grupo sale de `crearCasosDe<Grupo>`,
 * en `casos-de-<grupo>.ts`, que solo importa este fichero: implementar un caso cambia su línea allí, y un
 * grupo nuevo es aquí una línea y su `import`. Los casos que aún faltan lanzan «Sin implementar» desde su
 * grupo, para que sus escenarios de aceptación fallen de verdad. `CasosDeClaudeCode` sale de
 * `crearInicioSesion`, que solo necesita Claude Code y el temporizador.
 */
export function crearAplicacion(dependencias: Dependencias): Aplicacion {
  const entorno: Entorno = { dependencias, persona: new EstadoPersona() };
  return {
    ...crearCasosDeAutoexplicaciones(entorno),
    ...crearCasosDeBucle(entorno),
    ...crearInicioSesion(dependencias.claudeCode, dependencias.temporizador),
    ...crearCasosDeDominio(entorno),
    ...crearCasosDeEmparejamiento(entorno),
    ...crearCasosDeExperimento(entorno),
    ...crearCasosDeExportacion(entorno),
    ...crearCasosDeHoras(entorno),
    ...crearCasosDeMaterial(entorno),
    ...crearCasosDePantallas(entorno),
    ...crearCasosDePreferencias(entorno),
    ...crearCasosDeSesiones(entorno),
    ...crearCasosDeTareas(entorno),
  };
}

/**
 * La misma aplicación, pero con el progreso, las preferencias y los dispositivos de la carpeta de datos
 * (`progreso.json`, `preferencias.json` y `dispositivos.json`, por `dependencias.ficheros`): los carga al
 * abrir y los guarda tras cada cambio. La usan el servidor y, en los escenarios, la persona 0; un reinicio
 * del servidor es otra llamada sobre los mismos ficheros. Rechaza, sin pisar nada, si `progreso.json`
 * existe y no cumple el formato (PANT-2).
 */
export const abrirAplicacion: (dependencias: Dependencias) => Resultado<Aplicacion> = sinImplementar;
