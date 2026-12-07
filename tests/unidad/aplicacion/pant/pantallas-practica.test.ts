import { describe, expect, it, vi } from 'vitest';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ContextoRespuesta, ElementoSesion, Sesion } from '../../../../src/aplicacion/comun/sesiones.ts';
import { crearCasosDeDominio } from '../../../../src/aplicacion/mast/casos-de-dominio.ts';
import { crearCasosDeEmparejamiento } from '../../../../src/aplicacion/pant/casos-de-emparejamiento.ts';
import { crearCasosDePantallas } from '../../../../src/aplicacion/pant/casos-de-pantallas.ts';
import type { ModeloDePractica } from '../../../../src/aplicacion/pant/pantallas.ts';
import { crearCasosDeSesiones } from '../../../../src/aplicacion/recu/casos-de-sesiones.ts';
import { presentar } from '../../../../src/aplicacion/recu/presentacion.ts';
import { esItemPendiente } from '../../../../src/dominio/recu/reintentos.ts';
import { consultarSesion, sesionEnCursoDe } from '../../../../src/aplicacion/recu/sesion-en-curso.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, item, mesaDe, objetivo, problema } from '../comun/revision-fabricas.ts';
import { TEMA_BASE } from './tema-de-prueba.ts';

// `consultarSesion` sigue siendo el de verdad. Solo se sustituye, en los tests que lo dicen, por una sesión hecha a
// mano: hoy no puede devolver el papel `previo` de un elemento (ver «el papel previo» más abajo).
vi.mock('../../../../src/aplicacion/recu/sesion-en-curso.ts', async (importarElOriginal) => {
  const original = await importarElOriginal<typeof import('../../../../src/aplicacion/recu/sesion-en-curso.ts')>();
  return { ...original, consultarSesion: vi.fn(original.consultarSesion) };
});

// La pantalla de la Sesión de práctica (PANT, `pant-pantallas`): lo que `abrirPantalla` devuelve para `practica`,
// con los casos de uso de verdad sobre un dominio de prueba en memoria. Ningún escenario de la feature cubre el
// modelo de la pantalla, así que cada test cita la regla en la que se apoya.

const DOMINIO = 'ficticio';

/** Los valores de config/parametros/ que usan las sesiones: un solo ítem entre un intento y su reintento. */
const PARAMETROS: ParametrosJson = {
  umbral_dominio: { valor: 0.85 },
  items_entre_intento_y_reintento: { valor: 1 },
  aciertos_para_cerrar_item_en_sesion: { valor: 1 },
};

/** I1 e I2 son del diagnóstico; I3, no. Todos con opciones «a» (correcta) y «b», y el feedback «Feedback». */
const ITEMS = [{ ...problema('I1'), diagnostico: true }, { ...problema('I2'), diagnostico: true }, problema('I3')];

/** Un dominio con un objetivo que tiene un ejemplo resuelto (delante del primer ítem de la práctica) y esos ítems. */
function preparar() {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1', [ejemplo('E1')])], items: ITEMS }), DOMINIO);
  const entorno: Entorno = {
    dependencias: dependenciasDePrueba(ficheros, () => PARAMETROS),
    persona: new EstadoPersona(),
  };
  const emparejamiento = crearCasosDeEmparejamiento(entorno);
  const clave = emparejamiento.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
  const emparejado = emparejamiento.emparejar({ clave });
  const dispositivo = emparejado.ok ? emparejado.valor.dispositivo : '';
  const casos = {
    ...crearCasosDeDominio(entorno),
    ...crearCasosDeSesiones(entorno),
    ...crearCasosDePantallas(entorno),
  };
  return { entorno, casos, dispositivo };
}

type Escena = ReturnType<typeof preparar>;

/** Una escena con el diagnóstico terminado: ahí se practica. */
function escenaDePractica(): Escena {
  const escena = preparar();
  escena.casos.terminarDiagnostico({ dominio: DOMINIO });
  return escena;
}

function abrir(escena: Escena, dominio = DOMINIO) {
  const { dispositivo, casos } = escena;
  return casos.abrirPantalla({ dispositivo, pantalla: 'practica', dominio });
}

