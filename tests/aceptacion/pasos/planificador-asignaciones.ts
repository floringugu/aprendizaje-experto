import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type {
  AsignacionesDeObjetivo,
  ParametroAjustable,
} from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { asignacionesDe, difierenEn, esperarEnLaExportacion, esperarUnoDe } from '../soporte/asignaciones.ts';
import { esCasiIgual, presente } from '../soporte/comprobar.ts';
import { ejemploPorDefecto } from '../soporte/contenido.ts';
import type { BorradorContenido } from '../soporte/contenido.ts';
import { conAridad } from '../soporte/aridad.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { parametroDeHorizonte, valoresComparados } from '../soporte/parametros-ajustables.ts';
import { crearObjetivo, practicarPorPrimeraVez } from '../soporte/pruebas-de-retencion.ts';
import { actualDe } from '../soporte/valores-de-la-persona.ts';

// Pasos de PLAN-6: la primera vez que la persona practica un objetivo, la aplicación le asigna al azar uno de los tres valores
// de cada parámetro que usa. El «Cuando» «la persona practica {objetivo} por primera vez» es el de AYUD (empieza la sesión); el
// resto de las prácticas de PLAN-6 las hace `practicarPorPrimeraVez`, que responde también lo que presenta la sesión.

const RETENCION = 'retencion_objetivo_fsrs';
const PASOS = 'pasos_retirados_por_ajuste';
/** Las dos semillas con las que PLAN-6.4 reparte los valores: dan repartos distintos para cualquier objetivo con problemas. */
const SEMILLAS_DEL_AZAR = [1, 2];
/** La semilla con la que PLAN-6.5 sortea sus 30 objetivos. */
const SEMILLA_DE_LOS_30 = 1;
/** Lo que tienen los objetivos que PLAN-6.5 sortea: un hecho y un problema. */
const FORMA_DE_LOS_30 = { problemas: 1, hechos: 1, reservados: 0, ejemplo: false };
const PROBLEMAS_DEL_OBJETIVO_SOLO_DE_PROBLEMAS = 2;
/** Los ítems que PLAN-6.4 da a cada objetivo: el hecho H<n> y el problema Q<n>, con el número del objetivo. */
const PREFIJO_DEL_HECHO = 'H';
const PREFIJO_DEL_PROBLEMA = 'Q';

// --- Lo que tiene cada objetivo ---------------------------------------------------------------------

/** El objetivo pasa a ser el primero de la ruta: así está abierto para practicarlo sin dominar antes los demás. */
function ponerAlPrincipioDeLaRuta(contenido: BorradorContenido, objetivo: string): void {
  const propio = contenido.objetivos.filter(({ id }) => id === objetivo);
  const resto = contenido.objetivos.filter(({ id }) => id !== objetivo);
  contenido.objetivos = [...propio, ...resto];
}

/** El objetivo tiene el problema; si no lo tiene, se lo da. */
function asegurarProblema(contenido: BorradorContenido, peticion: { id: string; objetivo: string }): void {
  if (!contenido.items.some(({ id }) => id === peticion.id)) {
    contenido.agregarItem({ ...peticion, tipo: 'problema' });
  }
}

Given(
  'que {objetivo} tiene el hecho {item}, el problema {item} y el ejemplo resuelto {item}',
  conAridad(4, (...[objetivo, hecho, problema, ejemplo]: [string, string, string, string]) => {
    const contenido = mundo().contenido();
    contenido.asegurarItem(hecho, objetivo);
    asegurarProblema(contenido, { id: problema, objetivo });
    if (!contenido.objetivos.some((actual) => actual.ejemplos_resueltos.some(({ id }) => id === ejemplo))) {
      contenido.fijarEjemplo(objetivo, ejemploPorDefecto(ejemplo));
    }
  }),
);

Given('que {objetivo} solo tiene problemas y no tiene hechos ni ejemplos resueltos', (objetivo: string) => {
  const contenido = mundo().contenido();
  contenido.cambiarObjetivo(objetivo, { ejemplos_resueltos: [] });
  contenido.items = contenido.items.filter((item) => item.objetivo !== objetivo || item.tipo === 'problema');
  contenido.asegurarProblemas(objetivo, PROBLEMAS_DEL_OBJETIVO_SOLO_DE_PROBLEMAS);
  ponerAlPrincipioDeLaRuta(contenido, objetivo);
});

