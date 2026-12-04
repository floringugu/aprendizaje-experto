import type { Calibracion, Tarjeta } from '../../../src/aplicacion/bucl/bucle.ts';
import { ejecutarBucleSemanal, progresoCompleto } from './acciones.ts';
import { calibracionDelBucle } from './calibracion.ts';
import { presente } from './comprobar.ts';
import { filasDelDominio } from './csv.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { ETIQUETAS, INTENCION_DE_PRUEBA } from './tarjetas.ts';

// Lo que ve la persona en la pantalla de calibración de cada bucle (CALI-5 y CALI-6) y lo que no cambia al abrirla.

const DIAS_ENTRE_BUCLES = 8;

/** Lo que recuerdan los pasos entre abrir una tarjeta y comprobar que nada cambió, y entre un bucle y el siguiente. */
class EscenarioDePantallas {
  /** Los textos de la pantalla de cada bucle visto, en el orden en que se vieron (CALI-6.4). */
  readonly vistas: Calibracion[] = [];
  foto: string | undefined;
  filasDeRespuestas: number | undefined;
}

const escenarios = new WeakMap<Mundo, EscenarioDePantallas>();

function escenario(mundo: Mundo): EscenarioDePantallas {
  const existente = escenarios.get(mundo);
  if (existente !== undefined) {
    return existente;
  }
  const nuevo = new EscenarioDePantallas();
  escenarios.set(mundo, nuevo);
  return nuevo;
}

/** Las tarjetas que enseña el último bucle. */
export function tarjetasDelBucle(mundo: Mundo): readonly Tarjeta[] {
  return calibracionDelBucle(mundo).tarjetas;
}

/** Ejecuta el bucle siguiente: termina el actual con su intención, deja pasar el tiempo y vuelve a ejecutarlo. */
export function siguienteBucle(mundo: Mundo): void {
  aceptado(
    mundo.aplicacion().terminarBucle({
      dominio: mundo.dominio,
      intencion: { accion: 'nueva', texto: INTENCION_DE_PRUEBA },
    }),
  );
  mundo.reloj.avanzarDias(DIAS_ENTRE_BUCLES);
  ejecutarBucleSemanal(mundo);
}

/** Ejecuta el bucle y recuerda su pantalla; con `siguiente`, es el bucle que sigue al último. */
export function verLaPantalla(mundo: Mundo, siguiente: boolean): Calibracion {
  mundo.listo();
  if (siguiente) {
    siguienteBucle(mundo);
  } else {
    ejecutarBucleSemanal(mundo);
  }
  const pantalla = calibracionDelBucle(mundo);
  escenario(mundo).vistas.push(pantalla);
  return pantalla;
}

/** Las pantallas vistas hasta ahora, una por bucle. */
export function pantallasVistas(mundo: Mundo): readonly Calibracion[] {
  return escenario(mundo).vistas;
}

/** Progreso y repasos de la persona en un texto, para comparar antes y después (BUCL-3.4, CALI-5.6). */
export function fotoDelProgreso(mundo: Mundo): string {
  const repasos = aceptado(mundo.aplicacion().consultarRepasos({ dominio: mundo.dominio }));
  return JSON.stringify({ progreso: progresoCompleto(mundo), repasos });
}

/** Anota lo que tiene que quedar igual después de abrir una tarjeta: el progreso y las filas de respuestas.csv. */
export function anotarAntesDeAbrir(mundo: Mundo): void {
  const estado = escenario(mundo);
  estado.foto = fotoDelProgreso(mundo);
  estado.filasDeRespuestas = filasDelDominio(mundo, 'respuestas.csv').length;
}

export function filasAntesDeAbrir(mundo: Mundo): number {
  return presente(escenario(mundo).filasDeRespuestas, 'las filas de respuestas.csv antes de abrir la tarjeta');
}

export function fotoAntesDeAbrir(mundo: Mundo): string {
  return presente(escenario(mundo).foto, 'el progreso antes de abrir la tarjeta');
}

/** Los textos de la pantalla que son datos y plantillas de CALI-4 a CALI-6: ninguno habla de cómo estudiar. */
export function textosPermitidos(pantalla: Calibracion): ReadonlySet<string> {
  const textos = new Set<string>(pantalla.recuento === undefined ? [] : [pantalla.recuento]);
  for (const tarjeta of pantalla.tarjetas) {
    textos.add(ETIQUETAS[tarjeta.estado]);
  }
  for (const silueta of pantalla.siluetas) {
    textos.add(silueta.titulo);
    textos.add(silueta.texto);
    if (silueta.dibujo !== undefined) {
      textos.add(silueta.dibujo.frase);
      textos.add(silueta.dibujo.frecuencia);
    }
  }
  return textos;
}
