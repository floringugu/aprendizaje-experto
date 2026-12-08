import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type {
  EjemploResueltoContenido,
  Fuente,
  ObjetivoContenido,
} from '../../../../src/aplicacion/comun/contenido.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import type { NombreEIcono } from '../../../../src/aplicacion/mate/propuestas-de-nombre.ts';
import { ejemplosVisibles, estudiarEjemplo, ejemploPresentado } from '../../../../src/aplicacion/recu/ejemplos.ts';
import { sesionEnCursoDe } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemploDePasos, escribirMesa, mesaDe, objetivo, REGLAS_DE_PRUEBA } from '../comun/revision-fabricas.ts';

const DOMINIO = 'ficticio';
const FUENTE: Fuente = { documento: 'apuntes.pdf', lugar: 'página 3', fragmento: 'el ejemplo' };
const DIAGRAMA = '<svg></svg>';
// Un ejemplo de tres pasos con diagrama y con fuente: lleva todo lo que puede llevar.
const COMPLETO: EjemploResueltoContenido = { ...ejemploDePasos('E1', 3, FUENTE), diagrama: DIAGRAMA };
const EJEMPLOS_DE_O1 = [COMPLETO, ejemploDePasos('E2', 2)];
// O1 con el nombre y el icono aprobados (PANT-14.1), y el mismo objetivo sin ellos (PANT-14.3).
const O1: ObjetivoContenido = { ...objetivo('O1', EJEMPLOS_DE_O1), nombre: 'Límites', icono: 'i1' };
const O1_SIN_NOMBRE = objetivo('O1', EJEMPLOS_DE_O1);
const NOMBRE: NombreEIcono = { nombre: 'Límites', icono: 'i1' };
// `estudiarEjemplo` busca el nombre en la mesa, y para eso lee las reglas del nombre y del icono de los parámetros.
const PARAMETROS: ParametrosJson = {
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_PRUEBA.maximo },
  catalogo_iconos_objetivo: { valor: REGLAS_DE_PRUEBA.catalogo },
};

/** Un entorno con el diagnóstico terminado (o sin terminar) y estos objetivos: O1 abierto y O2 cerrado. */
function entornoCon(terminado = true, delO1 = O1): Entorno {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, { objetivos: [delO1, objetivo('O2', [ejemploDePasos('E3', 1)])] }), DOMINIO);
  const entorno: Entorno = {
    dependencias: dependenciasDePrueba(ficheros, () => PARAMETROS),
    persona: new EstadoPersona(),
  };
  if (terminado) {
    entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
  }
  return entorno;
}

/** Fija los pasos retirados de O1, como hace el diagnóstico (DIAG-2.5). */
function conPasosRetirados(entorno: Entorno, retirados: number): Entorno {
  entorno.persona.estadoDe(DOMINIO).ayuda.fijar(new Map([['O1', retirados]]));
  return entorno;
}

const pedir = (entorno: Entorno, ejemplo: string, objetivoId = 'O1') =>
  estudiarEjemplo(entorno, { dominio: DOMINIO, objetivo: objetivoId, ejemplo });

/** Los ids de los ejemplos que quedan en la cola de la sesión en curso, en su orden. */
function ejemplosEnCola(entorno: Entorno): (string | undefined)[] {
  const enCurso = entorno.persona.estadoDe(DOMINIO).sesion.enCurso;
  return (enCurso?.cola.pendientes ?? []).map((pendiente) => ('ejemplo' in pendiente ? pendiente.ejemplo : undefined));
}