/** El modelo de la Sesión de práctica; si `abrirPantalla` rechaza o da otra pantalla, el test falla con un error. */
function modeloAbierto(escena: Escena): ModeloDePractica {
  const resultado = abrir(escena);
  if (!resultado.ok) throw new Error(`Se esperaba el modelo y fue un rechazo: ${resultado.motivo}`);
  if (resultado.valor.pantalla !== 'practica')
    throw new Error(`Se esperaba la práctica y fue ${resultado.valor.pantalla}`);
  return resultado.valor;
}

/** Una respuesta: el ítem, el contexto con el que se responde y lo que se responde («a» es la correcta). */
type Respuesta = readonly [id: string, contexto: ContextoRespuesta, respuesta?: string];

/** La persona responde el ítem, sin declarar todavía la confianza. */
function responder(escena: Escena, [id, contexto, respuesta = 'a']: Respuesta): void {
  escena.casos.responderItem({ dominio: DOMINIO, item: id, contexto, respuesta });
}

/** La persona responde el ítem y declara su confianza: el intento queda registrado. */
function contestar(escena: Escena, respuesta: Respuesta): void {
  responder(escena, respuesta);
  escena.casos.declararConfianza({ dominio: DOMINIO, item: respuesta[0], confianza: 3 });
}

/** El modelo de una sesión que no tiene nada por presentar. */
const sinItems = (sesion: Sesion['tipo']): ModeloDePractica => ({
  pantalla: 'practica',
  tema: TEMA_BASE,
  dominio: DOMINIO,
  sesion,
  paso: { paso: 'sin_items' },
});

const practicar = (escena: Escena) =>
  escena.casos.iniciarSesion({ dominio: DOMINIO, tipo: 'practica', objetivo: 'O1' });

/** Inicia la práctica y estudia su instrucción y su ejemplo (E1 de O1, que va delante del primer ítem): lo siguiente es el ítem. */
function practicarTrasElEjemplo(escena: Escena): void {
  practicar(escena);
  estudiarLaInstruccion(escena);
  estudiarElEjemplo(escena);
}

/** La persona estudia la instrucción de O1: sale de la cola y la sesión sigue por lo que viene detrás (AYUD-4). */
function estudiarLaInstruccion(escena: Escena): void {
  escena.casos.estudiarInstruccion({ dominio: DOMINIO, objetivo: 'O1' });
}

/** La persona estudia el ejemplo E1: sale el primero que queda en la cola (la sesión lo repite delante de cada ítem). */
function estudiarElEjemplo(escena: Escena): void {
  escena.casos.estudiarEjemplo({ dominio: DOMINIO, objetivo: 'O1', ejemplo: 'E1' });
}

/**
 * Pone `sesion` como la sesión en curso, tal como la dejarían AYUD o INTE, que aún no inician las suyas. Los
 * ítems de `vuelven` quedan en su cola como reintentos: el reintento no sale de la sesión sino de su cola.
 */
function ponerSesion(escena: Escena, sesion: Sesion, vuelven: readonly string[] = []): void {
  const { cola } = sesionEnCursoDe(sesion);
  const pendientes = cola.pendientes.map((pendiente) =>
    esItemPendiente(pendiente) ? { ...pendiente, reintento: vuelven.includes(pendiente.item) } : pendiente,
  );
  escena.entorno.persona.estadoDe(DOMINIO).sesion.cambiar({ sesion, cola: { ...cola, pendientes } });
}

describe('abrirPantalla de la práctica: el dominio', () => {
  it('un dominio que no existe rechaza con su motivo', () => {
    expect(abrir(preparar(), 'no-existe')).toStrictEqual({ ok: false, motivo: 'No existe el dominio «no-existe».' });
  });

  it('un nombre que no vale como dominio rechaza señalando el campo', () => {
    expect(abrir(preparar(), '../fuera')).toMatchObject({ ok: false, campo: 'dominio' });
  });

  it('un dominio cuyo contenido no cumple el formato rechaza, también con el diagnóstico pendiente', () => {
    const escena = preparar();
    const { dependencias } = escena.entorno;
    dependencias.ficheros.escribir(`contenido/${DOMINIO}.json`, new TextEncoder().encode('{"dominio": "ficticio"}'));
    expect(abrir(escena)).toMatchObject({
      ok: false,
      motivo: expect.stringContaining('no cumple el formato') as string,
    });
  });
});

