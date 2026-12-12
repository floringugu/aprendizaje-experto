import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ItemDelExperimento } from '../../../src/aplicacion/cali/experimento.ts';
import { dominarObjetivo, ejecutarBucleSemanal } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { filasDelDominio } from '../soporte/csv.ts';
import {
  OBJETIVO,
  abrirEnLaApp,
  avanzarHasta,
  diaDeLaPrueba,
  irAlDia,
  pantallaDe,
  pedirEtapa,
  plan,
  seccion,
  seccionAbierta,
} from '../soporte/experimento.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { textosDeLosParametros } from '../soporte/planificador-parametros.ts';
import { iniciarSesionDePractica } from '../soporte/sesion.ts';

// Pasos de CALI-7 (el experimento es opcional y se ofrece solo en «Ajustes» de la app del móvil) y de CALI-8 (qué
// ítems entran en él); el reparto entre las dos mitades está en `experimento-reparto.ts`. Lo que devuelve `empezarExperimento`
// se guarda en `plan.repartos`, y los «Entonces» leen el último. El soporte solo prepara el experimento de O2.

const ITEMS_POR_OBJETIVO = 3;
const ITEMS_PARA_LA_SESION = 5;
const MIRADAS = ['«Hoy»', 'la sesión de práctica', 'el bucle semanal'];
const ACCIONES_PERMITIDAS = ['estudiar', 'hacer_la_prueba', 'cancelar'];
const CLAVES_DE_LA_OPCION = ['titulo', 'texto', 'objetivos'];
const CLAVES_EN_CURSO = ['objetivo', 'aviso', 'acciones', 'itemsDeLaPrueba'];
const CSV_CONSERVADOS = ['respuestas.csv', 'experimentos.csv'];

/** Lo último que devolvió `empezarExperimento`; falla el paso si no hubo ninguno. */
function ultimoReparto(actual: Mundo): readonly ItemDelExperimento[] {
  return presente(plan(actual).repartos.at(-1), 'los ítems del experimento');
}

/** La persona pide empezar el experimento en el objetivo, con la semilla 1, y se guarda lo que contestó la aplicación. */
function empezarEn(objetivo: string): void {
  const actual = mundo();
  avanzarHasta(actual, 'preparado');
  const respuesta = actual.aplicacion().empezarExperimento({ dominio: actual.dominio, objetivo, semilla: 1 });
  actual.ultimoResultado = respuesta;
  if (respuesta.ok) {
    plan(actual).repartos.push(respuesta.valor);
  }
}

function opcionDeAjustes(actual: Mundo): NonNullable<ReturnType<typeof seccion>['opcion']> {
  return presente(seccion(actual, 'ajustes').opcion, 'la opción de empezar el experimento');
}

// CALI-7

Given('que la persona nunca ha empezado el experimento', () => {
  // Con ítems de sobra para que la sesión de práctica de 7.1 tenga algo que presentar.
  mundo().contenido().asegurarItemsPorObjetivo(ITEMS_PARA_LA_SESION);
});

function mirarHoyPracticarYEjecutarElBucle(): void {
  const actual = mundo();
  const datos = plan(actual);
  datos.vistas.push(abrirEnLaApp(actual, 'hoy'), iniciarSesionDePractica(actual));
  ejecutarBucleSemanal(actual);
  datos.vistas.push(actual.bucle.resultado);
}

// El texto sin «en la app del móvil» sigue en `planificador.feature`; el experimento es solo de la app (PANT-1.3).
When(
  'abre la pantalla «Hoy», hace una sesión de práctica y se ejecuta el bucle semanal',
  mirarHoyPracticarYEjecutarElBucle,
);

When(
  'en la app del móvil abre la pantalla «Hoy», hace una sesión de práctica y se ejecuta el bucle semanal',
  mirarHoyPracticarYEjecutarElBucle,
);

When('abre la pantalla {texto} de la app del móvil', (nombre: string) => {
  const actual = mundo();
  abrirEnLaApp(actual, pantallaDe(nombre));
});

