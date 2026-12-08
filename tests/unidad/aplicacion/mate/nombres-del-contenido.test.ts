import { describe, expect, it } from 'vitest';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { nombreEIconoDeCadaObjetivo } from '../../../../src/aplicacion/mate/nombres-del-contenido.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo, REGLAS_DE_PRUEBA } from '../comun/revision-fabricas.ts';

// «Con qué nombre y con qué icono se enseña este objetivo» para quien tiene el contenido a mano (PANT-14.1): la respuesta de
// `nombresDeLosObjetivos` sobre la mesa, y el respaldo de la instrucción (PANT-14.3) si la mesa no se puede leer o no
// trae el objetivo. Las pantallas lo piden una vez y miran cada objetivo en lo que devuelve.

const DOMINIO = 'ficticio';
const PARAMETROS: ParametrosJson = {
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_PRUEBA.maximo },
  catalogo_iconos_objetivo: { valor: REGLAS_DE_PRUEBA.catalogo },
};

const NOMBRADO: ObjetivoContenido = { ...objetivo('O1'), nombre: 'Límites', icono: 'i1' };
const SIN_NOMBRE = objetivo('O2');

function dependencias() {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, { objetivos: [NOMBRADO, SIN_NOMBRE] }), DOMINIO);
  return { ficheros, dependencias: dependenciasDePrueba(ficheros, () => PARAMETROS) };
}

describe('nombreEIconoDeCadaObjetivo', () => {
  it('@PANT-14.1 da el nombre y el icono aprobados de un objetivo que los tiene', () => {
    const nombreDe = nombreEIconoDeCadaObjetivo(dependencias().dependencias, DOMINIO, [NOMBRADO, SIN_NOMBRE]);
    expect(nombreDe('O1')).toStrictEqual({ nombre: 'Límites', icono: 'i1' });
  });

  it('@PANT-14.3 un objetivo sin nombre se nombra por su instrucción, con el icono «tema-general»', () => {
    const nombreDe = nombreEIconoDeCadaObjetivo(dependencias().dependencias, DOMINIO, [NOMBRADO, SIN_NOMBRE]);
    expect(nombreDe('O2')).toStrictEqual({ nombre: 'Instrucción de O2', icono: 'tema-general' });
  });

  it('una propuesta sin aprobar del borrador manda sobre el nombre aprobado', () => {
    const { ficheros, dependencias: deps } = dependencias();
    const propuesta = { objetivo: 'O1', nombre: 'Propuesta', icono: 'i1' };
    escribirMesa(
      ficheros,
      mesaDe({ propuestas_de_nombre: [propuesta] }, { objetivos: [NOMBRADO, SIN_NOMBRE] }),
      DOMINIO,
    );
    expect(nombreEIconoDeCadaObjetivo(deps, DOMINIO, [NOMBRADO])('O1')).toStrictEqual({
      nombre: 'Propuesta',
      icono: 'i1',
    });
  });

  it('@PANT-14.3 si la mesa no se puede leer, todos usan el respaldo de su instrucción', () => {
    const { ficheros, dependencias: deps } = dependencias();
    ficheros.escribir(`contenido/borradores/${DOMINIO}.json`, new TextEncoder().encode('esto no es JSON'));
    const nombreDe = nombreEIconoDeCadaObjetivo(deps, DOMINIO, [NOMBRADO, SIN_NOMBRE]);
    expect(nombreDe('O1')).toStrictEqual({ nombre: 'Instrucción de O1', icono: 'tema-general' });
  });

  it('un objetivo que no está en el contenido se nombra por su id con el respaldo, sin caerse', () => {
    const nombreDe = nombreEIconoDeCadaObjetivo(dependencias().dependencias, DOMINIO, [NOMBRADO]);
    expect(nombreDe('O9')).toStrictEqual({ nombre: 'O9', icono: 'tema-general' });
  });
});