describe('abrirPantalla de la práctica: el diagnóstico pendiente (@DIAG-1.1)', () => {
  it('en un dominio que aún no se ha abierto, el primer ítem del diagnóstico es la pregunta', () => {
    const modelo = modeloAbierto(preparar());
    expect(modelo).toStrictEqual({
      pantalla: 'practica',
      tema: TEMA_BASE,
      dominio: DOMINIO,
      sesion: 'diagnostico',
      paso: {
        paso: 'pregunta',
        contexto: 'diagnostico',
        item: { id: 'I1', enunciado: 'Enunciado de I1', opciones: ['a', 'b'], acciones: ['responder'] },
      },
    });
  });

  it('@RECU-1.2 el ítem que se presenta no lleva la respuesta correcta ni el feedback', () => {
    const texto = JSON.stringify(modeloAbierto(preparar()));
    expect(texto).not.toMatch(/correcta|Feedback/);
  });

  it('@CALI-1.1 con la respuesta dada y sin confianza, el paso es la confianza, con esa respuesta', () => {
    const escena = preparar();
    responder(escena, ['I1', 'diagnostico', 'b']);
    expect(modeloAbierto(escena)).toMatchObject({
      sesion: 'diagnostico',
      paso: { paso: 'confianza', respuesta: 'b', item: { id: 'I1' } },
    });
  });

  it('@CALI-1.1 declarada la confianza, el ítem ya no está y sigue el siguiente', () => {
    const escena = preparar();
    contestar(escena, ['I1', 'diagnostico']);
    expect(modeloAbierto(escena)).toMatchObject({
      paso: { paso: 'pregunta', contexto: 'diagnostico', item: { id: 'I2' } },
    });
  });

  it('@RECU-6.8 un ítem del diagnóstico fallado no vuelve: tras responderlos todos no queda ninguno', () => {
    const escena = preparar();
    contestar(escena, ['I1', 'diagnostico', 'b']);
    contestar(escena, ['I2', 'diagnostico', 'a']);
    expect(modeloAbierto(escena)).toStrictEqual(sinItems('diagnostico'));
  });
});

describe('abrirPantalla de la práctica: sin sesión en curso (@RECU-6.7)', () => {
  it('con el diagnóstico terminado y sin sesión iniciada, no hay ítems', () => {
    expect(modeloAbierto(escenaDePractica())).toStrictEqual(sinItems('practica'));
  });

  it('terminar la sesión deja la pantalla sin ítems', () => {
    const escena = escenaDePractica();
    practicarTrasElEjemplo(escena);
    expect(modeloAbierto(escena).paso.paso).toBe('pregunta');
    escena.casos.terminarSesion({ dominio: DOMINIO });
    expect(modeloAbierto(escena).paso).toStrictEqual({ paso: 'sin_items' });
  });
});

describe('abrirPantalla de la práctica: una sesión iniciada (@RECU-6.1)', () => {
  it('presenta primero la instrucción, luego el ejemplo y, estudiado, el primer ítem con el contexto de práctica', () => {
    const escena = escenaDePractica();
    const iniciada = practicar(escena);
    expect(iniciada.ok && iniciada.valor.elementos[0]?.tipo).toBe('instruccion');
    expect(modeloAbierto(escena).paso).toMatchObject({ paso: 'instruccion', instruccion: { objetivo: 'O1' } });
    estudiarLaInstruccion(escena);
    expect(modeloAbierto(escena).paso).toMatchObject({ paso: 'ejemplo', ejemplo: { id: 'E1', objetivo: 'O1' } });
    estudiarElEjemplo(escena);
    expect(modeloAbierto(escena)).toMatchObject({
      sesion: 'practica',
      paso: { paso: 'pregunta', contexto: 'practica', item: { id: 'I1' } },
    });
  });

  it('con la respuesta dada y sin confianza, el paso es la confianza también en la práctica', () => {
    const escena = escenaDePractica();
    practicarTrasElEjemplo(escena);
    responder(escena, ['I1', 'practica', 'b']);
    expect(modeloAbierto(escena).paso).toMatchObject({ paso: 'confianza', respuesta: 'b', item: { id: 'I1' } });
  });

  it('el ítem fallado vuelve en su sitio, marcado: se presenta como reintento', () => {
    const escena = escenaDePractica();
    practicarTrasElEjemplo(escena);
    contestar(escena, ['I1', 'practica', 'b']);
    // Delante de cada ítem va el ejemplo; entre el intento y su reintento, un ítem (`items_entre_intento_y_reintento`).
    expect(modeloAbierto(escena).paso.paso).toBe('ejemplo');
    estudiarElEjemplo(escena);
    expect(modeloAbierto(escena).paso).toMatchObject({ paso: 'pregunta', contexto: 'practica', item: { id: 'I2' } });
    contestar(escena, ['I2', 'practica', 'a']);
    expect(modeloAbierto(escena).paso).toMatchObject({ paso: 'pregunta', contexto: 'reintento', item: { id: 'I1' } });
  });

  it('sin nada por presentar, no hay paso', () => {
    const escena = escenaDePractica();
    practicarTrasElEjemplo(escena);
    ['I1', 'I2', 'I3'].forEach((id, posicion) => {
      if (posicion > 0) estudiarElEjemplo(escena);
      contestar(escena, [id, 'practica', 'a']);
    });
    expect(modeloAbierto(escena)).toStrictEqual(sinItems('practica'));
  });
});

