// Los dobles de los casos de uso del bucle para probar la pantalla `/bucle`: montar un dominio con el bucle vencido es
// costoso y lo que importa aquí es qué pide la pantalla y qué hace con la respuesta. No es un fichero de tests:
// vitest solo recoge los *.test.ts.
import type { AperturaSesion, IntencionDelPlan, ResultadoBucle } from '../../../../src/aplicacion/bucl/bucle.ts';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ModeloDePantalla } from '../../../../src/aplicacion/pant/pantallas.ts';
import { PASOS_DEL_BUCLE } from '../../../../src/dominio/bucl/pasos.ts';
import type { ClavePaso } from '../../../../src/dominio/bucl/pasos.ts';
import { conCasos, enviarAccion, paginasDe, peticionEmparejada } from './peticion-de-prueba.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/bucl-bucle.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';

export const DOMINIO = 'fisica';
const PROXIMO_BUCLE = new Date(2026, 11, 14, 12);

/** Lo que cambia cada prueba del bucle que presenta `ejecutarBucle`. */
export interface Escenario {
  readonly pasoActual?: ClavePaso;
  readonly intencionAnterior?: string;
  readonly puedeConfirmarAnterior?: boolean;
  readonly bucleEnCurso?: boolean;
  /** Si la apertura rechaza (por ejemplo, un dominio que no existe). */
  readonly aperturaRechazada?: boolean;
  /** Lo que contesta `terminarBucle`; por defecto, acepta. */
  readonly terminar?: Resultado<null>;
  /** Lo que contesta `avanzarPaso`; por defecto, acepta el paso siguiente. */
  readonly avanzar?: Resultado<ClavePaso>;
  /** Lo que contesta `abrirPantalla` (el «Progreso» del dominio); por defecto, rechaza. */
  readonly progreso?: Resultado<ModeloDePantalla>;
  /** El acierto sin ayuda por objetivo (fracciones de 0 a 1) que presenta `ejecutarBucle`; por defecto, ninguno. */
  readonly aciertos?: Readonly<Record<string, number>>;
  /** Los cambios de rango por objetivo que presenta `ejecutarBucle`. */
  readonly cambiosDeRango?: Readonly<Record<string, string>>;
  /** El nombre de cada objetivo que presenta `ejecutarBucle`; por defecto, ninguno (la ficha cae al id). */
  readonly nombres?: Readonly<Record<string, string>>;
}

/** Lo que han recibido los casos de uso, y el orden en que los han llamado. */
export interface Llamadas {
  readonly orden: string[];
  readonly terminar: { readonly dominio: string; readonly intencion?: IntencionDelPlan }[];
  /** Lo que ha recibido `abrirPantalla`, que no entra en `orden`. */
  readonly progreso: Parameters<Aplicacion['abrirPantalla']>[0][];
}

export function resultadoDelBucle(escenario: Escenario): ResultadoBucle {
  return {
    pasos: PASOS_DEL_BUCLE,
    pasoActual: escenario.pasoActual ?? 'resultados',
    resultados: {
      aciertoSinAyudaPorObjetivo: escenario.aciertos ?? {},
      ...(escenario.cambiosDeRango === undefined ? {} : { cambiosDeRangoPorObjetivo: escenario.cambiosDeRango }),
      nombresPorObjetivo: escenario.nombres ?? {},
      pideAutoevaluacion: false,
    },
    calibracion: { hayRespuestas: false, siluetas: [], tarjetas: [], textos: [] },
    ajustes: [],
    repasos: { ventanaDias: 7, cantidad: 0 },
    revisionPlan: {
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      puedeConfirmarAnterior: escenario.puedeConfirmarAnterior ?? escenario.intencionAnterior !== undefined,
      recordatorioSueno: false,
      ...(escenario.intencionAnterior === undefined ? {} : { intencionAnterior: escenario.intencionAnterior }),
    },
  };
}

/** Los casos de uso del bucle y el de «Progreso», como dobles que anotan cómo los llaman. */
function casosDoblesDelBucle(escenario: Escenario = {}): { casos: Partial<Aplicacion>; llamadas: Llamadas } {
  const llamadas: Llamadas = { orden: [], terminar: [], progreso: [] };
  const apertura: AperturaSesion = {
    bucles: 0,
    proximoBucle: PROXIMO_BUCLE,
    bucleEnCurso: escenario.bucleEnCurso ?? true,
  };
  const casos: Partial<Aplicacion> = {
    abrirSesion: () => {
      llamadas.orden.push('abrirSesion');
      return escenario.aperturaRechazada === true ? rechazar('No hay dominio.') : aceptar(apertura);
    },
    ejecutarBucle: () => {
      llamadas.orden.push('ejecutarBucle');
      return aceptar(resultadoDelBucle(escenario));
    },
    abrirPantalla: (peticion) => {
      llamadas.progreso.push(peticion);
      return escenario.progreso ?? rechazar('Sin progreso.');
    },
    avanzarPaso: () => {
      llamadas.orden.push('avanzarPaso');
      return escenario.avanzar ?? aceptar('calibracion');
    },
    terminarBucle: (peticion) => {
      llamadas.orden.push('terminarBucle');
      llamadas.terminar.push(peticion);
      return escenario.terminar ?? aceptar(null);
    },
  };
  return { casos, llamadas };
}

/** Una petición con los dobles del escenario; la consulta o el cuerpo los pone cada prueba al pedir la página o al enviar. */
export function peticionDelBucle(escenario: Escenario = {}): { peticion: PeticionDePantalla; llamadas: Llamadas } {
  const { casos, llamadas } = casosDoblesDelBucle(escenario);
  return { peticion: conCasos(peticionEmparejada(), casos), llamadas };
}

/** `GET /bucle?<consulta>`: el resultado entero de la página, y `cuerpoDelBucleEn`, su cuerpo (falla si rechaza). */
export const { pedir: pedirElBucle, cuerpoDe: cuerpoDelBucleEn } = paginasDe(pantalla);

/** `POST <ruta>` de la pantalla con `campos` como cuerpo del formulario; devuelve adónde redirige. */
export async function enviarAlBucle(
  peticion: PeticionDePantalla,
  ruta: string,
  campos: Readonly<Record<string, string>>,
): Promise<string> {
  return await enviarAccion(pantalla, ruta, { ...peticion, parametros: new URLSearchParams(campos) });
}
