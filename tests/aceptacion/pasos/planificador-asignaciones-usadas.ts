import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import type { ParametroAjustable } from '../../../src/aplicacion/comun/puertos.ts';
import type { NombreDePantalla } from '../../../src/aplicacion/pant/pantallas.ts';
import {
  dominarObjetivo,
  fallarRepaso,
  fallosParaPerderElDominio,
  progresoDe,
  siguienteRepaso,
} from '../soporte/acciones.ts';
import { asignacionesDe, esperarEnLaExportacion } from '../soporte/asignaciones.ts';
import { esperarCasiIgual, presente } from '../soporte/comprobar.ts';
import { esperarIntervalo } from '../soporte/intervalos-de-problemas.ts';
import { conAridad } from '../soporte/aridad.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { modeloDePantalla } from '../soporte/pantalla-abierta.ts';
import { parametroDeHorizonte } from '../soporte/parametros-ajustables.ts';
import {
  MENCION_DEL_AJUSTE,
  estadoDeUnParametro,
  fijarSalto,
  fijarValorActual,
  forzarValor,
  moverValorActual,
  seccionDeParametros,
} from '../soporte/planificador-parametros.ts';
import { practicarPorPrimeraVez } from '../soporte/pruebas-de-retencion.ts';
import { hastaMinutos } from '../soporte/reloj.ts';
import { elegirHorizonteDelDominio } from '../soporte/valores-de-la-persona.ts';

// Pasos de PLAN-6 sobre lo que ya tiene asignado un objetivo: lo que ve la persona (PLAN-6.6), que lo conserva (PLAN-6.7), que
// lo usa en lugar del valor actual (PLAN-6.8) y que al cambiar de horizonte recibe una fracción nueva (PLAN-6.9).

/** Las pantallas de estudio: donde la persona practica y ve su progreso. */
const PANTALLAS_DE_ESTUDIO: readonly NombreDePantalla[] = ['hoy', 'practica', 'progreso'];

// --- PLAN-6.6: la persona no elige a qué valor le ha tocado cada objetivo --------------------------------

/** Lo que ve la persona en la pantalla, como texto para buscar en él. */
function textoDeLaPantalla(actual: Mundo, nombre: NombreDePantalla): string {
  const dominio = nombre === 'practica' || nombre === 'progreso' ? actual.dominio : undefined;
  return JSON.stringify(modeloDePantalla(actual, { nombre, dominio }));
}

/** Lo que ve la persona al estudiar: la sesión que tiene abierta y las pantallas de estudio. */
function textosDeEstudio(actual: Mundo): readonly string[] {
  return [
    JSON.stringify(presente(actual.sesion, 'la sesión de práctica')),
    ...PANTALLAS_DE_ESTUDIO.map((nombre) => textoDeLaPantalla(actual, nombre)),
  ];
}

function esperarSinAjuste(textos: readonly string[], loQueDiria: string): void {
  for (const texto of textos) {
    assert.ok(!MENCION_DEL_AJUSTE.test(texto), `Una pantalla de estudio ${loQueDiria}: ${texto}`);
  }
}

Then('ninguna pantalla le ofrece elegir ni cambiar los valores de {objetivo}', (objetivo: string) => {
  const actual = mundo();
  const ajustes = JSON.stringify(seccionDeParametros(actual));
  assert.ok(!new RegExp(`\\b${objetivo}\\b`).test(ajustes), `«Ajustes» ofrece los valores de ${objetivo}`);
  esperarSinAjuste(textosDeEstudio(actual), `ofrece cambiar los valores de ${objetivo}`);
});

Then('ninguna pantalla de estudio le dice que {objetivo} tiene valores distintos', (objetivo: string) => {
  esperarSinAjuste(textosDeEstudio(mundo()), `dice que ${objetivo} tiene valores distintos`);
});

Then('la exportación {fichero} sí los contiene \\(INST-{int}\\)', (fichero: string) => {
  const actual = mundo();
  esperarEnLaExportacion(actual, { fichero, objetivo: actual.objetivoEnCurso });
});

// --- PLAN-6.7: se conservan tras moverse el valor actual y tras perder el dominio ---------------------------

/** Al objetivo le toca ese valor de ese parámetro: se fuerza el sorteo y la persona lo practica por primera vez. */
function asignarValor(
  actual: Mundo,
  peticion: { objetivo: string; parametro: ParametroAjustable; valor: number },
): void {
  const { objetivo, parametro, valor } = peticion;
  const contenido = actual.contenido();
  contenido.asegurarProblemas(objetivo, 1);
  const problema = presente(
    contenido.itemsDe(objetivo).find((item) => item.tipo === 'problema'),
    `un problema de ${objetivo}`,
  );
  actual.planificador.problemaDeComprobacion = problema.id;
  forzarValor(actual, { objetivo, parametro, valor });
  practicarPorPrimeraVez(actual, { objetivo });
  esperarCasiIgual(asignacionesDe(actual, { objetivo })[parametro], valor, `${parametro} asignado a ${objetivo}`);
}

