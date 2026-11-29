import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import { ultimoCsv, ultimoCsvTexto } from '../soporte/csv.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';

// Pasos de las autoexplicaciones en autoexplicaciones.csv (INST-1.5, INST-1.6). El «Dado» deja la
// explicación en cola: la escribe la aplicación cuando el «Cuando» la pone a trabajar.

/** Lo que escribe la persona en cada «rasgo» del esquema de INST-1.6. */
const TEXTOS_CON_RASGO: readonly (readonly [string, string])[] = [
  ['una coma', 'Porque hace falta A, y también B.'],
  ['un salto de línea', 'Primero hace falta A.\nDespués, B.'],
];

function explicar(objetivo: string, texto: string): void {
  const actual = mundo();
  actual.instrumentacion.autoexplicacion = texto;
  actual.preparar(() => {
    aceptado(actual.aplicacion().escribirAutoexplicacion({ dominio: actual.dominio, objetivo, texto }));
  });
}

Given(
  'que el {instante} la persona explica en {objetivo} {texto}',
  (instante: Date, objetivo: string, texto: string) => {
    mundo().preparar(() => {
      mundo().reloj.fijar(instante);
    });
    explicar(objetivo, texto);
  },
);

for (const [rasgo, texto] of TEXTOS_CON_RASGO) {
  Given(`que la persona explica en {objetivo} un texto con ${rasgo}`, (objetivo: string) => {
    explicar(objetivo, texto);
  });
}

// Un texto con comas o saltos de línea se entrecomilla; una comilla del texto se escribe doble (RFC 4180).
Then('el texto sale entre comillas dobles', () => {
  const texto = presente(mundo().instrumentacion.autoexplicacion, 'el texto de la autoexplicación');
  const entrecomillado = `,"${texto.replaceAll('"', '""')}"`;
  assert.ok(
    ultimoCsvTexto(mundo()).includes(entrecomillado),
    `El texto no sale entre comillas dobles:\n${ultimoCsvTexto(mundo())}`,
  );
  assert.equal(
    ultimoCsv(mundo()).filas[0]?.['texto'],
    texto,
    'El texto leído del CSV no es el que escribió la persona',
  );
});

Then('el fichero tiene una sola fila de datos', () => {
  assert.equal(ultimoCsv(mundo()).filas.length, 1);
});