Given('los mismos objetivos {ids}', (objetivos: string[]) => {
  const contenido = mundo().contenido();
  for (const objetivo of objetivos) {
    const numero = objetivo.slice(1);
    contenido.asegurarItem(`${PREFIJO_DEL_HECHO}${numero}`, objetivo);
    asegurarProblema(contenido, { id: `${PREFIJO_DEL_PROBLEMA}${numero}`, objetivo });
  }
  mundo().planificador.objetivosSorteados = objetivos;
});

// --- PLAN-6.1 a PLAN-6.3: qué valores le tocan a un objetivo ------------------------------------------

/** Dice a cuál de los valores posibles de la retención le tocó al objetivo. */
function esperarRetencion(objetivo: string, posibles: readonly number[]): void {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  esperarUnoDe(asignacionesDe(actual, { objetivo })[RETENCION], posibles, `la retención objetivo de ${objetivo}`);
}

function esperarFraccion(objetivo: string, peticion: { horizonte: string; posibles: readonly number[] }): void {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  const parametro = parametroDeHorizonte(peticion.horizonte);
  esperarUnoDe(
    asignacionesDe(actual, { objetivo })[parametro],
    peticion.posibles,
    `la fracción de ${peticion.horizonte} de ${objetivo}`,
  );
}

function esperarRitmo(objetivo: string, posibles: readonly number[]): void {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  esperarUnoDe(asignacionesDe(actual, { objetivo })[PASOS], posibles, `el ritmo de pasos por ajuste de ${objetivo}`);
}

Then(
  '{objetivo} tiene asignada una retención objetivo de {decimal}, de {decimal} o de {decimal}',
  conAridad(4, (...[objetivo, primero, segundo, tercero]: [string, number, number, number]) => {
    esperarRetencion(objetivo, [primero, segundo, tercero]);
  }),
);

Then(
  'una fracción de {horizonte} de {decimal}, de {decimal} o de {decimal}',
  conAridad(4, (...[horizonte, primero, segundo, tercero]: [string, number, number, number]) => {
    esperarFraccion(mundo().objetivoEnCurso, { horizonte, posibles: [primero, segundo, tercero] });
  }),
);

Then(
  '{objetivo} tiene asignada una fracción de {horizonte} de {decimal}, de {decimal} o de {decimal}',
  conAridad(5, (...[objetivo, horizonte, primero, segundo, tercero]: [string, string, number, number, number]) => {
    esperarFraccion(objetivo, { horizonte, posibles: [primero, segundo, tercero] });
  }),
);

Then('un ritmo de pasos por ajuste de {int} o de {int}', (primero: number, segundo: number) => {
  esperarRitmo(mundo().objetivoEnCurso, [primero, segundo]);
});

Then('cada asignación queda registrada en {fichero}', (fichero: string) => {
  esperarEnLaExportacion(mundo(), { fichero, objetivo: mundo().objetivoEnCurso });
});

Then('{objetivo} tiene asignada solo una fracción de {horizonte}', (objetivo: string, horizonte: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  const parametro = parametroDeHorizonte(horizonte);
  const asignaciones = asignacionesDe(actual, { objetivo });
  assert.deepEqual(
    Object.keys(asignaciones),
    [parametro],
    `${objetivo} tiene asignados ${Object.keys(asignaciones).join(', ')}`,
  );
  const posibles = valoresComparados(actual, { parametro, actual: actualDe(actual, parametro) });
  esperarUnoDe(asignaciones[parametro], posibles, `la fracción de ${horizonte} de ${objetivo}`);
});

Then('no tiene retención objetivo ni ritmo de pasos asignados', () => {
  const actual = mundo();
  const asignaciones = asignacionesDe(actual, { objetivo: actual.objetivoEnCurso });
  assert.equal(asignaciones[RETENCION], undefined, 'Tiene una retención objetivo asignada');
  assert.equal(asignaciones[PASOS], undefined, 'Tiene un ritmo de pasos asignado');
});

Then('la retención objetivo de {objetivo} es {decimal} o {decimal}', (objetivo: string, uno: number, otro: number) => {
  esperarRetencion(objetivo, [uno, otro]);
});

Then('el ritmo de pasos por ajuste de {objetivo} es {int} o {int}', (objetivo: string, uno: number, otro: number) => {
  esperarRitmo(objetivo, [uno, otro]);
});

// --- PLAN-6.4 y PLAN-6.5: el reparto es al azar --------------------------------------------------------

