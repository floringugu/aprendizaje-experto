import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { PropuestaDeColor } from '../../../src/aplicacion/pant/temas.ts';
import { opcion, personales, umbrales } from '../soporte/acciones-de-temas.ts';
import {
  borradorActual,
  cambiarBloque,
  editarTema,
  guardarAceptado,
  pedirGuardar,
  revisarElBorrador,
  revisionActual,
} from '../soporte/acciones-del-editor.ts';
import { esperarAvisoDe } from '../soporte/avisos-de-tema.ts';
import { contraste, distancia, masCercanoConContraste } from '../soporte/color.ts';
import { fallosDelTema } from '../soporte/comprobacion-de-tema.ts';
import { presente } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';

// Pasos de la comprobación de los temas en el editor (PANT-6): los avisos, el color que propone la aplicación y lo que no se guarda.
// Cada aviso y cada propuesta se miden con las cuentas de `soporte/color.ts` (WCAG 2.2, Machado y OKLab), no con los números que
// da la aplicación.

const TOLERANCIA = 1e-6;

// --- PANT-6.1 y PANT-6.2: los avisos ---------------------------------------------------------------

Then(/^el editor avisa de (que .+)$/u, (frase: string) => {
  const { avisos, vistaPrevia } = revisionActual();
  esperarAvisoDe({ avisos, colores: vistaPrevia.colores }, frase);
});

Then('no deja guardar el tema', () => {
  const { puedeGuardarse, vistaPrevia } = revisionActual();
  assert.equal(puedeGuardarse, false, 'El editor deja guardar un tema que no se lee');
  assert.notDeepEqual(
    fallosDelTema(vistaPrevia.colores, umbrales()),
    [],
    'El tema se lee bien con las cuentas de la prueba',
  );
  const rechazo = mundo().listo().guardarTemaPersonal({ nombre: 'Comprobación', borrador: borradorActual() });
  assert.equal(rechazo.ok, false, 'La aplicación guardó un tema que no pasa la comprobación');
  assert.equal(rechazo.causa, 'no_se_lee');
});

// --- PANT-6.3 y PANT-6.4: el color que propone la aplicación ----------------------------------------

/** Los dos textos que se escriben sobre un bloque, con los colores de la vista previa en claro. */
function textosSobreElBloque(): string[] {
  const { tinta, 'tinta-suave': suave } = revisionActual().vistaPrevia.colores;
  return [tinta.claro, suave.claro];
}

function propuestaDelBloque(bloque: string): PropuestaDeColor {
  return presente(
    revisionActual().propuestas.find((propuesta) => propuesta.campo === `bloque-${bloque}`),
    `una propuesta de color para el bloque «${bloque}»`,
  );
}

Then('el editor propone un color para el bloque {texto}', (bloque: string) => {
  mundo().temas.propuesta = propuestaDelBloque(bloque);
});

Then('con ese color el texto sobre el bloque llega al contraste mínimo', () => {
  const propuesta = presente(mundo().temas.propuesta, 'un color propuesto');
  textosSobreElBloque().forEach((texto) => {
    assert.ok(
      contraste(propuesta.color, texto) >= umbrales().texto,
      `El color propuesto ${propuesta.color} no llega al contraste mínimo con ${texto}`,
    );
  });
});

Then(
  'ningún otro color con el que el texto llegue al contraste mínimo tiene una distancia ΔE en OKLab menor a {texto}',
  (elegido: string) => {
    const propuesta = presente(mundo().temas.propuesta, 'un color propuesto');
    const mejor = presente(
      masCercanoConContraste(elegido, textosSobreElBloque(), umbrales().texto),
      'ningún color llega al contraste mínimo con los textos',
    );
    const propuesto = distancia(propuesta.color, elegido, 'normal');
    assert.ok(
      propuesto <= mejor.distancia + TOLERANCIA,
      `${mejor.color} está a ${String(mejor.distancia)} de ${elegido} y la propuesta ${propuesta.color}, a ${String(propuesto)}`,
    );
  },
);

When('acepta el color que propone el editor', () => {
  mundo().listo();
  const [primera] = revisionActual().propuestas;
  const propuesta = presente(primera, 'una propuesta de color en el editor');
  mundo().temas.propuesta = propuesta;
  cambiarBloque(propuesta.campo.slice('bloque-'.length), propuesta.color);
});

Then('el bloque {texto} queda en el color propuesto', (bloque: string) => {
  const propuesta = presente(mundo().temas.propuesta, 'un color propuesto');
  assert.equal(propuesta.campo, `bloque-${bloque}`);
  assert.equal(borradorActual().bloques[bloque as 'cielo'], propuesta.color);
  assert.equal(revisionActual().vistaPrevia.colores[`bloque-${bloque as 'cielo'}`].claro, propuesta.color);
});

Then('el editor deja guardar el tema', () => {
  const { puedeGuardarse, avisos } = revisarElBorrador();
  assert.deepEqual(avisos, []);
  assert.equal(puedeGuardarse, true);
});

Then('el tema guardado pasa la comprobación en claro y en oscuro', () => {
  const nombre = 'Con el color propuesto';
  guardarAceptado(nombre);
  assert.deepEqual(fallosDelTema(opcion(nombre).colores, umbrales()), []);
});

// --- PANT-6.5 y PANT-6.6: lo que no pasa no se guarda -----------------------------------------------

Then('{texto} no aparece en el selector de tema', (nombre: string) => {
  assert.equal(
    personales().find((tema) => tema.nombre === nombre),
    undefined,
    `«${nombre}» aparece en el selector de tema`,
  );
});

Then('el editor sigue avisando de lo que no se lee', () => {
  const { avisos, puedeGuardarse } = revisarElBorrador();
  assert.ok(avisos.length > 0, 'El editor ya no avisa de nada');
  assert.equal(puedeGuardarse, false);
  const ultimo = mundo().temas.ultimo;
  assert.deepEqual({ ok: ultimo?.ok, causa: ultimo?.causa }, { ok: false, causa: 'no_se_lee' });
});

When('lo edita, cambia el bloque {texto} a {texto} y pide guardarlo', (bloque: string, color: string) => {
  mundo().listo();
  const nombre = presente(mundo().temas.ultimoNombre, 'un tema guardado que editar');
  editarTema(nombre);
  cambiarBloque(bloque, color);
  pedirGuardar(nombre);
});
