import assert from 'node:assert/strict';
import { Given, When } from '@cucumber/cucumber';
import { darProblemas, empezarPractica } from '../soporte/ayuda.ts';
import { conAridad } from '../soporte/aridad.ts';
import { PROBLEMAS_CON_EXPLORACION, responderIntentosNuevos } from '../soporte/bucle.ts';
import { ejemploPorDefecto } from '../soporte/contenido.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { dominarObjetivo, ejecutarBucleSemanal, llegarAFase } from '../soporte/acciones.ts';

// El «Dado» y el «Cuando» de PANT-14.1 y de la instrucción de PANT-14.2: la persona abre cada pantalla que nombra un objetivo. Lo
// que dice cada una se comprueba en `nombres-pantallas.ts`, con los lectores de `soporte/lectores-de-pantallas.ts`.

const DIAGRAMA = '<svg xmlns="http://www.w3.org/2000/svg"><title>Diagrama</title></svg>';
const INTENTOS_DE_LA_SEMANA = { aciertos: 1, total: 2 };

/** El ejemplo resuelto del objetivo, con un id que no se confunde con el de los demás. */
function ejemploDe(objetivo: string): string {
  return `E${objetivo.slice(1)}`;
}

/** Deja a la persona con los objetivos anteriores dominados: un objetivo se abre al dominar el anterior. */
function abrirElObjetivo(actual: Mundo, objetivo: string): void {
  actual.preparar(() => {
    const contenido = actual.contenido();
    contenido.asegurarItemsPorObjetivo(1);
    const ids = contenido.objetivos.map((existente) => existente.id);
    ids.slice(0, ids.indexOf(objetivo)).forEach((anterior) => {
      dominarObjetivo(actual, anterior);
    });
  });
}

/**
 * La persona está en la fase intermedia, que es la primera que pide autoexplicar la instrucción (AYUD-6), con todos los objetivos
 * dominados menos el de la pantalla, que le llega ahora como nuevo: como hacen los Antecedentes de AYUD con O4.
 */
function abrirElObjetivoEnLaFaseIntermedia(actual: Mundo, objetivo: string): void {
  actual.preparar(() => {
    const contenido = actual.contenido();
    const nuevo = contenido.objetivos.filter((existente) => existente.id === objetivo);
    contenido.objetivos = contenido.objetivos.filter((existente) => existente.id !== objetivo);
    llegarAFase(actual, 'intermedio');
    contenido.objetivos = [...contenido.objetivos, ...nuevo];
    contenido.asegurarProblemas(objetivo, PROBLEMAS_CON_EXPLORACION);
  });
}

// --- Dado ------------------------------------------------------------------------------------------------

Given('que {objetivo} es el objetivo actual y la persona no ha visto su instrucción', (objetivo: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  abrirElObjetivo(actual, objetivo);
});

Given('que la instrucción de {objetivo} tiene diagrama', (objetivo: string) => {
  mundo().contenido().cambiarObjetivo(objetivo, { diagrama: DIAGRAMA });
});

Given('que {objetivo} tiene un ejemplo resuelto', (objetivo: string) => {
  mundo()
    .contenido()
    .fijarEjemplo(objetivo, ejemploPorDefecto(ejemploDe(objetivo)));
});

Given('que {objetivo} tiene un ejemplo resuelto con autoexplicación', (objetivo: string) => {
  mundo()
    .contenido()
    .fijarEjemplo(objetivo, ejemploPorDefecto(ejemploDe(objetivo)));
});

Given('que el último bucle semanal midió el acierto de {objetivo}', (objetivo: string) => {
  const actual = mundo();
  abrirElObjetivo(actual, objetivo);
  actual.preparar(() => {
    darProblemas(actual, objetivo);
    responderIntentosNuevos(actual, objetivo, INTENTOS_DE_LA_SEMANA);
  });
});

Given('que contenido\\/ficticio.json tiene aprobado {objetivo}', (objetivo: string) => {
  const aprobados = mundo().contenido().objetivos;
  assert.ok(
    aprobados.some((aprobado) => aprobado.id === objetivo),
    `El contenido aprobado no tiene ${objetivo}`,
  );
});

// --- Cuando ----------------------------------------------------------------------------------------------

When(
  'la persona empieza una sesión de práctica de {texto}',
  conAridad(1, () => {
    const actual = mundo();
    empezarPractica(actual, actual.objetivoEnCurso);
  }),
);

function verLaInstruccion(objetivo: string): void {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  abrirElObjetivo(actual, objetivo);
  empezarPractica(actual, objetivo);
}

When('la persona ve la instrucción de {objetivo} en una sesión de práctica', verLaInstruccion);

When('la persona abre la instrucción de {objetivo} en una sesión de práctica', verLaInstruccion);

When('la persona ve el ejemplo resuelto de {objetivo} en una sesión de práctica', (objetivo: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  const ejemplo = ejemploDe(objetivo);
  abrirElObjetivo(actual, objetivo);
  actual.ayuda.ejemplo = aceptado(actual.listo().estudiarEjemplo({ dominio: actual.dominio, objetivo, ejemplo }));
});

When('la persona llega a la autoexplicación de {objetivo}', (objetivo: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  abrirElObjetivoEnLaFaseIntermedia(actual, objetivo);
  const sesion = empezarPractica(actual, objetivo);
  actual.nombresEIconos.visto = sesion.elementos.find((elemento) => elemento.tipo === 'autoexplicacion');
});

When('la persona ve el paso 1 del bucle semanal', () => {
  const actual = mundo();
  actual.listo();
  ejecutarBucleSemanal(actual);
});
