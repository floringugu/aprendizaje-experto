import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Mitad, ResultadoDelExperimento } from '../../../src/aplicacion/experimento.ts';
import type { ItemPresentado } from '../../../src/aplicacion/sesiones.ts';
import { ejecutarBucleSemanal, progresoDe } from '../soporte/acciones.ts';
import { comoPalabra, repetirLaHistoria } from '../soporte/calibracion.ts';
import { presente } from '../soporte/comprobar.ts';
import { respuestaPara } from '../soporte/contenido.ts';
import {
  OBJETIVO,
  avanzarHasta,
  confianzaEnLaPrueba,
  irAlDia,
  itemsPorExperimento,
  pedirEtapa,
  plan,
  seccion,
  seccionAbierta,
} from '../soporte/experimento.ts';
import type { Pantalla } from '../soporte/experimento.ts';
import { cuentaDeTarjetas, estadoDeLaEtiqueta, pilaDe, textosDelResultado } from '../soporte/experimento-resultado.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { iniciarSesionDePractica, itemsDe } from '../soporte/sesion.ts';
import type { AciertosDeTotal, CuentaDeEtiqueta } from '../soporte/tipos-de-tarjetas.ts';

// Pasos de CALI-11 (el resultado del experimento: pilas, confianza, tiempos y textos) y CALI-12 (que sus intentos no
// cuentan para nada más). Los «Dado» anotan en el plan lo que ocurrió y los «Cuando» llevan el experimento hasta su
// última etapa con `avanzarHasta`; los «Entonces» miran el resultado que devolvió la aplicación.

const PANTALLAS: Readonly<Record<string, Pantalla>> = { Hoy: 'hoy', Ajustes: 'ajustes' };
const PERSONAS = [0, 1];
const CLAVES_DEL_ITEM_PRESENTADO = ['id', 'enunciado', 'opciones', 'entrada', 'objetivo', 'categoria', 'acciones'];
const PUNTOS_DEL_AVISO = /(\d+(?:,\d+)?) puntos/;
/** Lo que enseña el resultado y que no puede salir en ningún paso del bucle semanal (CALI-11.8). */
const PILAS_DEL_RESULTADO = /releídas|recuperadas/;

/** Los ítems que la sesión de práctica presentó a la persona (CALI-12.6). */
const presentadosEnLaPractica = new WeakMap<Mundo, readonly ItemPresentado[]>();

function resultado(): ResultadoDelExperimento {
  return presente(plan(mundo()).resultado, 'el resultado del experimento');
}

function pantallaDe(nombre: string): Pantalla {
  return presente(PANTALLAS[nombre], `la pantalla «${nombre}»`);
}

// --- CALI-11: lo que la persona hizo en el experimento -------------------------------------------------------

function acertar(mitad: Mitad, cuenta: { aciertos: number; total: number }): void {
  assert.equal(cuenta.total, itemsPorExperimento(mundo()) / 2, `Los ítems de la mitad ${mitad}`);
  plan(mundo()).aciertos[mitad] = cuenta.aciertos;
}

Given(
  'que la persona acertó {aciertos_de_total} ítems de la mitad releída y {aciertos_de_total} de la mitad recuperada',
  (releida: AciertosDeTotal, recuperada: AciertosDeTotal) => {
    acertar('releida', releida);
    acertar('recuperada', recuperada);
  },
);

function acertarConConfianza(mitad: Mitad, cuenta: { aciertos: number; total: number; confianza: number }): void {
  acertar(mitad, cuenta);
  plan(mundo()).confianza[mitad] = cuenta.confianza;
}

Given(
  'que la persona acertó {int} de {int} ítems releídos con una confianza media del {int} % en la prueba',
  (aciertos: number, total: number, confianza: number) => {
    acertarConConfianza('releida', { aciertos, total, confianza });
  },
);

Given(
  'que acertó {int} de {int} ítems recuperados con una confianza media del {int} % en la prueba',
  (aciertos: number, total: number, confianza: number) => {
    acertarConConfianza('recuperada', { aciertos, total, confianza });
  },
);

Given(
  'que el estudio de la mitad releída duró {int} s y el de la recuperada, {int} s',
  (releida: number, recuperada: number) => {
    Object.assign(plan(mundo()).segundosDeEstudio, { releida, recuperada });
  },
);

Given('que la prueba se hizo a los {int} días del estudio', (dias: number) => {
  plan(mundo()).diasHastaLaPrueba = dias;
});

Given('que la persona ha respondido {aciertos_de_total} ítems de la prueba', (cuenta: AciertosDeTotal) => {
  assert.equal(cuenta.total, itemsPorExperimento(mundo()), 'Los ítems de la prueba');
  plan(mundo()).respondidosEnLaPrueba = cuenta.aciertos;
  pedirEtapa(mundo(), 'terminado');
});

Given('que la persona terminó la prueba el {fecha}', (fecha: string) => {
  plan(mundo()).fechaDeLaPrueba = fecha;
  pedirEtapa(mundo(), 'terminado');
});

