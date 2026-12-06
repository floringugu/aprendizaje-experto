import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { APARTADO_DEL_AVISO, TEXTO_DEL_AVISO } from '../../../src/aplicacion/pant/aviso.ts';
import type { ModeloDeAjustes, ModeloDeHoy, NombreDePantalla } from '../../../src/aplicacion/pant/pantallas.ts';
import { presente } from '../soporte/comprobar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { movilEmparejado } from '../soporte/pantalla-abierta.ts';

// Pasos de PANT-9: el aviso de que la aplicación no da títulos. «Abrir la aplicación» es la primera petición de un
// móvil ya emparejado a la pantalla de entrada (Hoy); lo que se comprueba es si su modelo lleva el aviso, no cómo se
// pinta. Los pasos que abren una pantalla («abre la pantalla {texto}», «se reinicia el servidor») son los de pantallas.ts.

const PANTALLAS: Readonly<Record<string, NombreDePantalla>> = {
  Hoy: 'hoy',
  'Sesión de práctica': 'practica',
  Ajustes: 'ajustes',
};

/** Pide una pantalla con el móvil emparejado y la guarda como lo último que se abrió. */
function abrir(actual: Mundo, pantalla: NombreDePantalla): void {
  const dispositivo = movilEmparejado(actual);
  const dominio = pantalla === 'practica' ? actual.dominio : undefined;
  actual.pantallas.pantalla = actual.listo().abrirPantalla({ dispositivo, pantalla, dominio });
  aceptado(actual.pantallas.pantalla);
}

function abrirLaAplicacion(): void {
  abrir(mundo(), 'hoy');
}

/** El modelo de la pantalla abierta, que tiene que ser el de `nombre`. */
function pantallaAbierta(nombre: 'hoy'): ModeloDeHoy;
function pantallaAbierta(nombre: 'ajustes'): ModeloDeAjustes;
function pantallaAbierta(nombre: NombreDePantalla): ModeloDeHoy | ModeloDeAjustes {
  const modelo = aceptado(presente(mundo().pantallas.pantalla, 'ninguna pantalla abierta'));
  if (modelo.pantalla !== nombre || modelo.pantalla === 'practica') {
    throw new Error(`La pantalla abierta es «${modelo.pantalla}», no la de «${nombre}»`);
  }
  return modelo;
}

function verElAviso(): void {
  assert.equal(pantallaAbierta('hoy').aviso, TEXTO_DEL_AVISO, 'La pantalla de entrada no lleva el aviso');
}

function verElApartado(): void {
  assert.equal(
    pantallaAbierta('ajustes').queEsEstaAplicacion,
    TEXTO_DEL_AVISO,
    `Ajustes no lleva el apartado «${APARTADO_DEL_AVISO}» con el texto del aviso`,
  );
}

// Una instalación nueva es la de siempre en un escenario: ficheros de prueba vacíos, sin preferencias guardadas.
Given('que la instalación es nueva y la persona nunca ha abierto la aplicación', () => {
  const actual = mundo();
  actual.preparar(() => {
    assert.equal(actual.externos.ficheros.leer('preferencias.json'), undefined, 'Ya hay preferencias guardadas');
  });
});

Given('que la persona abre la aplicación y ve el aviso', () => {
  mundo().preparar(() => {
    abrirLaAplicacion();
    verElAviso();
  });
});

Given('que la persona abrió la aplicación por primera vez y vio el aviso', () => {
  mundo().preparar(() => {
    abrirLaAplicacion();
    verElAviso();
  });
});

When('la persona abre la aplicación', abrirLaAplicacion);
When('la persona abre la aplicación otra vez', abrirLaAplicacion);

When('la persona, sin hacer nada con el aviso, abre la pantalla {texto}', (nombre: string) => {
  abrir(mundo(), presente(PANTALLAS[nombre], `ninguna pantalla llamada «${nombre}»`));
});

Then('ve un aviso que dice {texto}', (texto: string) => {
  assert.equal(texto, TEXTO_DEL_AVISO, 'El texto del escenario no es el de la constante del aviso');
  verElAviso();
});

Then('no ve el aviso', () => {
  assert.equal(pantallaAbierta('hoy').aviso, undefined, 'La pantalla de entrada volvió a enseñar el aviso');
});

Then('ve la pantalla {texto}', (nombre: string) => {
  const esperada = presente(PANTALLAS[nombre], `ninguna pantalla llamada «${nombre}»`);
  const modelo = aceptado(presente(mundo().pantallas.pantalla, 'ninguna pantalla abierta'));
  assert.equal(modelo.pantalla, esperada);
});

Then('ve el apartado {texto}', (apartado: string) => {
  assert.equal(apartado, APARTADO_DEL_AVISO);
  assert.notEqual(pantallaAbierta('ajustes').queEsEstaAplicacion, undefined, `Ajustes no lleva «${apartado}»`);
});

Then('el apartado dice {texto}', (texto: string) => {
  assert.equal(texto, TEXTO_DEL_AVISO, 'El texto del escenario no es el de la constante del aviso');
  verElApartado();
});

Then('ve el apartado {texto} con el mismo texto del aviso', (apartado: string) => {
  assert.equal(apartado, APARTADO_DEL_AVISO);
  verElApartado();
});