describe('ejemploPresentado', () => {
  it('@AYUD-7.2 con todos los pasos a la vista lleva el diagrama y la fuente', () => {
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, COMPLETO, 0)).toStrictEqual({
      id: 'E1',
      objetivo: 'O1',
      nombre: 'Límites',
      icono: 'i1',
      pasos: ['P1', 'P2', 'P3'],
      instruccionesAutoexplicacion: [],
      diagrama: DIAGRAMA,
      fuente: FUENTE,
    });
  });

  it('@AYUD-1.2 con pasos retirados se quedan los primeros: se recorta por el final', () => {
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, ejemploDePasos('E1', 3), 1)?.pasos).toStrictEqual(['P1', 'P2']);
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, ejemploDePasos('E1', 3), 2)?.pasos).toStrictEqual(['P1']);
  });

  it('@AYUD-7.3 con un paso retirado no lleva diagrama, pero sí la fuente', () => {
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, COMPLETO, 1)).toStrictEqual({
      id: 'E1',
      objetivo: 'O1',
      nombre: 'Límites',
      icono: 'i1',
      pasos: ['P1', 'P2'],
      instruccionesAutoexplicacion: [],
      fuente: FUENTE,
    });
  });

  it('@AYUD-7.2 un ejemplo sin diagrama ni fuente no lleva ninguno de los dos campos', () => {
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, ejemploDePasos('E2', 2), 0)).toStrictEqual({
      id: 'E2',
      objetivo: 'O1',
      nombre: 'Límites',
      icono: 'i1',
      pasos: ['P1', 'P2'],
      instruccionesAutoexplicacion: [],
    });
  });

  it('@AYUD-1.3 sin pasos a la vista no hay ejemplo', () => {
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, ejemploDePasos('E1', 3), 3)).toBeUndefined();
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, ejemploDePasos('E1', 3), 4)).toBeUndefined();
  });

  it('@AYUD-3.1 no lleva instrucciones de autoexplicación, tenga los pasos que tenga', () => {
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, COMPLETO, 0)?.instruccionesAutoexplicacion).toStrictEqual([]);
    expect(ejemploPresentado({ ...O1, ...NOMBRE }, COMPLETO, 2)?.instruccionesAutoexplicacion).toStrictEqual([]);
  });
});

describe('ejemploPresentado: el nombre y el icono', () => {
  it('@PANT-14.1 lleva el nombre y el icono que se le dan, también con pasos retirados', () => {
    const otro = { nombre: 'Derivadas', icono: 'i2' };
    expect(ejemploPresentado({ ...O1, ...otro }, COMPLETO, 0)).toMatchObject(otro);
    expect(ejemploPresentado({ ...O1, ...otro }, COMPLETO, 2)).toMatchObject(otro);
  });
});

describe('ejemplosVisibles', () => {
  it('@PANT-14.1 todos los ejemplos llevan el nombre y el icono que se le dan', () => {
    expect(ejemplosVisibles({ ...O1, ...NOMBRE }, 0).map(({ nombre, icono }) => ({ nombre, icono }))).toStrictEqual([
      NOMBRE,
      NOMBRE,
    ]);
  });

  it('@AYUD-1.2 devuelve los ejemplos del objetivo en el orden del contenido', () => {
    expect(ejemplosVisibles({ ...O1, ...NOMBRE }, 0).map((ejemplo) => ejemplo.id)).toStrictEqual(['E1', 'E2']);
  });

  it('@AYUD-1.3 salta los ejemplos que se quedan sin pasos y recorta los demás', () => {
    const visibles = ejemplosVisibles({ ...O1, ...NOMBRE }, 2);
    expect(visibles.map(({ id, pasos }) => ({ id, pasos }))).toStrictEqual([{ id: 'E1', pasos: ['P1'] }]);
  });

  it('@AYUD-1.3 con todos los pasos retirados no queda ningún ejemplo', () => {
    expect(ejemplosVisibles({ ...O1, ...NOMBRE }, 3)).toStrictEqual([]);
  });
});

