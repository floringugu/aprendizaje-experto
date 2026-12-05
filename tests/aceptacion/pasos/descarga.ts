import assert from 'node:assert/strict';
import { Given, When } from '@cucumber/cucumber';
import type { ItemContenido } from '../../../src/aplicacion/comun/contenido.ts';
import { criterioPorDefecto, ejemploPorDefecto } from '../soporte/contenido.ts';
import { pedirDescarga } from '../soporte/descarga-en-curso.ts';
import type { FormaDeDescarga } from '../soporte/descarga.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { OpcionesYCorrecta, PiezaQueCita } from '../soporte/tipos-de-descarga.ts';
import { fuenteDeLosApuntes } from '../soporte/escenario-material.ts';
import type { Fuente } from '../../../src/aplicacion/comun/contenido.ts';

// Pasos de la descarga de lo aprobado de un dominio, para leer y para Anki (MATE-9). Los «Dado» cambian el
// contenido aprobado del escenario; la aplicación lo lee de `externos.ficheros` al descargar.

const CABECERA_SVG = '<svg xmlns="http://www.w3.org/2000/svg">';

function diagramaDe(nombre: string): string {
  return `${CABECERA_SVG}<title>Diagrama de ${nombre}</title></svg>`;
}

/** Pasos que se distinguen de los de otros ejemplos: «Paso 1 de E1», «Paso 2 de E1»… */
function pasosDe(ejemplo: string): string[] {
  return [1, 2, 3].map((numero) => `Paso ${String(numero)} de ${ejemplo}`);
}

const NUMERO_CON_UNIDAD = /^(\d+(?:,\d+)?)(?: (.+))?$/;

// --- El diagnóstico de la persona ----------------------------------------------------------------

Given('que la persona ha terminado el diagnóstico del dominio {texto}', (dominio: string) => {
  mundo().dominio = dominio;
  mundo().diagnosticoPrevio = true;
});

Given('que la persona no ha empezado el diagnóstico del dominio {texto}', (dominio: string) => {
  mundo().dominio = dominio;
  mundo().diagnosticoPrevio = false;
});

Given('que la persona no ha terminado el diagnóstico del dominio {texto}', (dominio: string) => {
  const actual = mundo();
  actual.dominio = dominio;
  actual.diagnosticoPrevio = false;
  actual.preparar(() => {
    aceptado(actual.aplicacion().abrirDominio({ dominio }));
  });
});

// --- Lo aprobado del dominio ---------------------------------------------------------------------

Given('que contenido\\/ficticio.json tiene aprobados los objetivos O1 y O2, en ese orden', () => {
  mundo().contenido().fijarObjetivos(['O1', 'O2']);
});

Given(
  'que O1 tiene la instrucción {texto} con un diagrama, el ejemplo resuelto E1 con un diagrama, el ítem I1 y el ítem I2',
  (instruccion: string) => {
    const contenido = mundo().contenido();
    contenido.cambiarObjetivo('O1', { instruccion, diagrama: diagramaDe('O1') });
    contenido.fijarEjemplo('O1', { ...ejemploPorDefecto('E1', pasosDe('E1')), diagrama: diagramaDe('E1') });
    contenido.agregarItem({ id: 'I1', objetivo: 'O1' });
    contenido.agregarItem({ id: 'I2', objetivo: 'O1' });
  },
);

Given('que O2 tiene la instrucción {texto}, el ejemplo resuelto E2 y el ítem I3', (instruccion: string) => {
  const contenido = mundo().contenido();
  contenido.cambiarObjetivo('O2', { instruccion });
  contenido.fijarEjemplo('O2', ejemploPorDefecto('E2', pasosDe('E2')));
  contenido.agregarItem({ id: 'I3', objetivo: 'O2', tipo: 'problema' });
});

Given(
  'que {item} tiene el enunciado {texto}, las opciones {opciones_y_correcta}',
  (id: string, enunciado: string, { opciones, correcta }: OpcionesYCorrecta) => {
    mundo().contenido().cambiarItem(id, { enunciado, respuesta: { opciones, correcta } });
  },
);

