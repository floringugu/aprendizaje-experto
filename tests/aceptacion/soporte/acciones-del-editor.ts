import assert from 'node:assert/strict';
import type { BorradorDeTema, CampoEditable, RevisionDeTema } from '../../../src/aplicacion/pant/temas.ts';
import { esColor } from './color.ts';
import {
  aCampo,
  anotarPersonales,
  coloresGuardados,
  conCambio,
  guardarTema,
  temasDeLasPantallas,
} from './acciones-de-temas.ts';
import { presente } from './comprobar.ts';
import { aceptado, mundo } from './mundo.ts';
import { aTemaBase } from './temas-de-fabrica.ts';

// Lo que hace la persona en el editor de temas (PANT-5 y PANT-6): empezar un tema, cambiar un color y pedir guardarlo. El editor no
// tiene estado en la aplicación: el borrador lo lleva el escenario y cada cambio se revisa con `revisarTemaPersonal`.

/** El borrador con el que trabaja la persona; si no hay editor abierto, falla el paso. */
export function borradorActual(): BorradorDeTema {
  return presente(mundo().temas.borrador, 'un tema abierto en el editor');
}

/** La última vista previa y comprobación del borrador. */
export function revisionActual(): RevisionDeTema {
  return presente(mundo().temas.revision, 'la vista previa del editor');
}

/** Pide la vista previa y la comprobación del borrador tal como está. */
export function revisarElBorrador(): RevisionDeTema {
  const temas = mundo().temas;
  temas.revision = aceptado(mundo().listo().revisarTemaPersonal(borradorActual()));
  return temas.revision;
}

/** Abre el editor de un tema nuevo que parte de un tema de fábrica. */
export function empezarTema(base: string): void {
  const temas = mundo().temas;
  const editor = aceptado(
    mundo()
      .listo()
      .empezarTemaPersonal({ base: aTemaBase(base) }),
  );
  anotarPersonales();
  temas.editor = editor;
  temas.borrador = editor.borrador;
  temas.editando = undefined;
  temas.propuesta = undefined;
  revisarElBorrador();
}

/** Abre el editor de un tema personal ya guardado. */
export function editarTema(nombre: string): void {
  const temas = mundo().temas;
  const editor = aceptado(mundo().listo().editarTemaPersonal({ nombre }));
  anotarPersonales();
  temas.editor = editor;
  temas.borrador = editor.borrador;
  temas.editando = nombre;
  temas.propuesta = undefined;
  revisarElBorrador();
}

/** Cambia un solo color del borrador y mira la vista previa. */
export function cambiarCampo(campo: CampoEditable, color: string): void {
  mundo().temas.borrador = conCambio(borradorActual(), campo, color);
  revisarElBorrador();
}

/** Cambia el color de un bloque, tal como lo nombra el feature: «cielo». */
export function cambiarBloque(bloque: string, color: string): void {
  cambiarCampo(aCampo(`el bloque «${bloque}»`), color);
}

/** Pide guardar el borrador con ese nombre; si el editor era de un tema guardado, lo reemplaza. */
export function pedirGuardar(nombre: string): void {
  guardarTema({ nombre, borrador: borradorActual(), reemplaza: mundo().temas.editando });
}

/** Pide guardar el borrador con ese nombre y falla el paso si la aplicación no lo guarda. */
export function guardarAceptado(nombre: string): void {
  pedirGuardar(nombre);
  assert.equal(mundo().temas.ultimo?.ok, true, `La aplicación no guardó el tema «${nombre}»`);
}

/** Elige el tema y mira que las tres pantallas lo pinten con los colores con que se guardó, en claro y en oscuro. */
export function esperarPantallasConSusColores(nombre: string): void {
  aceptado(mundo().listo().elegirTema({ nombre }));
  const esperados = coloresGuardados(nombre);
  temasDeLasPantallas().forEach((tema) => {
    assert.equal(tema.nombre, nombre);
    assert.deepEqual(tema.colores, esperados);
  });
  const modos = Object.values(esperados).flatMap((color) => [color.claro, color.oscuro]);
  assert.ok(modos.every(esColor), 'Algún color del tema no es #rrggbb en claro o en oscuro');
}