describe('estudiarEjemplo', () => {
  it('@AYUD-1.2 devuelve el ejemplo con los pasos que le quedan a la vista', () => {
    const resultado = pedir(conPasosRetirados(entornoCon(), 1), 'E1');
    expect(resultado).toStrictEqual({
      ok: true,
      valor: {
        id: 'E1',
        objetivo: 'O1',
        nombre: 'Límites',
        icono: 'i1',
        pasos: ['P1', 'P2'],
        instruccionesAutoexplicacion: [],
        fuente: FUENTE,
      },
    });
  });

  it('@PANT-14.1 el ejemplo lleva el nombre y el icono aprobados de su objetivo', () => {
    const resultado = pedir(entornoCon(), 'E2');
    expect(resultado.ok && [resultado.valor.nombre, resultado.valor.icono]).toStrictEqual(['Límites', 'i1']);
  });

  it('@PANT-14.3 un objetivo sin nombre da el respaldo de su instrucción con el icono «tema-general»', () => {
    const resultado = pedir(entornoCon(true, O1_SIN_NOMBRE), 'E2');
    expect(resultado.ok && [resultado.valor.nombre, resultado.valor.icono]).toStrictEqual([
      'Instrucción de O1',
      'tema-general',
    ]);
  });

  it('@AYUD-7.2 sin pasos retirados devuelve también el diagrama', () => {
    const resultado = pedir(entornoCon(), 'E1');
    expect(resultado.ok && resultado.valor.diagrama).toBe(DIAGRAMA);
  });

  it('@AYUD-1.2 rechaza un objetivo que no existe', () => {
    expect(pedir(entornoCon(), 'E1', 'O9')).toStrictEqual({
      ok: false,
      motivo: 'No existe el objetivo «O9» en este dominio.',
    });
  });

  it('@AYUD-1.2 rechaza un objetivo cerrado', () => {
    expect(pedir(entornoCon(), 'E3', 'O2')).toStrictEqual({
      ok: false,
      motivo: 'Este objetivo se abre al dominar el anterior.',
    });
  });

  it('@AYUD-1.2 rechaza un ejemplo que no es del objetivo', () => {
    expect(pedir(entornoCon(), 'E3')).toStrictEqual({
      ok: false,
      motivo: 'El objetivo O1 no tiene el ejemplo resuelto E3.',
    });
  });

  it('@AYUD-1.3 rechaza un ejemplo al que se le han retirado todos los pasos', () => {
    expect(pedir(conPasosRetirados(entornoCon(), 2), 'E2')).toStrictEqual({
      ok: false,
      motivo: 'El ejemplo E2 no tiene pasos que mostrar: se han retirado todos.',
    });
  });

  it('@DIAG-1.1 mientras el diagnóstico está pendiente no se estudia nada', () => {
    expect(pedir(entornoCon(false), 'E1')).toStrictEqual({
      ok: false,
      motivo: 'Primero hay que terminar el diagnóstico.',
    });
  });

  it('@AYUD-1.1 sin sesión en curso funciona y no crea ninguna', () => {
    const entorno = entornoCon();
    expect(pedir(entorno, 'E1').ok).toBe(true);
    expect(entorno.persona.estadoDe(DOMINIO).sesion.enCurso).toBeUndefined();
  });
});

describe('estudiarEjemplo con una sesión en curso', () => {
  const presentado = (id: string) => ({
    id,
    objetivo: 'O1',
    nombre: 'Límites',
    icono: 'i1',
    pasos: ['P1'],
    instruccionesAutoexplicacion: [],
  });
  const sesion: Sesion = {
    tipo: 'practica',
    intercalada: false,
    elementos: [
      { tipo: 'ejemplo', ejemplo: presentado('E1') },
      { tipo: 'ejemplo', ejemplo: presentado('E2') },
      { tipo: 'ejemplo', ejemplo: presentado('E1') },
    ],
  };

  function entornoConSesion(): Entorno {
    const entorno = entornoCon();
    entorno.persona.estadoDe(DOMINIO).sesion.cambiar(sesionEnCursoDe(sesion));
    return entorno;
  }

  it('@AYUD-1.1 saca de la cola solo el primer ejemplo con ese id', () => {
    const entorno = entornoConSesion();
    expect(pedir(entorno, 'E1').ok).toBe(true);
    expect(ejemplosEnCola(entorno)).toStrictEqual(['E2', 'E1']);
  });

  it('@AYUD-1.1 conserva la sesión en curso tal como se inició', () => {
    const entorno = entornoConSesion();
    pedir(entorno, 'E2');
    expect(entorno.persona.estadoDe(DOMINIO).sesion.enCurso?.sesion).toBe(sesion);
  });

  it('@AYUD-1.2 un rechazo deja la cola como estaba', () => {
    const entorno = entornoConSesion();
    const antes = entorno.persona.estadoDe(DOMINIO).sesion.enCurso;
    expect(pedir(entorno, 'E1', 'O9').ok).toBe(false);
    expect(pedir(entorno, 'E3').ok).toBe(false);
    expect(entorno.persona.estadoDe(DOMINIO).sesion.enCurso).toBe(antes);
    expect(ejemplosEnCola(entorno)).toStrictEqual(['E1', 'E2', 'E1']);
  });

  it('@AYUD-1.3 un ejemplo sin pasos a la vista, rechazado, tampoco sale de la cola', () => {
    const entorno = conPasosRetirados(entornoConSesion(), 2);
    expect(pedir(entorno, 'E2').ok).toBe(false);
    expect(ejemplosEnCola(entorno)).toStrictEqual(['E1', 'E2', 'E1']);
  });
});
