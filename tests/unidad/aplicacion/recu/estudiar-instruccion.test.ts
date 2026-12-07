import { describe, expect, it } from 'vitest';
import { EstadoPersona, type Entorno, type EstadoDominio } from '../../../../src/aplicacion/comun/estado.ts';
import type { ElementoSesion, Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { estudiarInstruccion } from '../../../../src/aplicacion/recu/instrucciones.ts';
import { iniciarSesion } from '../../../../src/aplicacion/recu/practica.ts';
import { consultarSesion, sesionEnCursoDe } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { crearCasosDeAutoexplicaciones } from '../../../../src/aplicacion/ayud/casos-de-autoexplicaciones.ts';
import { colaInicial } from '../../../../src/dominio/recu/reintentos.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';
import { enTexto } from '../../dominio/recu/cola-en-texto.ts';

const DOMINIO = 'ficticio';

/** El entorno y el estado del dominio; con `diagnosticoTerminado` falso, el diagnóstico sigue pendiente. */
function montaje(diagnosticoTerminado = true) {
  const { ficheros } = ficherosEnMemoria();
  const objetivos = [objetivo('O1', [ejemplo('E1')]), objetivo('O2')];
  // Tres problemas de O1: el primero es la exploración de su primera sesión y los otros dejan sitio al ejemplo.
  const items = [problema('P1'), problema('P2'), problema('P3'), problema('Q1', undefined, 'O2')];
  escribirMesa(ficheros, mesaDe({}, { objetivos, items }), DOMINIO);
  const dependencias = dependenciasDePrueba(ficheros, () => ({ numero_prepreguntas: { valor: 0 } }));
  const entorno: Entorno = { dependencias, persona: new EstadoPersona() };
  const estado = entorno.persona.estadoDe(DOMINIO);
  if (diagnosticoTerminado) {
    estado.avance.cambiarFase(AHORA, 'intermedio');
  }
  return { entorno, estado };
}

const estudiar = (entorno: Entorno, objetivoPedido = 'O1', dominio = DOMINIO) =>
  estudiarInstruccion(entorno, { dominio, objetivo: objetivoPedido });

/** Una pieza de la sesión: su tipo y el id del objetivo (o del ejemplo). */
type Pieza = readonly ['instruccion' | 'autoexplicacion' | 'ejemplo', string];

function elementoDe([tipo, id]: Pieza): ElementoSesion {
  if (tipo === 'instruccion') return { tipo, instruccion: { objetivo: id, texto: `Instrucción de ${id}` } };
  if (tipo === 'autoexplicacion') return { tipo, objetivo: id };
  return { tipo, ejemplo: { id, objetivo: 'O1', pasos: ['P1'], instruccionesAutoexplicacion: [] } };
}

/** Pone en curso la primera sesión de O1 y de O2: sus dos instrucciones y autoexplicaciones, y el ejemplo de O1. */
function ponerSesionEnCurso(estado: EstadoDominio): void {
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

const cola = (estado: EstadoDominio): string[] => enTexto(estado.sesion.enCurso?.cola ?? colaInicial([]));

const COLA_ENTERA = ['<O1>', '(O1)', '[E1]', '<O2>', '(O2)'];

/** Los tipos de los elementos que da `consultarSesion`. */
function tiposDeLaSesion(entorno: Entorno): string[] {
  const consulta = consultarSesion(entorno, { dominio: DOMINIO });
  return consulta.ok ? consulta.valor.elementos.map((elemento) => elemento.tipo) : [];
}

describe('estudiarInstruccion: lo que acepta', () => {
  it('@AYUD-4 acepta y no devuelve nada', () => {
    const { entorno } = montaje();
    expect(estudiar(entorno)).toStrictEqual({ ok: true, valor: null });
  });

  it('@AYUD-4 sin sesión en curso acepta y no crea ninguna', () => {
    const { entorno, estado } = montaje();
    expect(estudiar(entorno)).toStrictEqual({ ok: true, valor: null });
    expect(estado.sesion.enCurso).toBeUndefined();
  });

  it('@AYUD-4 no registra respuestas ni autoexplicaciones', () => {
    const { entorno, estado } = montaje();
    ponerSesionEnCurso(estado);
    const intentosAntes = [...estado.respuestas.intentos];
    estudiar(entorno);
    expect(estado.respuestas.intentos).toStrictEqual(intentosAntes);
    expect(estado.autoexplicaciones.todas).toStrictEqual([]);
    expect(estado.autoexplicaciones.cambios).toBe(0);
  });
});

describe('estudiarInstruccion: la sesión en curso', () => {
  it('@AYUD-4 saca de la cola solo la instrucción del objetivo y deja lo demás en su sitio', () => {
    const { entorno, estado } = montaje();
    ponerSesionEnCurso(estado);
    expect(cola(estado)).toStrictEqual(COLA_ENTERA);
    estudiar(entorno);
    expect(cola(estado)).toStrictEqual(['(O1)', '[E1]', '<O2>', '(O2)']);
  });

  it('@AYUD-4 deja la sesión tal como estaba: solo cambia su cola', () => {
    const { entorno, estado } = montaje();
    ponerSesionEnCurso(estado);
    const antes = estado.sesion.enCurso?.sesion;
    estudiar(entorno);
    expect(estado.sesion.enCurso?.sesion).toBe(antes);
  });

  it('@AYUD-4 la instrucción de otro objetivo no sale', () => {
    const { entorno, estado } = montaje();
    ponerSesionEnCurso(estado);
    estudiar(entorno, 'O2');
    expect(cola(estado)).toStrictEqual(['<O1>', '(O1)', '[E1]', '(O2)']);
  });

  it('@AYUD-4 repetirla no cambia nada', () => {
    const { entorno, estado } = montaje();
    ponerSesionEnCurso(estado);
    estudiar(entorno);
    const trasLaPrimera = estado.sesion.enCurso;
    expect(estudiar(entorno)).toStrictEqual({ ok: true, valor: null });
    expect(cola(estado)).toStrictEqual(['(O1)', '[E1]', '<O2>', '(O2)']);
    expect(estado.sesion.enCurso).toStrictEqual(trasLaPrimera);
  });

  it('@AYUD-4 en una sesión iniciada de verdad, consultarla deja de dar la instrucción pero sigue dando la autoexplicación', () => {
    const { entorno, estado } = montaje();
    iniciarSesion(entorno, { dominio: DOMINIO, tipo: 'practica', objetivo: 'O1' });
    expect(tiposDeLaSesion(entorno).slice(1, 4)).toStrictEqual(['instruccion', 'autoexplicacion', 'ejemplo']);
    estudiar(entorno);
    const tipos = tiposDeLaSesion(entorno);
    expect(tipos).not.toContain('instruccion');
    expect(tipos.slice(1, 3)).toStrictEqual(['autoexplicacion', 'ejemplo']);
    expect(estado.autoexplicaciones.todas).toHaveLength(0);
  });

  it('@AYUD-4 después de estudiarla, escribir la autoexplicación saca la suya y no vuelve la instrucción', () => {
    const { entorno, estado } = montaje();
    ponerSesionEnCurso(estado);
    estudiar(entorno);
    crearCasosDeAutoexplicaciones(entorno).escribirAutoexplicacion({
      dominio: DOMINIO,
      objetivo: 'O1',
      texto: 'Porque hace falta A.',
    });
    expect(cola(estado)).toStrictEqual(['[E1]', '<O2>', '(O2)']);
  });
});

describe('estudiarInstruccion: lo que rechaza', () => {
  it('@AYUD-4 rechaza un objetivo que no existe en el campo objetivo y no toca la cola', () => {
    const { entorno, estado } = montaje();
    ponerSesionEnCurso(estado);
    expect(estudiar(entorno, 'O9')).toStrictEqual({
      ok: false,
      motivo: 'No existe el objetivo «O9» en este dominio.',
      campo: 'objetivo',
    });
    expect(cola(estado)).toStrictEqual(COLA_ENTERA);
  });

  it('rechaza un dominio que no es válido, con el campo dominio', () => {
    const { entorno } = montaje();
    expect(estudiar(entorno, 'O1', '../fuera')).toMatchObject({ ok: false, campo: 'dominio' });
  });

  it('rechaza un dominio que no se abre (sin contenido) y no crea sesión', () => {
    const { entorno } = montaje();
    expect(estudiar(entorno, 'O1', 'no-existe').ok).toBe(false);
    expect(entorno.persona.estadoDe('no-existe').sesion.enCurso).toBeUndefined();
  });

  it('@DIAG-1.1 mientras el diagnóstico está pendiente rechaza y no toca la cola', () => {
    const { entorno, estado } = montaje(false);
    ponerSesionEnCurso(estado);
    expect(estudiar(entorno)).toStrictEqual({
      ok: false,
      motivo: 'Primero hay que terminar el diagnóstico.',
    });
    expect(cola(estado)).toStrictEqual(COLA_ENTERA);
  });
});
