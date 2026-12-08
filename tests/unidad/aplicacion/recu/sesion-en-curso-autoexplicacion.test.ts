import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ElementoSesion, Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { consultarSesion, sesionEnCursoDe } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { colaInicial, colaTrasAutoexplicar } from '../../../../src/dominio/recu/reintentos.ts';
import { enTexto } from '../../dominio/recu/cola-en-texto.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';

// La autoexplicación en la sesión en curso (AYUD-6.6, AYUD-6.7, AYUD-6.8): `sesionEnCursoDe` la pone en la cola
// y `consultarSesion` la da mientras no se escriba, entre la instrucción y el ejemplo.

const DOMINIO = 'ficticio';

// Nombres de prueba sencillos: el de cada objetivo y el icono que se enseñan (PANT-14.1).
const instruccion = (id: string): ElementoSesion => ({
  tipo: 'instruccion',
  instruccion: {
    objetivo: id,
    nombre: `Nombre de ${id}`,
    icono: 'i1',
    texto: `Instrucción de ${id}`,
    descripcionDelDiagrama: `Diagrama de la instrucción de Nombre de ${id}`,
  },
});
const autoexplicacion = (id: string): ElementoSesion => ({
  tipo: 'autoexplicacion',
  objetivo: id,
  nombre: `Nombre de ${id}`,
  icono: 'i1',
});
const ejemploDe = (id: string, objetivoDelEjemplo: string): ElementoSesion => ({
  tipo: 'ejemplo',
  ejemplo: {
    id,
    objetivo: objetivoDelEjemplo,
    nombre: `Nombre de ${objetivoDelEjemplo}`,
    icono: 'i1',
    pasos: ['P1'],
    instruccionesAutoexplicacion: [],
  },
});
const itemDe = (id: string): ElementoSesion => ({
  tipo: 'item',
  item: { id, enunciado: `Enunciado de ${id}`, acciones: ['responder'] },
});

const sesionDe = (...elementos: ElementoSesion[]): Sesion => ({ tipo: 'practica', intercalada: false, elementos });

/** La primera sesión de O4 y de O5: cada una con su instrucción, su autoexplicación y su ejemplo, y un ítem al final. */
const SESION = sesionDe(
  instruccion('O4'),
  autoexplicacion('O4'),
  ejemploDe('E1', 'O4'),
  instruccion('O5'),
  autoexplicacion('O5'),
  ejemploDe('E2', 'O5'),
  itemDe('I1'),
);

describe('sesionEnCursoDe con autoexplicación', () => {
  it('@AYUD-6.6 pone {autoexplicacion: objetivo} en la cola, en el sitio que tiene en la sesión', () => {
    expect(enTexto(sesionEnCursoDe(SESION).cola)).toStrictEqual(['<O4>', '(O4)', '[E1]', '<O5>', '(O5)', '[E2]', 'I1']);
  });

  it('@AYUD-6.6 la entrada de la cola es exactamente la autoexplicación del objetivo', () => {
    const { pendientes } = sesionEnCursoDe(sesionDe(autoexplicacion('O4'))).cola;
    expect(pendientes).toStrictEqual([{ autoexplicacion: 'O4' }]);
  });

  it('@AYUD-6.6 conserva la sesión tal cual y deja los aciertos de la cola vacíos', () => {
    const iniciada = sesionEnCursoDe(SESION);
    expect(iniciada.sesion).toBe(SESION);
    expect(iniciada.cola.aciertos.size).toBe(0);
  });

  it('@AYUD-6.2 una sesión sin autoexplicación no la tiene en la cola', () => {
    const iniciada = sesionEnCursoDe(sesionDe(instruccion('O4'), ejemploDe('E1', 'O4'), itemDe('I1')));
    expect(enTexto(iniciada.cola)).toStrictEqual(['<O4>', '[E1]', 'I1']);
  });
});

/** Un entorno con el dominio guardado y el diagnóstico terminado, para que `consultarSesion` dé la sesión en curso. */
function entornoConSesion(sesion: Sesion = SESION): Entorno {
  const { ficheros } = ficherosEnMemoria();
  const objetivos = [objetivo('O4'), objetivo('O5')];
  escribirMesa(ficheros, mesaDe({}, { objetivos, items: [problema('I1', undefined, 'O4')] }), DOMINIO);
  const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
  const estado = entorno.persona.estadoDe(DOMINIO);
  estado.avance.cambiarFase(AHORA, 'intermedio');
  estado.sesion.cambiar(sesionEnCursoDe(sesion));
  return entorno;
}

function consultada(entorno: Entorno): readonly ElementoSesion[] {
  const resultado = consultarSesion(entorno, { dominio: DOMINIO });
  if (!resultado.ok) throw new Error(`Se esperaba la sesión y se rechazó: ${resultado.motivo}`);
  return resultado.valor.elementos;
}

describe('consultarSesion con autoexplicación', () => {
  it('@AYUD-6.7 devuelve cada elemento tal como estaba en la sesión, la autoexplicación entre la instrucción y el ejemplo', () => {
    const elementos = consultada(entornoConSesion());
    expect(elementos).toStrictEqual(SESION.elementos);
    expect(elementos.slice(0, 3).map((elemento) => elemento.tipo)).toStrictEqual([
      'instruccion',
      'autoexplicacion',
      'ejemplo',
    ]);
    expect(elementos[1]).toBe(SESION.elementos[1]);
  });

  it('@AYUD-6.8 cada autoexplicación es la de su objetivo', () => {
    const elementos = consultada(entornoConSesion());
    expect(elementos.filter((elemento) => elemento.tipo === 'autoexplicacion')).toStrictEqual([
      autoexplicacion('O4'),
      autoexplicacion('O5'),
    ]);
  });

  it('@AYUD-6.8 deja de devolverla cuando sale de la cola, y solo esa', () => {
    const entorno = entornoConSesion();
    const estado = entorno.persona.estadoDe(DOMINIO);
    const enCurso = estado.sesion.enCurso;
    if (enCurso === undefined) throw new Error('El entorno de prueba tiene una sesión en curso');
    estado.sesion.cambiar({ ...enCurso, cola: colaTrasAutoexplicar(enCurso.cola, 'O4') });
    expect(consultada(entorno).map((elemento) => elemento.tipo)).toStrictEqual([
      'instruccion',
      'ejemplo',
      'instruccion',
      'autoexplicacion',
      'ejemplo',
      'item',
    ]);
    expect(consultada(entorno)).toContainEqual(autoexplicacion('O5'));
  });

  it('@AYUD-6.8 una petición de la cola que no está en la sesión no devuelve ningún elemento', () => {
    const entorno = entornoConSesion(sesionDe(instruccion('O4'), itemDe('I1')));
    const estado = entorno.persona.estadoDe(DOMINIO);
    const enCurso = estado.sesion.enCurso;
    if (enCurso === undefined) throw new Error('El entorno de prueba tiene una sesión en curso');
    const cola = colaInicial([{ instruccion: 'O4' }, { autoexplicacion: 'O9' }, 'I1']);
    estado.sesion.cambiar({ ...enCurso, cola });
    expect(consultada(entorno).map((elemento) => elemento.tipo)).toStrictEqual(['instruccion', 'item']);
  });
});