Then('ni «Hoy», ni la sesión de práctica, ni ningún paso del bucle semanal mencionan el experimento', () => {
  const actual = mundo();
  const vistas = plan(actual).vistas;
  assert.equal(vistas.length, MIRADAS.length, 'Faltan pantallas por mirar');
  vistas.forEach((vista, posicion) => {
    assert.doesNotMatch(JSON.stringify(vista), /experimento/i, `${MIRADAS[posicion] ?? ''} menciona el experimento`);
  });
  assert.deepEqual(Object.keys(seccion(actual, 'hoy')), [], '«Hoy» enseña algo del experimento');
});

Then('ve la opción {texto}', (titulo: string) => {
  const opcion = presente(seccionAbierta(mundo()).opcion, 'la opción de empezar el experimento');
  assert.equal(opcion.titulo, titulo);
});

Then('su texto dice {texto}', (texto: string) => {
  const opcion = presente(seccionAbierta(mundo()).opcion, 'la opción de empezar el experimento');
  assert.equal(opcion.texto, texto);
});

Given('que hay un experimento en curso en O2 cuyo estudio terminó el {fecha}', (fecha: string) => {
  plan(mundo()).fecha = fecha;
  pedirEtapa(mundo(), 'estudiado');
});

Given('que hay un experimento en curso en O2 cuyo estudio terminó', () => {
  pedirEtapa(mundo(), 'estudiado');
});

Then('ve {texto}', (aviso: string) => {
  const actual = mundo();
  // Un escenario de PLAN-9 mira la sección de parámetros de «Ajustes», no la del experimento.
  if (actual.planificador.viendoParametros) {
    const enAjustes = textosDeLosParametros(actual);
    assert.ok(enAjustes.includes(aviso), `«Ajustes» no enseña «${aviso}», sino: ${enAjustes.join(' | ')}`);
    return;
  }
  const enCurso = presente(seccionAbierta(actual).enCurso, 'el experimento en curso');
  assert.equal(enCurso.aviso, aviso);
});

Then('no ve ninguna opción para empezar otro experimento', () => {
  assert.equal(seccionAbierta(mundo()).opcion, undefined, 'Con un experimento en curso se ofrece empezar otro');
});

When('la persona lo cancela desde «Ajustes» de la app del móvil', () => {
  const actual = mundo();
  actual.listo();
  abrirEnLaApp(actual, 'ajustes');
  plan(actual).filasAntes = Object.fromEntries(
    CSV_CONSERVADOS.map((fichero) => [fichero, filasDelDominio(actual, fichero).length]),
  );
  aceptado(actual.aplicacion().cancelarExperimento({ dominio: actual.dominio }));
});

Then('el experimento deja de estar en curso y no tiene prueba ni resultado', () => {
  const actual = mundo();
  const ajustes = seccion(actual, 'ajustes');
  assert.equal(ajustes.enCurso, undefined, 'El experimento sigue en curso');
  assert.equal(ajustes.resultado, undefined, 'Hay un resultado del experimento cancelado');
  // El día en que la prueba estaría disponible, tampoco se puede hacer.
  irAlDia(actual, diaDeLaPrueba(actual));
  assert.equal(actual.aplicacion().iniciarPrueba({ dominio: actual.dominio }).ok, false, 'Se puede hacer la prueba');
});

Then('respuestas.csv y experimentos.csv conservan todas sus filas', () => {
  const actual = mundo();
  const antes = plan(actual).filasAntes;
  CSV_CONSERVADOS.forEach((fichero) => {
    assert.ok((antes[fichero] ?? 0) > 0, `${fichero} no tenía ninguna fila antes de cancelar`);
    assert.equal(filasDelDominio(actual, fichero).length, antes[fichero], `${fichero} ha cambiado de filas`);
  });
});

Then('la persona puede empezar otro experimento', () => {
  assert.ok(opcionDeAjustes(mundo()).objetivos.includes(OBJETIVO), `No se puede elegir ${OBJETIVO}`);
});

// CALI-8: los ítems que entran

Given(
  'que {objetivo} está dominado y que {objetivo} y {objetivo} no lo están',
  (dominado: string, noDominado: string, otro: string) => {
    assert.ok(![noDominado, otro].includes(dominado), `${dominado} no puede ser a la vez dominado y no dominado`);
    const actual = mundo();
    actual.preparar(() => {
      actual.contenido().asegurarItemsPorObjetivo(ITEMS_POR_OBJETIVO);
      dominarObjetivo(actual, dominado);
    });
    pedirEtapa(actual, 'preparado');
  },
);