Given(
  'que {item} tiene el enunciado {texto} y las respuestas aceptadas {textos}',
  (id: string, enunciado: string, aceptadas: string[]) => {
    mundo().contenido().cambiarItem(id, { enunciado, respuesta: { aceptadas } });
  },
);

Given(
  'que {item} tiene el enunciado {texto} y la respuesta numérica {texto}',
  (id: string, enunciado: string, numero: string) => {
    const [, valor = '', unidad] = NUMERO_CON_UNIDAD.exec(numero) ?? [];
    const unidades = unidad === undefined ? undefined : [unidad];
    mundo()
      .contenido()
      .cambiarItem(id, {
        enunciado,
        respuesta: { valor: Number(valor.replace(',', '.')), ...(unidades && { unidades }) },
      });
  },
);

Given(
  'que el feedback de I1 es {texto}, el de I2 {texto} y el de I3 {texto}',
  (primero: string, segundo: string, tercero: string) => {
    const contenido = mundo().contenido();
    contenido.cambiarItem('I1', { feedback: primero });
    contenido.cambiarItem('I2', { feedback: segundo });
    contenido.cambiarItem('I3', { feedback: tercero });
  },
);

Given('que contenido\\/ficticio.json tiene las tareas T1 y T2, cada una con su rúbrica', () => {
  const contenido = mundo().contenido();
  contenido.fijarTareas(['T1', 'T2']);
  ['T1', 'T2'].forEach((tarea) => {
    contenido.fijarRubrica(tarea, [criterioPorDefecto(`Planteamiento de ${tarea}`)]);
  });
});

// --- Variantes de MATE-9 -------------------------------------------------------------------------

function citar(pieza: PiezaQueCita, fuente: Fuente): void {
  const contenido = mundo().contenido();
  const cita: Readonly<Record<PiezaQueCita, () => void>> = {
    instruccion: () => {
      contenido.cambiarObjetivo('O1', { fuente });
    },
    ejemplo: () => {
      contenido.cambiarEjemplo('E1', { fuente });
    },
    item: () => {
      contenido.cambiarItem('I1', { fuente });
    },
    tarea: () => {
      contenido.cambiarTarea('T1', { fuente });
    },
  };
  cita[pieza]();
}

Given('que {pieza_que_cita} cita {fuente}', citar);

Given('que {item} cita {fuente}', (id: string, fuente: Fuente) => {
  mundo().contenido().cambiarItem(id, { fuente });
});

Given('que I2 está escrito a mano y no tiene fuente', () => {
  // I1 sí cita su fuente, para que lo que se comprueba de I2 no sea cierto de todas las piezas.
  const contenido = mundo().contenido();
  contenido.cambiarItem('I1', { fuente: fuenteDeLosApuntes('Una frase de los apuntes.') });
  assert.equal(contenido.item('I2').fuente, undefined, 'I2 ya tiene fuente');
});

Given('que el enunciado de I1 tiene un tabulador y un salto de línea', () => {
  const contenido = mundo().contenido();
  const enunciado: ItemContenido['enunciado'] = `${contenido.item('I1').enunciado}\tElige una opción\ny justifica tu elección`;
  contenido.cambiarItem('I1', { enunciado });
});

Given('que contenido\\/ficticio.json tiene también el ítem I4 de O1, aprobado y reservado', () => {
  mundo()
    .contenido()
    .agregarItem({
      id: 'I4',
      objetivo: 'O1',
      reservado: true,
      respuesta: { aceptadas: ['respuesta reservada'] },
    });
});

Given('que I1 está marcado para el diagnóstico', () => {
  mundo().contenido().cambiarItem('I1', { diagnostico: true });
});

// --- Lo que hace la persona ----------------------------------------------------------------------

function descargar(dominio: string, forma: FormaDeDescarga): void {
  const { resultado } = pedirDescarga(dominio, forma);
  assert.ok(resultado.ok, resultado.ok ? '' : `La aplicación rechazó la descarga: ${resultado.motivo}`);
}

When('la persona descarga {texto} {forma_de_descarga}', descargar);

When('intenta descargar {texto} {forma_de_descarga}', (dominio: string, forma: FormaDeDescarga) => {
  pedirDescarga(dominio, forma);
});
