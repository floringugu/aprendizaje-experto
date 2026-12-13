import assert from 'node:assert/strict';
import type {
  AsignacionesDeObjetivo,
  ParametroAjustable,
} from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { esCasiIgual } from './comprobar.ts';
import { filasDelDominio } from './csv.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { PARAMETROS_AJUSTABLES } from './parametros-ajustables.ts';

// Lo que la aplicación asigna a cada objetivo la primera vez que la persona lo practica (PLAN-6) y cómo se mira: en la
// aplicación y en la exportación de `asignaciones_parametros.csv`.

interface ConsultaDeAsignaciones {
  readonly objetivo: string;
  readonly persona?: number;
  readonly dominio?: string;
}

/** Lo que la aplicación asignó hasta ahora al objetivo de esa persona (la 0 si no se dice otra), en el dominio del mundo. */
export function asignacionesDe(mundo: Mundo, peticion: ConsultaDeAsignaciones): AsignacionesDeObjetivo {
  mundo.listo();
  const { objetivo, persona = 0, dominio = mundo.dominio } = peticion;
  return aceptado(mundo.aplicacion(persona).consultarAsignaciones({ dominio, objetivo }));
}

/** Falla el paso si `real` no es uno de los valores que puede asignar el sorteo. */
export function esperarUnoDe(real: number | undefined, posibles: readonly number[], queSeMide: string): void {
  assert.ok(real !== undefined, `${queSeMide} no está asignado`);
  assert.ok(
    posibles.some((posible) => esCasiIgual(posible, real)),
    `${queSeMide} vale ${String(real)} y tendría que valer ${posibles.join(' o ')}`,
  );
}

/** Los parámetros que tiene asignados un objetivo, con su valor, en el orden de la configuración. */
function asignadosDe(asignaciones: AsignacionesDeObjetivo): readonly (readonly [ParametroAjustable, number])[] {
  return PARAMETROS_AJUSTABLES.flatMap((parametro) => {
    const valor = asignaciones[parametro];
    return valor === undefined ? [] : [[parametro, valor] as const];
  });
}

/** Falla el paso si el fichero exportado no tiene una fila por cada valor asignado al objetivo. */
export function esperarEnLaExportacion(mundo: Mundo, peticion: { fichero: string; objetivo: string }): void {
  const { fichero, objetivo } = peticion;
  const asignados = asignadosDe(asignacionesDe(mundo, { objetivo }));
  assert.ok(asignados.length > 0, `${objetivo} no tiene ningún valor asignado que exportar`);
  const filas = filasDelDominio(mundo, fichero);
  for (const [parametro, valor] of asignados) {
    const registrada = filas.some(
      (fila) =>
        fila['objetivo'] === objetivo && fila['parametro'] === parametro && esCasiIgual(Number(fila['valor']), valor),
    );
    assert.ok(registrada, `${fichero} no registra ${parametro} = ${String(valor)} para ${objetivo}`);
  }
}

/** Si dos asignaciones dan valores distintos a algún objetivo del parámetro. */
export function difierenEn(
  asignaciones: readonly Record<string, AsignacionesDeObjetivo>[],
  parametro: ParametroAjustable,
): boolean {
  const [primera = {}, segunda = {}] = asignaciones;
  return Object.entries(primera).some(([objetivo, asignado]) => {
    const otro = segunda[objetivo]?.[parametro];
    const valor = asignado[parametro];
    return valor !== undefined && otro !== undefined && !esCasiIgual(valor, otro);
  });
}
