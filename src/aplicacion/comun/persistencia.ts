import type { EstadoPersona } from './estado.ts';
import type { Ficheros } from './puertos.ts';
import type { Resultado } from './resultado.ts';
import { sinImplementar } from './sin-implementar.ts';

// El progreso de la persona en `progreso.json`, en la carpeta de datos (PANT-2, docs/areas/PANT.md,
// «Persistencia del progreso»). Se guarda lo que no sale de otra cosa, y nada más:
//
//   { "version": 1,
//     "dominios": { "<dominio>": {
//       "intentos": [ <Intento>, … ],            respuestas.intentos, con `confianza` solo si la hay
//       "cambiosDominado": [ <CambioDominado>, … ], avance.cambiosDominado
//       "cambiosFase": [ <CambioFase>, … ],          avance.cambiosFase
//       "pasosRetirados": { "<objetivo>": <número>, … }, ayuda.todos
//       "repasos": { "horizonte"?: <texto>,
//                    "items": [ { "item", "fecha", "fsrs"?, "sm2"? }, … ] } } } }  repasos.horizonte y repasos.todos
//
// Las fechas van en texto ISO (`toISOString`). La fase y los dominados no se guardan: salen de los cambios.
// Tampoco las respuestas pendientes, los ítems en curso ni la sesión en curso: un reinicio los pierde, y por
// eso una respuesta sin confianza no sobrevive (@PANT-2.3). Los repasos van en una lista y no en un objeto
// por ítem para que conserven el orden en que se programaron. La tarjeta `fsrs` se guarda tal cual la dio el
// puerto, sin mirarla: solo el adaptador de `ts-fsrs` conoce su forma, y la valida al usarla.

/**
 * La persona guardada en `progreso.json`, o una persona nueva si el fichero no existe. Recarga cada dominio
 * con los métodos de sus partes (`registrarIntento`, `cambiarDominado`, `cambiarFase`, `fijar`,
 * `elegirHorizonte` y `programar`), en el orden del fichero, así que la forma en que cada parte guarda lo
 * suyo no sale de su módulo. `anterior` de cada cambio de fase se comprueba que sea una fase, pero lo
 * vuelve a poner `cambiarFase`.
 *
 * Rechaza, sin escribir nada, si el fichero no es JSON en UTF-8 o no cumple el formato de arriba: falta una
 * propiedad o es de otro tipo, `version` no es 1, una fecha no se lee, `contexto`, `anterior` o `nueva` no
 * son de los que hay, o una cifra no es un número finito. El motivo nombra `progreso.json` y, si el fallo
 * está dentro de un dominio, el dominio y la propiedad, para que se sepa qué revisar; quien arranca la
 * aplicación no arranca, y así nunca pisa el fichero con un progreso vacío (PANT-2).
 */
export const cargarProgreso: (ficheros: Ficheros) => Resultado<EstadoPersona> = sinImplementar;

/**
 * Escribe `progreso.json` entero con el progreso de la persona, en el formato de arriba, que `cargarProgreso`
 * vuelve a leer igual: cargar lo guardado da los mismos intentos, cambios, pasos y repasos, en el mismo
 * orden. Reescribirlo todo cuesta unos cientos de bytes por intento; que un corte a mitad no deje medio
 * fichero es cosa del adaptador de `Ficheros`, que escribe a un temporal y lo renombra.
 */
export const guardarProgreso: (ficheros: Ficheros, persona: EstadoPersona) => void = sinImplementar;

/**
 * Los mismos casos de uso, cada uno envuelto para guardar el progreso cuando termina: si `persona.cambios` es
 * otro que en el último guardado (o que al envolverlos), llama a `guardarProgreso` antes de devolver el
 * resultado. Un caso que devuelve una promesa guarda al resolverse o rechazarse, antes de que la vea quien
 * espera. Así se guarda una vez por caso de uso, sea cual sea, y el intento queda escrito antes de que la
 * persona vea el feedback (@PANT-2.2, también el de un reintento, que se registra al responderlo). Un caso
 * que solo lee no escribe nada. Las propiedades que no son funciones se copian tal cual.
 */
export const guardandoProgreso: <Casos extends object>(
  casos: Casos,
  persona: EstadoPersona,
  ficheros: Ficheros,
) => Casos = sinImplementar;