interface CasoDeContexto {
  readonly cual: string;
  readonly sesion: Pick<Sesion, 'tipo' | 'intercalada'>;
  /** Si el ítem vuelve en la sesión tras fallarlo (RECU-6). */
  readonly vuelve: boolean;
  readonly contexto: ContextoRespuesta;
}

const PRACTICA = { tipo: 'practica', intercalada: false } as const;
const MEZCLA = { tipo: 'practica', intercalada: true } as const;

// El ítem que vuelve gana a la mezcla, y la mezcla al tipo de la sesión.
const CONTEXTOS: readonly CasoDeContexto[] = [
  { cual: 'una práctica', sesion: PRACTICA, vuelve: false, contexto: 'practica' },
  { cual: 'un repaso', sesion: { tipo: 'repaso', intercalada: false }, vuelve: false, contexto: 'repaso' },
  { cual: 'una retención', sesion: { tipo: 'retencion', intercalada: false }, vuelve: false, contexto: 'retencion' },
  { cual: 'la mezcla (@INTE-5)', sesion: MEZCLA, vuelve: false, contexto: 'intercalado' },
  { cual: 'un repaso mezclado', sesion: { tipo: 'repaso', intercalada: true }, vuelve: false, contexto: 'intercalado' },
  { cual: 'un ítem que vuelve', sesion: PRACTICA, vuelve: true, contexto: 'reintento' },
  { cual: 'un ítem que vuelve en la mezcla', sesion: MEZCLA, vuelve: true, contexto: 'reintento' },
];

describe('abrirPantalla de la práctica: el contexto de la pregunta', () => {
  it.each(CONTEXTOS)('$cual se responde con el contexto $contexto', ({ sesion, vuelve, contexto }) => {
    const escena = escenaDePractica();
    // I3 es del objetivo y no del diagnóstico: el diagnóstico ya está terminado.
    const elementos: readonly ElementoSesion[] = [{ tipo: 'item', item: presentar(item('I3')) }];
    ponerSesion(escena, { ...sesion, elementos }, vuelve ? ['I3'] : []);
    const modelo = modeloAbierto(escena);
    expect(modelo.sesion).toBe(sesion.tipo);
    expect(modelo.paso).toMatchObject({ paso: 'pregunta', contexto, item: { id: 'I3' } });
  });

  it('una sesión de repaso sin ítems es una sesión que existe: su tipo sale, no el de «sin sesión»', () => {
    const escena = escenaDePractica();
    ponerSesion(escena, { tipo: 'repaso', intercalada: false, elementos: [] });
    expect(modeloAbierto(escena)).toMatchObject({ sesion: 'repaso', paso: { paso: 'sin_items' } });
  });

  it('@AYUD-6.2 una autoexplicación de un objetivo que no está en el contenido se salta: sin ella, no hay ítems', () => {
    const escena = escenaDePractica();
    const elementos: readonly ElementoSesion[] = [{ tipo: 'autoexplicacion', objetivo: 'O9' }];
    ponerSesion(escena, { ...PRACTICA, elementos });
    expect(modeloAbierto(escena).paso).toStrictEqual({ paso: 'sin_items' });
  });

  it('@AYUD-6.2 una autoexplicación de un objetivo del contenido es el paso, con la instrucción del contenido', () => {
    const escena = escenaDePractica();
    const elementos: readonly ElementoSesion[] = [{ tipo: 'autoexplicacion', objetivo: 'O1' }];
    ponerSesion(escena, { ...PRACTICA, elementos });
    expect(modeloAbierto(escena).paso).toStrictEqual({
      paso: 'autoexplicacion',
      instruccion: { objetivo: 'O1', texto: 'Instrucción de O1' },
    });
  });
});

