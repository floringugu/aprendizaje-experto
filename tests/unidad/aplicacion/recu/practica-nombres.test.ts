import { describe, expect, it } from 'vitest';
import type { ObjetivoContenido } from '../../../../src/aplicacion/comun/contenido.ts';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { ElementoSesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { iniciarSesion } from '../../../../src/aplicacion/recu/practica.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';

// El nombre y el icono con que la sesión de práctica enseña un objetivo (PANT-14.1, PANT-14.3): `iniciarSesion` los saca
// de la mesa del dominio y los pone en la instrucción, la autoexplicación y los ejemplos. Una propuesta de nombre sin
// aprobar, en el borrador, manda sobre el nombre aprobado; sin nombre de ninguna clase, sale el respaldo de la instrucción.

const DOMINIO = 'ficticio';
const PARAMETROS: ParametrosJson = { numero_prepreguntas: { valor: 0 } };
const PROPUESTA = { objetivo: 'O1', nombre: 'Propuesta', icono: 'i2' };
const O1_NOMBRADO: ObjetivoContenido = { ...objetivo('O1', [ejemplo('E1')]), nombre: 'Límites', icono: 'i1' };

interface Montaje {
  readonly delO1?: ObjetivoContenido;
  readonly conPropuesta?: boolean;
}

/** Un entorno en la fase intermedia (la que pide autoexplicación) con O1, su ejemplo y tres problemas. */
function entornoDePractica({ delO1 = O1_NOMBRADO, conPropuesta = false }: Montaje = {}): Entorno {
  const { ficheros } = ficherosEnMemoria();
  const items = [problema('P1'), problema('P2'), problema('P3')];
  const borrador = conPropuesta ? { propuestas_de_nombre: [PROPUESTA] } : {};
  escribirMesa(ficheros, mesaDe(borrador, { objetivos: [delO1], items }), DOMINIO);
  const persona = new EstadoPersona();
  persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'intermedio');
  return { persona, dependencias: dependenciasDePrueba(ficheros, () => PARAMETROS) };
}

/** Los elementos de la sesión de práctica de O1 que da `iniciarSesion`. */
function elementosDeLaSesion(entorno: Entorno): readonly ElementoSesion[] {
  const sesion = iniciarSesion(entorno, { dominio: DOMINIO, tipo: 'practica', objetivo: 'O1' });
  if (!sesion.ok) throw new Error(`Se esperaba éxito y fue un rechazo: ${sesion.motivo}`);
  return sesion.valor.elementos;
}

/** El nombre y el icono que llevan la instrucción, la autoexplicación y el ejemplo, por ese orden. */
function nombresDeLaSesion(entorno: Entorno) {
  const elementos = elementosDeLaSesion(entorno);
  const delTipo = (tipo: ElementoSesion['tipo']) => elementos.find((elemento) => elemento.tipo === tipo);
  const instruccion = delTipo('instruccion');
  const ejemploDeLaSesion = delTipo('ejemplo');
  return {
    instruccion: instruccion?.tipo === 'instruccion' ? instruccion.instruccion : undefined,
    autoexplicacion: delTipo('autoexplicacion'),
    ejemplo: ejemploDeLaSesion?.tipo === 'ejemplo' ? ejemploDeLaSesion.ejemplo : undefined,
  };
}

describe('iniciarSesion de práctica: el nombre y el icono del objetivo', () => {
  it('@PANT-14.1 la instrucción, la autoexplicación y el ejemplo llevan el nombre y el icono aprobados', () => {
    const { instruccion, autoexplicacion, ejemplo: delEjemplo } = nombresDeLaSesion(entornoDePractica());
    expect(instruccion).toMatchObject({
      objetivo: 'O1',
      nombre: 'Límites',
      icono: 'i1',
      descripcionDelDiagrama: 'Diagrama de la instrucción de Límites',
    });
    expect(autoexplicacion).toStrictEqual({ tipo: 'autoexplicacion', objetivo: 'O1', nombre: 'Límites', icono: 'i1' });
    expect(delEjemplo).toMatchObject({ id: 'E1', nombre: 'Límites', icono: 'i1' });
  });

  it('@PANT-14.1 una propuesta sin aprobar del borrador manda sobre el nombre aprobado', () => {
    const {
      instruccion,
      autoexplicacion,
      ejemplo: delEjemplo,
    } = nombresDeLaSesion(entornoDePractica({ conPropuesta: true }));
    expect(instruccion).toMatchObject({
      nombre: 'Propuesta',
      icono: 'i2',
      descripcionDelDiagrama: 'Diagrama de la instrucción de Propuesta',
    });
    expect(autoexplicacion).toMatchObject({ nombre: 'Propuesta', icono: 'i2' });
    expect(delEjemplo).toMatchObject({ nombre: 'Propuesta', icono: 'i2' });
  });

  it('@PANT-14.3 un objetivo sin nombre lleva el respaldo de su instrucción con el icono «tema-general»', () => {
    const sinNombre = objetivo('O1', [ejemplo('E1')]);
    const {
      instruccion,
      autoexplicacion,
      ejemplo: delEjemplo,
    } = nombresDeLaSesion(entornoDePractica({ delO1: sinNombre }));
    expect(instruccion).toMatchObject({
      nombre: 'Instrucción de O1',
      icono: 'tema-general',
      descripcionDelDiagrama: 'Diagrama de la instrucción de Instrucción de O1',
    });
    expect(autoexplicacion).toMatchObject({ nombre: 'Instrucción de O1', icono: 'tema-general' });
    expect(delEjemplo).toMatchObject({ nombre: 'Instrucción de O1', icono: 'tema-general' });
  });
});
