import { EstadoPersona, type Entorno, type EstadoDominio } from '../../../../src/aplicacion/comun/estado.ts';
import type { ElementoSesion, Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { sesionEnCursoDe } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { colaInicial } from '../../../../src/dominio/recu/reintentos.ts';
import { enTexto } from '../../dominio/recu/cola-en-texto.ts';
import { AHORA, dependenciasDePrueba } from './dependencias-de-prueba.ts';
import { ficherosEnMemoria } from './ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, mesaDe, objetivo, problema } from './revision-fabricas.ts';

// Lo que comparten los tests de las acciones que toman una pieza de la primera sesión (la instrucción que se estudia,
// la autoexplicación que se escribe): un dominio de dos objetivos y su sesión en curso a mano.

const DOMINIO_DE_DOS_OBJETIVOS = 'ficticio';

/** El entorno de un dominio con O1 (con el ejemplo E1) y O2; `ahora` cambia el reloj. La fase la pone quien llama. */
export function entornoDeDosObjetivos(ahora: () => Date = () => AHORA): Entorno {
  const { ficheros } = ficherosEnMemoria();
  const objetivos = [objetivo('O1', [ejemplo('E1')]), objetivo('O2')];
  // Tres problemas de O1: el primero es la exploración de su primera sesión y los otros dejan sitio al ejemplo.
  const items = [problema('P1'), problema('P2'), problema('P3'), problema('Q1', undefined, 'O2')];
  escribirMesa(ficheros, mesaDe({}, { objetivos, items }), DOMINIO_DE_DOS_OBJETIVOS);
  const dependencias = {
    ...dependenciasDePrueba(ficheros, () => ({ numero_prepreguntas: { valor: 0 } })),
    reloj: { ahora },
  };
  return { dependencias, persona: new EstadoPersona() };
}

/** Una pieza de la sesión: su tipo y el id del objetivo (o del ejemplo). */
type Pieza = readonly ['instruccion' | 'autoexplicacion' | 'ejemplo', string];

function elementoDe([tipo, id]: Pieza): ElementoSesion {
  const nombre = `Nombre de ${id}`;
  if (tipo === 'instruccion') {
    const descripcionDelDiagrama = `Diagrama de la instrucción de ${nombre}`;
    return {
      tipo,
      instruccion: { objetivo: id, nombre, icono: 'i1', texto: `Instrucción de ${id}`, descripcionDelDiagrama },
    };
  }
  if (tipo === 'autoexplicacion') return { tipo, objetivo: id, nombre, icono: 'i1' };
  const ejemplo = {
    id,
    objetivo: 'O1',
    nombre: 'Nombre de O1',
    icono: 'i1',
    pasos: ['P1'],
    instruccionesAutoexplicacion: [],
  };
  return { tipo, ejemplo };
}

/** Pone en curso la primera sesión de O1 y de O2: sus dos instrucciones y autoexplicaciones, y el ejemplo de O1. */
export function ponerSesionEnCurso(estado: EstadoDominio): void {
  const piezas: Pieza[] = [
    ['instruccion', 'O1'],
    ['autoexplicacion', 'O1'],
    ['ejemplo', 'E1'],
    ['instruccion', 'O2'],
    ['autoexplicacion', 'O2'],
  ];
  const sesion: Sesion = { tipo: 'practica', intercalada: false, elementos: piezas.map(elementoDe) };
  estado.sesion.cambiar(sesionEnCursoDe(sesion));
}

/** La cola de la sesión en curso, en el texto de `enTexto`. */
export const cola = (estado: EstadoDominio): string[] => enTexto(estado.sesion.enCurso?.cola ?? colaInicial([]));