// El papel previo (`previo`) de un elemento lo pondrán la exploración y las prepreguntas (AYUD-5, AYUD-8), que aún
// no se inician, y `consultarSesion` reconstruye hoy cada ítem de la cola sin él (`elementosPorPresentar`). Así que
// aquí la sesión que da `consultarSesion` se pone a mano: se prueba cómo la lee la pantalla, no cómo la arma RECU.
describe('abrirPantalla de la práctica: el papel previo', () => {
  const previo = (
    marcas: Partial<Extract<ElementoSesion, { tipo: 'item' }>>,
    sesion: CasoDeContexto['sesion'] = PRACTICA,
  ): ModeloDePractica => {
    const escena = escenaDePractica();
    const elementos: readonly ElementoSesion[] = [{ tipo: 'item', item: presentar(item('I3')), ...marcas }];
    vi.mocked(consultarSesion).mockReturnValueOnce(aceptar({ ...sesion, elementos }));
    return modeloAbierto(escena);
  };

  it.each(['exploracion', 'prepregunta'] as const)('@AYUD-5 @AYUD-8 un elemento %s tiene ese contexto', (papel) => {
    expect(previo({ previo: papel }).paso).toMatchObject({ paso: 'pregunta', contexto: papel, item: { id: 'I3' } });
  });

  it('el papel previo gana a la mezcla', () => {
    expect(previo({ previo: 'exploracion' }, MEZCLA).paso).toMatchObject({ contexto: 'exploracion' });
  });

  it('el ítem que vuelve gana al papel previo', () => {
    expect(previo({ previo: 'exploracion', reintento: true }).paso).toMatchObject({ contexto: 'reintento' });
  });
});

describe('abrirPantalla de la práctica: el ítem en curso (@MATE-7.1)', () => {
  const enCurso = (escena: Escena, id: string) => escena.entorno.persona.estadoDe(DOMINIO).respuestas.enCurso(id);

  it('el ítem que se presenta queda en curso, y el siguiente no', () => {
    const escena = preparar();
    expect(enCurso(escena, 'I1')).toBe(false);
    modeloAbierto(escena);
    expect(enCurso(escena, 'I1')).toBe(true);
    expect(enCurso(escena, 'I2')).toBe(false);
  });

  it('abrirla otra vez da lo mismo y no cambia el progreso que se guarda', () => {
    const escena = preparar();
    const primera = modeloAbierto(escena);
    const cambios = escena.entorno.persona.cambios;
    expect(modeloAbierto(escena)).toStrictEqual(primera);
    expect(escena.entorno.persona.cambios).toBe(cambios);
  });

  it('el paso de la confianza también deja el ítem en curso', () => {
    const escena = preparar();
    responder(escena, ['I1', 'diagnostico']);
    modeloAbierto(escena);
    expect(enCurso(escena, 'I1')).toBe(true);
  });

  it('si `presentarItem` rechaza el ítem, rechaza con su motivo y no deja nada en curso', () => {
    const escena = escenaDePractica();
    const fantasma = { ...presentar(item('Z9')) };
    const elementos: readonly ElementoSesion[] = [{ tipo: 'item', item: fantasma }];
    escena.entorno.persona
      .estadoDe(DOMINIO)
      .sesion.cambiar(sesionEnCursoDe({ tipo: 'practica', intercalada: false, elementos }));
    expect(abrir(escena)).toStrictEqual({ ok: false, motivo: 'No existe el ítem Z9.' });
    expect(enCurso(escena, 'Z9')).toBe(false);
  });
});