Given(
  'que el ítem {item} de {objetivo} tiene una tarjeta {texto} en el resultado',
  (item: string, objetivo: string, etiqueta: string) => {
    assert.equal(objetivo, OBJETIVO, 'El experimento es del objetivo O2');
    const datos = plan(mundo());
    datos.lugares.set(item, 'cualquiera');
    if (estadoDeLaEtiqueta(etiqueta) === 'fallada_en_la_prueba') {
      datos.fallan.add(item);
    }
    pedirEtapa(mundo(), 'terminado');
  },
);

Given('que el experimento se hizo con {int} ítems de {objetivo}', (items: number, objetivo: string) => {
  assert.deepEqual([items, objetivo], [itemsPorExperimento(mundo()), OBJETIVO], 'El experimento no es ese');
});

// --- CALI-11: el resultado --------------------------------------------------------------------------------------

When('responde el último ítem de la prueba', () => {
  avanzarHasta(mundo(), 'terminado');
});

When('abre la pantalla {texto} el {fecha} y se ejecuta el bucle semanal', (nombre: string, fecha: string) => {
  const actual = mundo();
  avanzarHasta(actual, 'terminado');
  irAlDia(actual, fecha);
  plan(actual).pantalla = pantallaDe(nombre);
  ejecutarBucleSemanal(actual);
});

Then(
  'el resultado muestra la pila «releídas» con {texto} y la pila «recuperadas» con {texto}',
  (releidas: string, recuperadas: string) => {
    const vista = resultado();
    assert.deepEqual(
      [pilaDe(vista, 'releídas').recuento, pilaDe(vista, 'recuperadas').recuento],
      [releidas, recuperadas],
    );
  },
);

Then('cada pila tiene {int} tarjetas, una por ítem', (total: number) => {
  const vista = resultado();
  assert.equal(vista.pilas.length, 2, 'El resultado no tiene dos pilas');
  for (const pila of vista.pilas) {
    const delExperimento = plan(mundo()).items.filter((candidato) => candidato.mitad === pila.mitad);
    assert.equal(pila.tarjetas.length, total, `Tarjetas de «${pila.titulo}»`);
    assert.deepEqual(
      pila.tarjetas.map((tarjeta) => tarjeta.item).sort(),
      delExperimento.map((candidato) => candidato.item).sort(),
      `Las tarjetas de «${pila.titulo}» no son una por ítem de la mitad`,
    );
  }
});

Then(
  'en «releídas» hay {int} tarjetas «acertada» y {cuenta_de_etiqueta}; en «recuperadas», {numeros}',
  (acertadas: number, falladas: CuentaDeEtiqueta, recuperadas: number[]) => {
    const vista = resultado();
    assert.equal(estadoDeLaEtiqueta(falladas.etiqueta), 'fallada_en_la_prueba');
    assert.deepEqual(cuentaDeTarjetas(pilaDe(vista, 'releídas')), [acertadas, falladas.cantidad]);
    assert.deepEqual(cuentaDeTarjetas(pilaDe(vista, 'recuperadas')), recuperadas);
  },
);

Then(
  'la pila {texto} muestra la confianza media del {int} % y la frase {texto}',
  (titulo: string, confianza: number, frase: string) => {
    const pila = pilaDe(resultado(), titulo);
    assert.deepEqual([pila.confianzaMedia, pila.frase], [confianza, frase]);
  },
);

Then('el resultado muestra {textos}', (textos: string[]) => {
  const mostrados = textosDelResultado(resultado());
  assert.deepEqual(
    textos.filter((texto) => !mostrados.has(texto)),
    [],
  );
});

// Un texto suelto, como «Prueba a los 7 días del estudio», que la expresión `{texto}` no distinguiría de otro.
Then(/^«(Prueba a los \d+ días del estudio)»$/, (plazo: string) => {
  assert.ok(textosDelResultado(resultado()).has(plazo), `El resultado no muestra «${plazo}»`);
});

Then('el número de puntos sale de dividir {int} entre los ítems por mitad configurados', (total: number) => {
  const actual = mundo();
  const puntos = total / (itemsPorExperimento(actual) / 2);
  const dicho = PUNTOS_DEL_AVISO.exec(resultado().aviso)?.[1];
  assert.equal(Number(presente(dicho, 'los puntos del aviso').replace(',', '.')), puntos);
});

Then('ningún texto del resultado contiene {textos} ni {texto}', (palabras: string[], ultima: string) => {
  const vetadas = [...palabras, ultima].map(comoPalabra);
  const textos = [...textosDelResultado(resultado())];
  assert.notEqual(textos.length, 0, 'El resultado no enseña ningún texto');
  assert.deepEqual(
    textos.filter((texto) => vetadas.some((palabra) => palabra.test(texto))),
    [],
  );
});

Then('las pilas se llaman {textos}', (titulos: string[]) => {
  assert.deepEqual(
    resultado().pilas.map((pila) => pila.titulo),
    titulos,
  );
});

Then('no ve ningún resultado', () => {
  assert.equal(seccionAbierta(mundo()).resultado, undefined, 'Se enseña un resultado sin los 20 ítems respondidos');
});

