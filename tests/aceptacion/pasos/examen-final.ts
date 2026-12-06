import assert from 'node:assert/strict';
import { Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import type {
  CodigoDeFalta,
  ExamenDeLaIa,
  ExamenPresentado,
  PreguntaAbiertaDeLaIa,
  ResultadoDeEmpezar,
} from '../../../src/aplicacion/tare/examen-final.ts';
import { dominarObjetivo } from '../soporte/acciones.ts';
import { aprobadoEnDisco, borradorEnDisco } from '../soporte/escenario-material.ts';
import { empezarSiPendiente, examenValido } from '../soporte/examen-final.ts';
import { pdfDePrueba } from '../soporte/pdf.ts';
import { presente } from '../soporte/comprobar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import type { ModeloDelMaterial } from '../soporte/escenario-tareas.ts';

// Pasos del «Examen final»: cuándo se ofrece, cómo lo escribe la IA y qué comprueba la aplicación antes de
// presentarlo (TARE-2), y los exámenes ya entregados que dan el nivel experto (TARE-3). La corrección es de
// `examen-correccion.ts`. «La persona empieza el examen» no llama a la IA hasta que un «Cuando» siguiente
// o un «Entonces» la necesita: así los «Cuando» que configuran lo que devuelve llegan a tiempo.

const ITEMS_POR_OBJETIVO = 5;
const PREGUNTAS_DE_RELLENO = 'Pregunta de relleno';

defineParameterType({
  name: 'oferta',
  regexp: /no le ofrece|le ofrece/,
  transformer: (frase: string) => frase === 'le ofrece',
});
defineParameterType({ name: 'hora', regexp: /\d{2}:\d{2}:\d{2}/, transformer: (hora: string) => hora });

const EXAMEN_DE_MODELO = /«([^»]+)», con (\d+) preguntas cerradas, (\d+) abiertas y (?:(\d+) minutos|sin duración)/;

// «“parcial-2024.pdf”, con 6 preguntas cerradas, 4 abiertas y 90 minutos», o «… y sin duración» (TARE-2.3).
defineParameterType({
  name: 'examen_de_modelo',
  regexp: new RegExp(EXAMEN_DE_MODELO.source.replace(/\((?!\?)/g, '(?:')),
  transformer: (frase: string): ModeloDelMaterial => {
    const [, documento = '', cerradas, abiertas, minutos] = EXAMEN_DE_MODELO.exec(frase) ?? [];
    return {
      documento,
      cerradas: Number(cerradas),
      abiertas: Number(abiertas),
      minutos: minutos === undefined ? undefined : Number(minutos),
    };
  },
});

// --- Lo que cambia la IA en un examen que no cumple lo que se puede comprobar (TARE-2.7) --------------------

interface Problema {
  readonly estropear: (examen: ExamenDeLaIa, partida: ExamenDeLaIa) => ExamenDeLaIa;
  readonly falta: CodigoDeFalta;
}

function sin<T extends object, K extends keyof T>(objeto: T, clave: K): Omit<T, K> {
  return Object.fromEntries(Object.entries(objeto).filter(([nombre]) => nombre !== clave)) as Omit<T, K>;
}

/** Cambia solo la primera pregunta abierta del examen. */
function enLaPrimeraAbierta(
  examen: ExamenDeLaIa,
  cambio: (abierta: PreguntaAbiertaDeLaIa) => PreguntaAbiertaDeLaIa,
): ExamenDeLaIa {
  const primera = examen.preguntas.findIndex((pregunta) => pregunta.tipo === 'abierta');
  return {
    ...examen,
    preguntas: examen.preguntas.map((pregunta, posicion) =>
      posicion === primera && pregunta.tipo === 'abierta' ? cambio(pregunta) : pregunta,
    ),
  };
}

const PROBLEMAS: Readonly<Record<string, Problema>> = {
  'no tiene ninguna pregunta de O3': {
    estropear: (examen) => ({
      ...examen,
      preguntas: examen.preguntas.map((pregunta) =>
        pregunta.objetivo === 'O3' ? { ...pregunta, objetivo: 'O1' } : pregunta,
      ),
    }),
    falta: 'sin_pregunta_de_objetivo',
  },
  'tiene 6 preguntas abiertas': {
    estropear: (_examen, partida) => ({ ...partida }),
    falta: 'abiertas_fuera_de_proporcion',
  },
  'no cita ningún examen de modelo': {
    estropear: (examen) => ({ ...examen, modelos: [] }),
    falta: 'sin_modelo_citado',
  },
  'no dice cuánto dura': { estropear: (examen) => sin(examen, 'duracion'), falta: 'sin_duracion' },
  'tiene una pregunta abierta sin respuesta de referencia': {
    estropear: (examen) => enLaPrimeraAbierta(examen, (abierta) => ({ ...sin(abierta, 'respuesta_de_referencia') })),
    falta: 'abierta_sin_respuesta_de_referencia',
  },
  'tiene una pregunta abierta sin el ejemplo de uno de sus niveles': {
    estropear: (examen) =>
      enLaPrimeraAbierta(examen, (abierta) => ({
        ...abierta,
        ejemplos_por_nivel: abierta.ejemplos_por_nivel.slice(1),
      })),
    falta: 'abierta_sin_ejemplo_de_nivel',
  },
  'tiene una pregunta abierta con un criterio que no dice qué nivel basta': {
    estropear: (examen) =>
      enLaPrimeraAbierta(examen, (abierta) => ({
        ...abierta,
        rubrica: abierta.rubrica.map((criterio) => ({ ...sin(criterio, 'nivel_que_basta') })),
      })),
    falta: 'criterio_sin_nivel_que_basta',
  },
};

function alternativas(claves: readonly string[]): RegExp {
  return new RegExp(claves.map((clave) => clave.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'));
}

defineParameterType({
  name: 'problema_del_examen',
  regexp: alternativas(Object.keys(PROBLEMAS)),
  transformer: (frase: string): Problema => presente(PROBLEMAS[frase], frase),
});

const ENUNCIADO_DEL_ITEM = 'con el mismo enunciado que el ítem I1 de O1 del contenido';
const ENUNCIADO_DE_EXAMEN = 'con el mismo enunciado que una pregunta del examen del 2026-01-15';

defineParameterType({
  name: 'pregunta_vista',
  regexp: alternativas([ENUNCIADO_DEL_ITEM, ENUNCIADO_DE_EXAMEN]),
  transformer: (frase: string): string => frase,
});

// --- Cómo se mira lo que respondió la aplicación -----------------------------------------------------------

function respuestaAlEmpezar(): ResultadoDeEmpezar {
  return presente(mundo().tareas.resultadoEmpezar, 'lo que respondió la aplicación al empezar el examen');
}

function examenPresentado(): ExamenPresentado {
  const respuesta = respuestaAlEmpezar();
  assert.equal(respuesta.presentado, true, 'La aplicación no presentó el examen');
  return respuesta.examen;
}

function faltasDelExamen(): { codigos: readonly CodigoDeFalta[]; ofrece: string } {
  const respuesta = respuestaAlEmpezar();
  assert.equal(respuesta.presentado, false, 'La aplicación presentó un examen que no debía');
  return { codigos: respuesta.faltas.map((falta) => falta.codigo), ofrece: respuesta.ofrece };
}

function peticionALaIa() {
  const peticiones = mundo().externos.iaDeExamenes.peticionesDeExamen;
  return presente(peticiones[peticiones.length - 1], 'la petición a la IA');
}

// --- Antecedentes ------------------------------------------------------------------------------------------

Given(
  'que el dominio {texto} tiene además los objetivos {ids}, en ese orden',
  (dominio: string, objetivos: string[]) => {
    const actual = mundo();
    actual.dominio = dominio;
    actual.contenido().fijarObjetivos(objetivos);
    actual.contenido().asegurarItemsPorObjetivo(ITEMS_POR_OBJETIVO);
  },
);

Given(
  'que el dominio {texto} tiene además los objetivos {ids}, en ese orden, con {int} ítems cada uno',
  (dominio: string, objetivos: string[], items: number) => {
    const actual = mundo();
    actual.dominio = dominio;
    actual.contenido().fijarObjetivos(objetivos);
    actual.contenido().asegurarItemsPorObjetivo(items);
  },
);

Given('que O1 y O2 están dominados y O3 no', () => {
  const actual = mundo();
  actual.preparar(() => {
    ['O1', 'O2'].forEach((objetivo) => {
      dominarObjetivo(actual, objetivo);
    });
  });
});

Given(
  'que el material de {texto} tiene el examen {examen_de_modelo}',
  (_dominio: string, examen: ModeloDelMaterial) => {
    ponerExamenEnElMaterial(mundo(), examen);
  },
);

Given('que el material de {texto} no tiene ningún examen', (dominio: string) => {
  assert.equal(mundo().dominio, dominio);
  assert.equal(mundo().tareas.modeloDelMaterial, undefined);
});

function ponerExamenEnElMaterial(actual: Mundo, examen: ModeloDelMaterial): void {
  actual.tareas.modeloDelMaterial = examen;
  actual.externos.iaDeExamenes.examenesDelMaterial.set(examen.documento, {
    preguntasCerradas: examen.cerradas,
    preguntasAbiertas: examen.abiertas,
    ...(examen.minutos === undefined ? {} : { minutos: examen.minutos }),
  });
  actual.prepararAsincrono(async () => {
    const bytes = pdfDePrueba([[`Examen ${examen.documento}`, PREGUNTAS_DE_RELLENO]]);
    aceptado(await actual.aplicacion().anadirMaterial({ dominio: actual.dominio, nombre: examen.documento, bytes }));
  });
}

// --- TARE-2.1 y TARE-2.2: cuándo se ofrece ------------------------------------------------------------------

When('la persona abre el dominio {texto}', (dominio: string) => {
  const actual = mundo();
  assert.equal(actual.dominio, dominio);
  actual.tareas.oferta = aceptado(actual.listo().consultarOfertaExamenFinal({ dominio }));
});

Then('la aplicación {oferta} el «Examen final»', (oferta: boolean) => {
  const actual = mundo();
  assert.equal(aceptado(actual.listo().consultarOfertaExamenFinal({ dominio: actual.dominio })).ofrecido, oferta);
});

Then('le indica que el examen final aparece al dominar todos los objetivos', () => {
  const actual = mundo();
  const { avisos } = aceptado(actual.listo().consultarOfertaExamenFinal({ dominio: actual.dominio }));
  assert.ok(avisos.includes('el_examen_aparece_al_dominar_todos_los_objetivos'));
});

// --- TARE-2.3 a TARE-2.9: el examen que escribe la IA --------------------------------------------------------

When('la persona empieza el «Examen final»', () => {
  mundo().tareas.empezarPendiente = true;
});

When('la IA no encuentra en internet ningún examen de modelo', async () => {
  mundo().externos.iaDeExamenes.sinExamenesEnInternet = true;
  await empezarSiPendiente(mundo());
});

When('la IA propone {int} minutos para sus {int} preguntas', async (minutos: number, preguntas: number) => {
  const actual = mundo();
  const valido = examenValido(actual);
  assert.equal(valido.preguntas.length, preguntas);
  actual.tareas.examenDeLaIa = { ...valido, duracion: { minutos, propuesta_por_la_ia: true } };
  await empezarSiPendiente(actual);
});

When(
  'la IA devuelve un examen de {int} preguntas que {problema_del_examen}',
  async (preguntas: number, problema: Problema) => {
    const actual = mundo();
    const valido = examenValido(actual);
    assert.equal(valido.preguntas.length, preguntas);
    actual.tareas.examenDeLaIa = problema.estropear(valido, examenValido(actual, { cerradas: 4, abiertas: 6 }));
    actual.tareas.faltaEsperada = problema.falta;
    await empezarSiPendiente(actual);
  },
);

Then('la petición a la IA lleva {texto} como modelo y no le permite buscar en internet', async (documento: string) => {
  await empezarSiPendiente(mundo());
  assert.ok(peticionALaIa().modelos.some((modelo) => modelo.documento === documento));
  assert.equal(peticionALaIa().puedeBuscarEnInternet, false);
});

Then('el examen cita {texto} como su modelo', async (documento: string) => {
  await empezarSiPendiente(mundo());
  assert.ok(examenPresentado().modelos.some((modelo) => modelo.documento === documento));
});

Then('la petición a la IA le permite buscar en internet exámenes oficiales de grandes universidades', async () => {
  await empezarSiPendiente(mundo());
  assert.equal(peticionALaIa().puedeBuscarEnInternet, true);
  assert.deepEqual(peticionALaIa().modelos, []);
});

Then('el examen cita cada modelo con su universidad y su dirección web', async () => {
  await empezarSiPendiente(mundo());
  const { modelos } = examenPresentado();
  assert.ok(modelos.length > 0, 'El examen no cita ningún modelo');
  modelos.forEach((modelo) => {
    assert.ok(
      modelo.universidad !== undefined && modelo.direccion !== undefined,
      'Un modelo no lleva universidad y dirección',
    );
  });
});

Then('la aplicación no presenta ningún examen', async () => {
  await empezarSiPendiente(mundo());
  assert.ok(faltasDelExamen().codigos.includes('sin_modelos'));
});

Then('le indica que no ha encontrado exámenes de modelo y que puede subir uno al material', async () => {
  await empezarSiPendiente(mundo());
  assert.equal(faltasDelExamen().ofrece, 'subir_examen_al_material');
});

Then('la aplicación no presenta el examen', async () => {
  await empezarSiPendiente(mundo());
  faltasDelExamen();
});

Then('le indica qué le falta y le ofrece pedirlo otra vez', async () => {
  await empezarSiPendiente(mundo());
  const falta = presente(mundo().tareas.faltaEsperada, 'lo que le falta al examen');
  assert.ok(faltasDelExamen().codigos.includes(falta), `La aplicación no dijo que faltaba «${falta}»`);
  assert.equal(faltasDelExamen().ofrece, 'pedirlo_otra_vez');
});

Then('el examen dura {int} minutos', async (minutos: number) => {
  await empezarSiPendiente(mundo());
  assert.equal(examenPresentado().duracion.minutos, minutos);
});

Then('la aplicación indica que es lo que dura {texto}', async (documento: string) => {
  await empezarSiPendiente(mundo());
  assert.deepEqual(
    { origen: examenPresentado().duracion.origen, documento: examenPresentado().duracion.documento },
    { origen: 'modelo', documento },
  );
});

Then('la aplicación indica que es la duración que propone la IA para {int} preguntas', async (preguntas: number) => {
  await empezarSiPendiente(mundo());
  const { origen, preguntas: paraCuantas } = examenPresentado().duracion;
  assert.deepEqual({ origen, preguntas: paraCuantas }, { origen: 'ia', preguntas });
});

// --- TARE-2.6: las preguntas no pasan por la revisión del material -----------------------------------------------

Then('se le presenta el examen sin que nadie haya aprobado sus preguntas', async () => {
  await empezarSiPendiente(mundo());
  assert.ok(examenPresentado().preguntas.length > 0);
});

Then(
  'ninguna de sus preguntas está en contenido\\/{word}.json ni en contenido\\/borradores\\/{word}.json',
  async (aprobado: string, borrador: string) => {
    const actual = mundo();
    assert.deepEqual([aprobado, borrador], [actual.dominio, actual.dominio]);
    await empezarSiPendiente(actual);
    const guardado = JSON.stringify([aprobadoEnDisco(actual), borradorEnDisco(actual)]);
    examenPresentado().preguntas.forEach((pregunta) => {
      assert.ok(!guardado.includes(pregunta.enunciado), `«${pregunta.enunciado}» está en el contenido`);
    });
  },
);

Then('la revisión del material de {texto} no enseña ninguna de sus preguntas', async (dominio: string) => {
  const actual = mundo();
  await empezarSiPendiente(actual);
  const revision = JSON.stringify(aceptado(actual.aplicacion().abrirRevision({ dominio })));
  examenPresentado().preguntas.forEach((pregunta) => {
    assert.ok(!revision.includes(pregunta.enunciado), `La revisión enseña «${pregunta.enunciado}»`);
  });
});
