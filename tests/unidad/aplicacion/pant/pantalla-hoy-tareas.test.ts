import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { Ficheros, ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { apuntarDominio } from '../../../../src/aplicacion/mate/indice-de-dominios.ts';
import { modeloDeHoy } from '../../../../src/aplicacion/pant/pantalla-hoy.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo, tarea } from '../comun/revision-fabricas.ts';

// Las tareas de práctica en el modelo de Hoy (TARE-1.1, ticket `tare-practica-pantallas`): un dominio en curso en la fase
// `avanzado_experto` lleva `tareas: { practicadas, total }`; en otra fase, o si la consulta rechaza, no lleva la clave.

const DOMINIO = 'ficticio';
/** Las cifras que lee la oferta del examen final y el rango en la fase avanzada (TARE-3). */
const CIFRAS_DEL_EXAMEN: ParametrosJson = {
  acierto_examen_final: { valor: 0.85 },
  examenes_finales_requeridos: { valor: 2 },
  separacion_minima_examenes_finales_meses: { valor: 3 },
};
const IDS_DE_TAREAS = ['T1', 'T2', 'T3'];
/** Cuántas veces lee el contenido Hoy antes de preguntar por las tareas: abrir, progreso, repasos, rango (dos en la fase avanzada) y la oferta del examen. */
const LECTURAS_ANTES_DE_LAS_TAREAS = 6;

/** Ficheros con `ficticio` guardado y apuntado, con las tareas dadas en el contenido aprobado. */
function ficherosConTareas(ids: readonly string[]): Ficheros {
  const { ficheros } = ficherosEnMemoria();
  const aprobado = { objetivos: [objetivo('O1')], items: [item('H1')], tareas: ids.map((id) => tarea(id)) };
  escribirMesa(ficheros, mesaDe({}, aprobado), DOMINIO);
  apuntarDominio(ficheros, DOMINIO);
  return ficheros;
}

/** Un entorno en la fase dada, con las tareas indicadas ya practicadas. */
function entornoEn(
  fase: 'intermedio' | 'avanzado_experto',
  practicadas: readonly string[],
  ficheros: Ficheros,
): Entorno {
  const entorno: Entorno = {
    dependencias: dependenciasDePrueba(ficheros, () => CIFRAS_DEL_EXAMEN),
    persona: new EstadoPersona(),
  };
  const estado = entorno.persona.estadoDe(DOMINIO);
  estado.avance.cambiarFase(AHORA, fase);
  for (const id of practicadas) {
    estado.tareas.marcar(id);
  }
  return entorno;
}

function dominioDeHoy(entorno: Entorno): object {
  const [dominio] = modeloDeHoy(entorno).dominios;
  if (dominio === undefined) {
    throw new Error('Se esperaba un dominio en Hoy');
  }
  return dominio;
}

describe('modeloDeHoy: las tareas de práctica de un dominio en curso (@TARE-1.1)', () => {
  it('en avanzado_experto sin ninguna practicada: 0 de 3', () => {
    const entorno = entornoEn('avanzado_experto', [], ficherosConTareas(IDS_DE_TAREAS));
    expect(dominioDeHoy(entorno)).toMatchObject({ estado: 'en_curso', tareas: { practicadas: 0, total: 3 } });
  });

  it('en avanzado_experto con algunas practicadas: cuenta solo las practicadas', () => {
    const entorno = entornoEn('avanzado_experto', ['T1', 'T3'], ficherosConTareas(IDS_DE_TAREAS));
    expect(dominioDeHoy(entorno)).toMatchObject({ tareas: { practicadas: 2, total: 3 } });
  });

  it('en avanzado_experto con todas practicadas: 3 de 3', () => {
    const entorno = entornoEn('avanzado_experto', IDS_DE_TAREAS, ficherosConTareas(IDS_DE_TAREAS));
    expect(dominioDeHoy(entorno)).toMatchObject({ tareas: { practicadas: 3, total: 3 } });
  });

  it('una tarea practicada que ya no está en el contenido no cuenta', () => {
    const entorno = entornoEn('avanzado_experto', ['T1', 'T9'], ficherosConTareas(IDS_DE_TAREAS));
    expect(dominioDeHoy(entorno)).toMatchObject({ tareas: { practicadas: 1, total: 3 } });
  });

  it('en la fase intermedio no lleva la clave `tareas`, aunque haya tareas', () => {
    const entorno = entornoEn('intermedio', [], ficherosConTareas(IDS_DE_TAREAS));
    const dominio = dominioDeHoy(entorno);
    expect(dominio).toMatchObject({ estado: 'en_curso' });
    expect(dominio).not.toHaveProperty('tareas');
  });

  it('un dominio sin tareas en el contenido: total 0 si la consulta acepta', () => {
    const entorno = entornoEn('avanzado_experto', [], ficherosConTareas([]));
    expect(dominioDeHoy(entorno)).toMatchObject({ tareas: { practicadas: 0, total: 0 } });
  });

  it('si la consulta de las tareas rechaza, el dominio sigue en curso y sin la clave `tareas`', () => {
    const ficheros = ficherosConTareas(IDS_DE_TAREAS);
    // Las primeras lecturas del contenido lo ven; la de las tareas, que es la última, ya no.
    let lecturas = 0;
    const sinContenidoAlFinal: Ficheros = {
      leer: (ruta) => {
        lecturas += ruta === `contenido/${DOMINIO}.json` ? 1 : 0;
        return ruta === `contenido/${DOMINIO}.json` && lecturas > LECTURAS_ANTES_DE_LAS_TAREAS
          ? undefined
          : ficheros.leer(ruta);
      },
      escribir: (ruta, bytes) => {
        ficheros.escribir(ruta, bytes);
      },
    };
    const dominio = dominioDeHoy(entornoEn('avanzado_experto', [], sinContenidoAlFinal));
    expect(dominio).toMatchObject({ estado: 'en_curso' });
    expect(dominio).not.toHaveProperty('tareas');
  });
});
