import { describe, expect, it, vi } from 'vitest';
import { crearCasosDeAutoexplicaciones } from '../../../../src/aplicacion/ayud/casos-de-autoexplicaciones.ts';
import { EstadoPersona, type Entorno, type EstadoDominio } from '../../../../src/aplicacion/comun/estado.ts';
import type { ElementoSesion, Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { iniciarSesion } from '../../../../src/aplicacion/recu/practica.ts';
import { consultarSesion, sesionEnCursoDe } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';
import { colaInicial } from '../../../../src/dominio/recu/reintentos.ts';
import { enTexto } from '../../dominio/recu/cola-en-texto.ts';

const DOMINIO = 'ficticio';
const PRIMERA = new Date('2026-03-02T10:00:00Z');
const SEGUNDA = new Date('2026-03-02T10:05:00Z');
const TEXTO = 'Porque hace falta A.';

const MOTIVO_TEXTO_VACIO = 'Escribe algo con tus palabras para seguir.';

/** Las tres cosas que el caso de uso toca o no debe tocar: el entorno, el estado del dominio y el caso. */
function montaje(ahora: () => Date = () => AHORA) {
  const { ficheros } = ficherosEnMemoria();
  const objetivos = [objetivo('O1', [ejemplo('E1')]), objetivo('O2')];
  // Tres problemas de O1: el primero es la exploración de su primera sesión y los otros dejan sitio al ejemplo.
  const items = [problema('P1'), problema('P2'), problema('P3'), problema('Q1', undefined, 'O2')];
  escribirMesa(ficheros, mesaDe({}, { objetivos, items }), DOMINIO);
  const dependencias = {
    ...dependenciasDePrueba(ficheros, () => ({ numero_prepreguntas: { valor: 0 } })),
    reloj: { ahora },
  };
  const entorno: Entorno = { dependencias, persona: new EstadoPersona() };
  const estado = entorno.persona.estadoDe(DOMINIO);
  estado.avance.cambiarFase(AHORA, 'intermedio');
  return { entorno, estado, casos: crearCasosDeAutoexplicaciones(entorno) };
}

const escribir = (casos: ReturnType<typeof montaje>['casos'], texto: string, objetivoPedido = 'O1') =>
  casos.escribirAutoexplicacion({ dominio: DOMINIO, objetivo: objetivoPedido, texto });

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

describe('escribirAutoexplicacion: lo que acepta y apunta', () => {
  it('@AYUD-6.3 acepta y no devuelve nada: ni feedback ni valor', () => {
    const { casos } = montaje();
    expect(escribir(casos, TEXTO)).toStrictEqual({ ok: true, valor: null });
  });

  it('@AYUD-6.3 apunta el objetivo, el texto y la fecha del reloj en el momento de escribir', () => {
    const ahora = vi.fn<() => Date>().mockReturnValueOnce(PRIMERA).mockReturnValueOnce(SEGUNDA);
    const { casos, estado } = montaje(ahora);
    escribir(casos, TEXTO);
    escribir(casos, 'Y porque sí.', 'O2');
    expect(estado.autoexplicaciones.todas).toStrictEqual([
      { fecha: PRIMERA, objetivo: 'O1', texto: TEXTO },
      { fecha: SEGUNDA, objetivo: 'O2', texto: 'Y porque sí.' },
    ]);
  });

  it.each(['  Porque hace falta A.\n  ', 'No sé.', '  No sé.  '])(
    '@AYUD-6.4 guarda el texto %j tal cual, sin recortarlo ni corregirlo',
    (texto) => {
      const { casos, estado } = montaje();
      expect(escribir(casos, texto).ok).toBe(true);
      expect(estado.autoexplicaciones.todas.map((escrita) => escrita.texto)).toStrictEqual([texto]);
    },
  );

  it('@AYUD-6.3 escribir dos veces la del mismo objetivo apunta las dos, en orden', () => {
    const { casos, estado } = montaje();
    escribir(casos, 'Primera.');
    escribir(casos, 'Segunda.');
    expect(estado.autoexplicaciones.todas.map((escrita) => escrita.texto)).toStrictEqual(['Primera.', 'Segunda.']);
    expect(estado.autoexplicaciones.cambios).toBe(2);
  });
});

describe('escribirAutoexplicacion: lo que rechaza', () => {
  it.each(['', '   ', '\n\t '])('@AYUD-6.8 rechaza el texto %j en el campo texto y no registra nada', (texto) => {
    const { casos, estado } = montaje();
    expect(escribir(casos, texto)).toStrictEqual({ ok: false, motivo: MOTIVO_TEXTO_VACIO, campo: 'texto' });
    expect(estado.autoexplicaciones.todas).toStrictEqual([]);
    expect(estado.autoexplicaciones.cambios).toBe(0);
  });

  it('@AYUD-6.8 rechaza un objetivo que no existe en el campo objetivo y no registra nada', () => {
    const { casos, estado } = montaje();
    expect(escribir(casos, TEXTO, 'O9')).toStrictEqual({
      ok: false,
      motivo: 'No existe el objetivo «O9» en este dominio.',
      campo: 'objetivo',
    });
    expect(estado.autoexplicaciones.todas).toStrictEqual([]);
  });

  it('@AYUD-6.8 con el objetivo inexistente y el texto vacío, señala primero el objetivo', () => {
    const { casos } = montaje();
    expect(escribir(casos, '', 'O9')).toMatchObject({ ok: false, campo: 'objetivo' });
  });

  it('rechaza un dominio que no es válido, con el campo dominio', () => {
    const { casos } = montaje();
    const resultado = casos.escribirAutoexplicacion({ dominio: '../fuera', objetivo: 'O1', texto: TEXTO });
    expect(resultado).toMatchObject({ ok: false, campo: 'dominio' });
  });

  it('rechaza un dominio que no se abre (sin contenido) y no apunta nada en él', () => {
    const { casos, entorno } = montaje();
    const resultado = casos.escribirAutoexplicacion({ dominio: 'no-existe', objetivo: 'O1', texto: TEXTO });
    expect(resultado.ok).toBe(false);
    expect(entorno.persona.estadoDe('no-existe').autoexplicaciones.cambios).toBe(0);
  });

  it('apunta en el dominio pedido y no en otro', () => {
    const { casos, estado, entorno } = montaje();
    escribir(casos, TEXTO);
    expect(estado.autoexplicaciones.cambios).toBe(1);
    expect(entorno.persona.estadoDe('otro').autoexplicaciones.cambios).toBe(0);
  });
});

describe('escribirAutoexplicacion: lo que no cuenta', () => {
  it('@AYUD-6.4 no escribe ninguna respuesta, no cambia los pasos retirados ni la fase', () => {
    const { casos, estado } = montaje();
    estado.ayuda.fijar(new Map([['O1', 2]]));
    const intentosAntes = [...estado.respuestas.intentos];
    escribir(casos, TEXTO);
    expect(estado.respuestas.intentos).toStrictEqual(intentosAntes);
    expect(estado.ayuda.pasosRetiradosDe('O1')).toBe(2);
    expect(estado.avance.fase).toBe('intermedio');
    expect(estado.avance.cambiosFase).toHaveLength(1);
    expect(estado.avance.cambiosDominado).toHaveLength(0);
  });
});

describe('escribirAutoexplicacion: la sesión en curso', () => {
  it('@AYUD-6.8 saca de la cola la petición del objetivo, y deja lo demás en su sitio', () => {
    const { casos, estado } = montaje();
    ponerSesionEnCurso(estado);
    expect(cola(estado)).toStrictEqual(['<O1>', '(O1)', '[E1]', '<O2>', '(O2)']);
    escribir(casos, TEXTO);
    expect(cola(estado)).toStrictEqual(['<O1>', '[E1]', '<O2>', '(O2)']);
  });

  it('@AYUD-6.8 deja la sesión tal como estaba: solo cambia su cola', () => {
    const { casos, estado } = montaje();
    ponerSesionEnCurso(estado);
    const antes = estado.sesion.enCurso?.sesion;
    escribir(casos, TEXTO);
    expect(estado.sesion.enCurso?.sesion).toBe(antes);
  });

  it('@AYUD-6.8 la autoexplicación de otro objetivo no saca la de este', () => {
    const { casos, estado } = montaje();
    ponerSesionEnCurso(estado);
    escribir(casos, TEXTO, 'O2');
    expect(cola(estado)).toStrictEqual(['<O1>', '(O1)', '[E1]', '<O2>']);
  });

  it('@AYUD-6.8 no la saca si el texto se rechaza, y la sesión sigue pidiéndola', () => {
    const { casos, estado, entorno } = montaje();
    ponerSesionEnCurso(estado);
    expect(escribir(casos, '   ').ok).toBe(false);
    expect(escribir(casos, TEXTO, 'O9').ok).toBe(false);
    expect(cola(estado)).toStrictEqual(['<O1>', '(O1)', '[E1]', '<O2>', '(O2)']);
    const consulta = consultarSesion(entorno, { dominio: DOMINIO });
    expect(consulta.ok && consulta.valor.elementos.map((elemento) => elemento.tipo)).toStrictEqual([
      'instruccion',
      'autoexplicacion',
      'ejemplo',
      'instruccion',
      'autoexplicacion',
    ]);
  });

  it('@AYUD-6.8 escribirla otra vez cuando ya salió de la cola no cambia la sesión, pero se apunta', () => {
    const { casos, estado } = montaje();
    ponerSesionEnCurso(estado);
    escribir(casos, 'Primera.');
    escribir(casos, 'Segunda.');
    expect(cola(estado)).toStrictEqual(['<O1>', '[E1]', '<O2>', '(O2)']);
    expect(estado.autoexplicaciones.cambios).toBe(2);
  });

  it('@AYUD-6.8 funciona sin sesión en curso, y no crea ninguna', () => {
    const { casos, estado } = montaje();
    expect(escribir(casos, TEXTO)).toStrictEqual({ ok: true, valor: null });
    expect(estado.sesion.enCurso).toBeUndefined();
    expect(estado.autoexplicaciones.cambios).toBe(1);
  });

  it('@AYUD-6.8 en una sesión iniciada de verdad, consultarla deja de dar la autoexplicación y da el ejemplo', () => {
    const { casos, estado, entorno } = montaje();
    iniciarSesion(entorno, { dominio: DOMINIO, tipo: 'practica', objetivo: 'O1' });
    const tipos = () => {
      const consulta = consultarSesion(entorno, { dominio: DOMINIO });
      return consulta.ok ? consulta.valor.elementos.map((elemento) => elemento.tipo) : [];
    };
    expect(tipos().slice(1, 4)).toStrictEqual(['instruccion', 'autoexplicacion', 'ejemplo']);
    escribir(casos, TEXTO);
    expect(tipos().slice(1, 3)).toStrictEqual(['instruccion', 'ejemplo']);
    expect(tipos()).not.toContain('autoexplicacion');
    expect(estado.autoexplicaciones.todas).toHaveLength(1);
  });
});