Then('{texto} muestra el mismo resultado', (nombre: string) => {
  const actual = mundo();
  assert.deepEqual(seccion(actual, pantallaDe(nombre)).resultado, resultado());
});

Then('ningún paso del bucle semanal lo muestra', () => {
  const vista = resultado();
  const bucle = JSON.stringify(mundo().bucle.resultado);
  assert.notEqual(bucle, undefined, 'No se ejecutó el bucle semanal');
  const delResultado = [vista.plazo, vista.tiempoDeEstudio, vista.aviso, vista.alcance];
  assert.deepEqual(
    delResultado.filter((texto) => bucle.includes(texto)),
    [],
    'El bucle semanal enseña un texto del resultado',
  );
  assert.doesNotMatch(bucle, PILAS_DEL_RESULTADO, 'El bucle semanal enseña una pila del resultado');
});

// --- CALI-11.9: abrir una tarjeta del resultado ------------------------------------------------------------------

Then('ve el enunciado de {item}, su respuesta correcta y la confianza que declaró en la prueba', (item: string) => {
  const actual = mundo();
  const abierta = presente(actual.ultimoResultado, 'el resultado de abrir la tarjeta');
  assert.ok(abierta.ok, 'La aplicación no deja abrir la tarjeta');
  const contenido = actual.contenido().item(item);
  assert.deepEqual(abierta.valor, {
    item,
    enunciado: contenido.enunciado,
    respuestaCorrecta: respuestaPara(contenido, true),
    confianza: confianzaEnLaPrueba(actual, item),
  });
});

// --- CALI-12.1 y CALI-12.4: hacer el experimento no cambia el progreso -------------------------------------------

// Las dos historias van antes de preparar los ítems del experimento: el experimento necesita 20 ítems de O2 sin
// ningún intento. Solo la persona habitual (la 0) hace el experimento; el soporte no usa a ninguna otra.
Given('una hizo un experimento en {objetivo}, con su estudio y su prueba, y la otra no', (objetivo: string) => {
  assert.equal(objetivo, OBJETIVO, 'El experimento es del objetivo O2');
  const actual = mundo();
  actual.preparar(() => {
    PERSONAS.forEach((persona) => {
      repetirLaHistoria(actual, persona, actual.confianza);
    });
    plan(actual).noReservados = actual.contenido().itemsDe(objetivo).length + itemsPorExperimento(actual);
    avanzarHasta(actual, 'terminado');
  });
});

Given(
  'que {item} estuvo en un experimento terminado, donde declaró una confianza del {int} % en la prueba',
  (item: string, confianza: number) => {
    const datos = plan(mundo());
    datos.confianzaPorItem.set(item, confianza);
    datos.lugares.set(item, 'cualquiera');
    pedirEtapa(mundo(), 'terminado');
  },
);

// --- CALI-12.6: al terminar o cancelar el experimento, los ítems vuelven a la práctica normal ------------------

Given('que el experimento de {objetivo} terminó con la prueba respondida', (objetivo: string) => {
  assert.equal(objetivo, OBJETIVO, 'El experimento es del objetivo O2');
  pedirEtapa(mundo(), 'terminado');
});

Given('que el experimento de {objetivo} se canceló antes de la prueba', (objetivo: string) => {
  assert.equal(objetivo, OBJETIVO, 'El experimento es del objetivo O2');
  plan(mundo()).cancelar = true;
  pedirEtapa(mundo(), 'estudiado');
});

When('la aplicación prepara una sesión de práctica de {objetivo}', (objetivo: string) => {
  const actual = mundo();
  const sesion = iniciarSesionDePractica(actual, { objetivo });
  plan(actual).presentados = itemsDe(sesion).map((item) => item.id);
});

Then('los ítems del experimento pueden presentarse como cualquier ítem sin ningún intento', () => {
  const actual = mundo();
  const { items } = plan(actual);
  assert.notEqual(items.length, 0, 'El experimento no tenía ítems');
  presentadosEnLaPractica.set(
    actual,
    items.map(({ item }) =>
      aceptado(actual.aplicacion().presentarItem({ dominio: actual.dominio, item, contexto: 'practica' })),
    ),
  );
  assert.ok(progresoDe(actual, OBJETIVO).itemsSinIntento >= items.length, 'Los ítems del experimento tienen intentos');
});

Then('se presentan sin su respuesta', () => {
  const actual = mundo();
  const presentados = presente(presentadosEnLaPractica.get(actual), 'los ítems del experimento presentados');
  for (const presentado of presentados) {
    const item = actual.contenido().item(presentado.id);
    assert.deepEqual(
      Object.keys(presentado).filter((clave) => !CLAVES_DEL_ITEM_PRESENTADO.includes(clave)),
      [],
      `${presentado.id} se presenta con datos de más`,
    );
    assert.ok(!JSON.stringify(presentado).includes(item.feedback), `${presentado.id} se presenta con su feedback`);
    assert.deepEqual(presentado.acciones, ['responder'], `${presentado.id} no se presenta para responderlo`);
  }
});
