import assert from 'node:assert/strict';
import { instruccionesDe, sesionConElementos } from './ayuda-orden.ts';
import { presente } from './comprobar.ts';
import { documentoDescargado } from './descarga-en-curso.ts';
import type { Mundo } from './mundo.ts';
import type { LoQueDice } from './nombres-pantallas.ts';

// Los lectores de PANT-14.1: de cada pantalla que nombra un objetivo, lo que dice del suyo. Los campos `nombre`, `icono`,
// `descripcionDelDiagrama` y `nombresPorObjetivo` son provisionales, como los de `soporte/rangos-pant.ts`: la aplicación aún no
// los lleva, así que un lector da `undefined` y el paso falla por la comprobación. Los fija `pant-iconos-nombres`.

interface ConNombre {
  readonly nombre?: unknown;
  readonly icono?: unknown;
  readonly descripcionDelDiagrama?: unknown;
}

function texto(valor: unknown): string | undefined {
  return typeof valor === 'string' ? valor : undefined;
}

function comoLoQueDice(pieza: object | undefined, queEs: string): LoQueDice {
  const { nombre, icono } = presente(pieza, queEs) as ConNombre;
  return { texto: texto(nombre), icono: texto(icono) };
}

/** Lo que dice cada «dónde» de PANT-14.1; el segundo parámetro es el id que lleva («el grupo de I7», «la sección de O2»). */
type Lector = (actual: Mundo, referencia: string | undefined) => LoQueDice;

function instruccionDelObjetivo(actual: Mundo) {
  const objetivo = actual.nombresEIconos.objetivoActual;
  const instrucciones = instruccionesDe(sesionConElementos(actual.sesion));
  return instrucciones.find((candidata) => candidata.objetivo === objetivo);
}

export const LECTORES_DE_PANTALLAS: Readonly<Record<string, Lector>> = {
  'el título de la instrucción': (actual) =>
    comoLoQueDice(instruccionDelObjetivo(actual), 'la instrucción del objetivo en la sesión'),
  'la descripción del diagrama': (actual) => {
    const instruccion = presente(instruccionDelObjetivo(actual), 'la instrucción del objetivo en la sesión');
    return { texto: texto((instruccion as ConNombre).descripcionDelDiagrama) };
  },
  'el título del ejemplo resuelto': (actual) => comoLoQueDice(actual.ayuda.ejemplo, 'el ejemplo estudiado'),
  'el título de la autoexplicación': (actual) =>
    comoLoQueDice(actual.nombresEIconos.visto, 'la petición de autoexplicación'),
  'el título del grupo de': (actual, item) => {
    const grupo = presente(
      presente(actual.material.revision, 'la revisión del material').grupos.find((candidato) =>
        candidato.piezas.some((pieza) => pieza.id === item),
      ),
      `el grupo de ${String(item)} en la revisión`,
    );
    return comoLoQueDice(grupo, 'el grupo de la revisión');
  },
  'el título de la sección de': (_actual, objetivo) =>
    comoLoQueDice(
      documentoDescargado().objetivos.find((candidato) => candidato.id === objetivo),
      `la sección de ${String(objetivo)} del documento`,
    ),
  'la fila del acierto de': (actual, objetivo) => {
    const { resultados } = presente(actual.bucle.resultado, 'el resultado del bucle semanal');
    const nombres = (resultados as { nombresPorObjetivo?: Readonly<Record<string, string>> }).nombresPorObjetivo;
    assert.ok(objetivo !== undefined, 'la fila del acierto no dice de qué objetivo es');
    return { texto: nombres?.[objetivo] };
  },
};

/** El principio de lo que dice la pantalla, con el que se escribe la expresión del «dice» (sin el id del final). */
export const DONDES = Object.keys(LECTORES_DE_PANTALLAS);