/** Los objetivos, en el orden de la ruta: el único en que se pueden practicar por primera vez. */
function enElOrdenDeLaRuta(actual: Mundo, objetivos: readonly string[]): readonly string[] {
  return actual
    .contenido()
    .objetivos.map(({ id }) => id)
    .filter((id) => objetivos.includes(id));
}

/** La persona practica por primera vez los objetivos, con el azar fijado, y se recuerda lo que le tocó a cada uno. */
function repartirEntre(actual: Mundo, peticion: { objetivos: readonly string[]; persona: number }): void {
  const { objetivos, persona } = peticion;
  const asignaciones: Record<string, AsignacionesDeObjetivo> = {};
  for (const objetivo of enElOrdenDeLaRuta(actual, objetivos)) {
    practicarPorPrimeraVez(actual, { objetivo, persona });
    asignaciones[objetivo] = asignacionesDe(actual, { objetivo, persona });
  }
  actual.planificador.asignaciones[persona] = asignaciones;
}

When('la aplicación los asigna dos veces, con el azar fijado de dos maneras distintas', () => {
  const actual = mundo();
  actual.listo();
  SEMILLAS_DEL_AZAR.forEach((semilla, persona) => {
    actual.terminarDiagnosticoSinItems(persona, actual.dominio);
    actual.sorteo.fijarSemilla(semilla);
    repartirEntre(actual, { objetivos: actual.planificador.objetivosSorteados, persona });
  });
});

Then(
  'la fracción de {horizonte} asignada a algún objetivo no es la misma en las dos asignaciones',
  (horizonte: string) => {
    const { asignaciones } = mundo().planificador;
    assert.equal(asignaciones.length, SEMILLAS_DEL_AZAR.length, 'Faltan asignaciones');
    assert.ok(
      difierenEn(asignaciones, parametroDeHorizonte(horizonte)),
      `Con el azar fijado de dos maneras, ningún objetivo tiene una fracción de ${horizonte} distinta`,
    );
  },
);

Given(
  'que la persona practica por primera vez, con el azar fijado, {int} objetivos con hechos y problemas',
  (cantidad: number) => {
    const actual = mundo();
    actual.preparar(() => {
      actual.sorteo.fijarSemilla(SEMILLA_DE_LOS_30);
      const creados = Array.from({ length: cantidad }, () => crearObjetivo(actual, FORMA_DE_LOS_30));
      const ruta = enElOrdenDeLaRuta(actual, creados);
      for (const objetivo of ruta) {
        practicarPorPrimeraVez(actual, { objetivo });
      }
      actual.planificador.objetivosSorteados = ruta;
    });
  },
);

When('se mira qué retención objetivo y qué fracción de {horizonte} tiene cada uno', (horizonte: string) => {
  const actual = mundo();
  actual.listo();
  // Solo se mira el horizonte que el dominio tiene elegido: falla el paso si el escenario nombra otro que no existe.
  parametroDeHorizonte(horizonte);
  const { planificador } = actual;
  planificador.asignaciones[0] = Object.fromEntries(
    planificador.objetivosSorteados.map((objetivo) => [objetivo, asignacionesDe(actual, { objetivo })]),
  );
});

/** Si hay dos objetivos con la misma retención objetivo y fracciones del parámetro distintas. */
function hayMismaRetencionYDistintaFraccion(
  asignaciones: readonly AsignacionesDeObjetivo[],
  fraccion: ParametroAjustable,
): boolean {
  return asignaciones.some((uno, posicion) =>
    asignaciones.slice(posicion + 1).some((otro) => {
      const retencion = presente(uno[RETENCION], 'la retención de un objetivo');
      const otraRetencion = presente(otro[RETENCION], 'la retención de otro objetivo');
      const unaFraccion = presente(uno[fraccion], `la ${fraccion} de un objetivo`);
      const otraFraccion = presente(otro[fraccion], `la ${fraccion} de otro objetivo`);
      return esCasiIgual(otraRetencion, retencion) && !esCasiIgual(otraFraccion, unaFraccion);
    }),
  );
}

Then('hay objetivos con la misma retención objetivo y fracciones de {horizonte} distintas', (horizonte: string) => {
  const asignaciones = Object.values(
    presente(mundo().planificador.asignaciones[0], 'las asignaciones de los objetivos'),
  );
  assert.ok(asignaciones.length > 1, 'No hay objetivos que comparar');
  assert.ok(
    hayMismaRetencionYDistintaFraccion(asignaciones, parametroDeHorizonte(horizonte)),
    'Todos los objetivos con la misma retención objetivo tienen también la misma fracción: no se sortean por separado',
  );
});