When('en la app del móvil la persona empieza el experimento', () => {
  // Abrir «Ajustes» lee su sección y falla si no se puede abrir; los «Entonces» leen sus objetivos.
  abrirEnLaApp(mundo(), 'ajustes');
});

Then('puede elegir entre {objetivo} y {objetivo}', (primero: string, segundo: string) => {
  assert.deepEqual([...opcionDeAjustes(mundo()).objetivos].sort(), [primero, segundo].sort());
});

Then('no puede elegir {objetivo}', (objetivo: string) => {
  assert.ok(!opcionDeAjustes(mundo()).objetivos.includes(objetivo), `Se puede elegir ${objetivo}`);
});

Given('que O2 tiene {int} ítems no reservados y {int} reservados', (noReservados: number, reservados: number) => {
  Object.assign(plan(mundo()), { noReservados, reservados });
  pedirEtapa(mundo(), 'preparado');
});

Given('que la persona ha respondido {int} de los no reservados', (respondidos: number) => {
  plan(mundo()).respondidos = respondidos;
  pedirEtapa(mundo(), 'preparado');
});

Given('que O2 tiene {int} ítems no reservados sin ningún intento', (sinIntento: number) => {
  plan(mundo()).noReservados = sinIntento;
  pedirEtapa(mundo(), 'preparado');
});

When('en la app del móvil la persona empieza el experimento en {objetivo}', empezarEn);

When('en la app del móvil la persona empieza otro experimento en {objetivo}', empezarEn);

Then(
  'los {int} ítems del experimento son {int} de los {int} ítems no reservados de O2 sin ningún intento',
  (cuantos: number, _de: number, candidatos: number) => {
    const actual = mundo();
    const sinIntento = actual
      .contenido()
      .itemsDe(OBJETIVO)
      .filter((item) => !actual.intentos.has(item.id))
      .map((item) => item.id);
    assert.equal(sinIntento.length, candidatos, `Los ítems sin intento de O2 no son ${String(candidatos)}`);
    const elegidos = ultimoReparto(actual).map((item) => item.item);
    assert.equal(elegidos.length, cuantos);
    assert.equal(new Set(elegidos).size, cuantos, 'Hay ítems repetidos');
    elegidos.forEach((id) => {
      assert.ok(sinIntento.includes(id), `${id} no es un ítem no reservado sin ningún intento`);
    });
  },
);

Then('ninguno es reservado', () => {
  const reservados = mundo().contenido().reservados(OBJETIVO);
  ultimoReparto(mundo()).forEach(({ item }) => {
    assert.ok(!reservados.some((reservado) => reservado.id === item), `${item} es reservado`);
  });
});

Then('el experimento no empieza y ve {texto}', (motivo: string) => {
  const respuesta = presente(mundo().ultimoResultado, 'ninguna respuesta a empezar el experimento');
  if (respuesta.ok) {
    assert.fail('El experimento empezó');
  }
  assert.equal(respuesta.motivo, motivo);
});

Then('el experimento empieza con {int} ítems', (cuantos: number) => {
  const respuesta = presente(mundo().ultimoResultado, 'ninguna respuesta a empezar el experimento');
  assert.ok(respuesta.ok, 'El experimento no empezó');
  assert.equal(ultimoReparto(mundo()).length, cuantos);
});

Then('no tiene ninguna opción para elegir ítems, quitar ítems ni pasar un ítem de una mitad a la otra', () => {
  const ajustes = seccion(mundo(), 'ajustes');
  const enCurso = presente(ajustes.enCurso, 'el experimento en curso');
  const sobran = (claves: readonly string[], permitidas: readonly string[]): string[] =>
    claves.filter((clave) => !permitidas.includes(clave));
  assert.deepEqual(sobran(enCurso.acciones, ACCIONES_PERMITIDAS), [], 'La persona puede hacer algo más');
  assert.deepEqual(sobran(Object.keys(enCurso), CLAVES_EN_CURSO), [], 'El experimento en curso trae datos de más');
  assert.deepEqual(sobran(Object.keys(ajustes.opcion ?? {}), CLAVES_DE_LA_OPCION), [], 'La opción trae datos de más');
});