Given(
  'que {objetivo} tiene asignada una fracción de {horizonte} de {decimal}',
  (objetivo: string, horizonte: string, valor: number) => {
    const actual = mundo();
    actual.preparar(() => {
      asignarValor(actual, { objetivo, parametro: parametroDeHorizonte(horizonte), valor });
    });
  },
);

Given('que después la fracción actual de la persona sube a {decimal}', (hasta: number) => {
  const actual = mundo();
  actual.preparar(() => {
    moverValorActual(actual, { parametro: 'fraccion_1_semana', hasta });
  });
});

/** Cuántos fallos hacen falta para que el objetivo pierda el dominio, con el umbral de la configuración. */
function fallosParaPerder(actual: Mundo, objetivo: string): number {
  const umbral = parametroNumerico(actual.parametros, 'umbral_dominio');
  return fallosParaPerderElDominio(actual.contenido().itemsDe(objetivo).length, umbral);
}

When('{objetivo} pierde el dominio y lo recupera', (objetivo: string) => {
  const actual = mundo();
  actual.listo();
  fallarRepaso(actual, { objetivo, contexto: 'repaso', cantidad: fallosParaPerder(actual, objetivo) });
  assert.notEqual(progresoDe(actual, objetivo).estado, 'dominado', `${objetivo} sigue dominado tras fallar el repaso`);
  dominarObjetivo(actual, objetivo);
  assert.equal(progresoDe(actual, objetivo).estado, 'dominado', `${objetivo} no recupera el dominio`);
  actual.planificador.ultimaRespuesta = actual.reloj.ahora();
});

Then(
  'la fracción de {horizonte} de {objetivo} sigue siendo {decimal}',
  (horizonte: string, objetivo: string, valor: number) => {
    const parametro = parametroDeHorizonte(horizonte);
    esperarCasiIgual(asignacionesDe(mundo(), { objetivo })[parametro], valor, `${parametro} asignado a ${objetivo}`);
  },
);

/** El problema con el que el escenario mira cuándo toca repasar: el primero del objetivo que se asignó. */
function problemaDeComprobacion(actual: Mundo): string {
  return presente(actual.planificador.problemaDeComprobacion, 'el problema con el que se comprueba el intervalo');
}

Then('su intervalo de repaso de problemas es el {fraccion} de {int} días', (fraccion: number, dias: number) => {
  const actual = mundo();
  esperarIntervalo(actual, {
    dominio: actual.dominio,
    item: problemaDeComprobacion(actual),
    desde: presente(actual.planificador.ultimaRespuesta, 'la última respuesta al problema'),
    fraccion,
    dias,
  });
});

// --- PLAN-6.8: un valor asignado se usa en lugar del actual --------------------------------------------------

Given('que la persona ha elegido el horizonte de {horizonte}', (horizonte: string) => {
  const actual = mundo();
  actual.preparar(() => {
    elegirHorizonteDelDominio(actual, horizonte);
  });
});

Then('no el {instante} que daría la fracción actual de {decimal}', (instante: Date, fraccionActual: number) => {
  const actual = mundo();
  esperarCasiIgual(
    estadoDeUnParametro(actual, 'fraccion_1_semana').actual,
    fraccionActual,
    'fracción actual de 1 semana',
  );
  const repaso = siguienteRepaso(actual, problemaDeComprobacion(actual));
  assert.notEqual(hastaMinutos(repaso), hastaMinutos(instante), 'El repaso cae donde lo pondría la fracción actual');
});

// --- PLAN-6.9: al cambiar de horizonte, el objetivo recibe una fracción del horizonte nuevo -----------------

Given(
  'que {objetivo} tiene asignada una fracción de {horizonte} de {decimal} y ninguna de {horizonte}',
  conAridad(4, (...[objetivo, horizonte, valor, otro]: [string, string, number, string]) => {
    const actual = mundo();
    actual.preparar(() => {
      asignarValor(actual, { objetivo, parametro: parametroDeHorizonte(horizonte), valor });
      const asignada = asignacionesDe(actual, { objetivo })[parametroDeHorizonte(otro)];
      assert.equal(asignada, undefined, `${objetivo} ya tiene una fracción de ${otro}`);
    });
  }),
);

Given(
  'que la fracción de {horizonte} actual de la persona es {decimal} y su salto, {decimal}',
  (horizonte: string, valor: number, salto: number) => {
    const parametro = parametroDeHorizonte(horizonte);
    fijarValorActual(mundo(), { parametro, valor });
    fijarSalto(mundo(), { parametro, salto });
  },
);

When(
  'la persona cambia el horizonte de su dominio a {horizonte} y practica {objetivo}',
  (horizonte: string, objetivo: string) => {
    const actual = mundo();
    actual.listo();
    elegirHorizonteDelDominio(actual, horizonte);
    actual.objetivoEnCurso = objetivo;
    practicarPorPrimeraVez(actual, { objetivo });
  },
);

Then('conserva su fracción de {horizonte} de {decimal}', (horizonte: string, valor: number) => {
  const actual = mundo();
  const parametro = parametroDeHorizonte(horizonte);
  esperarCasiIgual(
    asignacionesDe(actual, { objetivo: actual.objetivoEnCurso })[parametro],
    valor,
    `${parametro} asignado a ${actual.objetivoEnCurso}`,
  );
});
