import { describe, expect, it } from 'vitest';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { EstadoDelExamen } from '../../../../src/aplicacion/tare/examen-final.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-examen.ts';
import { EN_CURSO, cuerpoDeLa, peticionDeTare } from './tare-de-prueba.ts';

// Las respuestas ya guardadas en un examen en curso (`examen.preguntas[i].respuesta`) en `GET /examen?dominio=<d>[&n=<k>]`
// (TARE-2.1, TARE-2.2): con `n` en rango, la pregunta sale con su respuesta; sin `n` válida, el examen se retoma donde se
// dejó. Con dobles de los casos de uso.

const CONSULTA = 'dominio=Micro+1';
const RESPUESTA_CERRADA = 'Inelástica';
const RESPUESTA_ABIERTA = 'Porque la demanda cambia mucho.';
const MARCADA = `<input type="radio" name="respuesta" value="${RESPUESTA_CERRADA}" checked>`;
const SIN_MARCAR = '<input type="radio" name="respuesta" value="Elástica">';
const ABIERTA_RELLENA = `<textarea id="respuesta-abierta" name="respuesta" rows="8">${RESPUESTA_ABIERTA}</textarea>`;
const RESUMEN = '<h2 id="titulo-examen">Micro 1</h2>';

/** El examen en curso de prueba (una cerrada y una abierta) con las respuestas guardadas que se digan, por posición. */
function conRespuestas(respuestas: readonly (string | undefined)[]): EstadoDelExamen {
  // `EN_CURSO` es un estado con dos formas posibles; este guarda solo cubre la entregada, que en el doble no ocurre.
  if (EN_CURSO.entregado) {
    return EN_CURSO;
  }
  const preguntas = EN_CURSO.examen.preguntas.map((pregunta, indice) => {
    const respuesta = respuestas[indice];
    return respuesta === undefined ? pregunta : { ...pregunta, respuesta };
  });
  return { entregado: false, examen: { ...EN_CURSO.examen, preguntas } };
}

/** El cuerpo de `GET /examen` con `resto` añadido a la consulta, con el examen que tenga esas respuestas. */
async function cuerpoCon(respuestas: readonly (string | undefined)[], resto: string): Promise<string> {
  const { peticion } = peticionDeTare({ estado: aceptar(conRespuestas(respuestas)) });
  return await cuerpoDeLa(pantalla, peticion, `${CONSULTA}${resto}`);
}

describe('con n en rango', () => {
  it('una cerrada ya respondida vuelve con su opción marcada (TARE-2.1)', async () => {
    const cuerpo = await cuerpoCon([RESPUESTA_CERRADA, RESPUESTA_ABIERTA], '&n=1');

    expect(cuerpo).toContain(MARCADA);
    expect(cuerpo).toContain(SIN_MARCAR);
    expect(cuerpo).toContain('Primera pregunta');
  });

  it('una abierta ya respondida vuelve con su texto dentro del cuadro (TARE-2.1)', async () => {
    const cuerpo = await cuerpoCon([RESPUESTA_CERRADA, RESPUESTA_ABIERTA], '&n=2');

    expect(cuerpo).toContain(ABIERTA_RELLENA);
    expect(cuerpo).toContain('Segunda pregunta');
  });

  it('una pregunta sin responder sale con el campo vacío, aunque otra tenga respuesta (TARE-2.1)', async () => {
    const cuerpo = await cuerpoCon([RESPUESTA_CERRADA, undefined], '&n=2');

    expect(cuerpo).toContain('<textarea id="respuesta-abierta" name="respuesta" rows="8"></textarea>');
    expect(cuerpo).not.toContain(RESPUESTA_CERRADA);
  });
});

describe('sin n válida', () => {
  it('con ninguna pregunta respondida, el resumen que lleva a la primera (TARE-2.1)', async () => {
    const cuerpo = await cuerpoCon([], '');

    expect(cuerpo).toContain(RESUMEN);
    expect(cuerpo).not.toContain('class="enunciado"');
  });

  it('con la primera respondida, la vista de la segunda, la primera sin responder (TARE-2.1)', async () => {
    const cuerpo = await cuerpoCon([RESPUESTA_CERRADA], '');

    expect(cuerpo).toContain('<h2 class="enunciado">Segunda pregunta</h2>');
    expect(cuerpo).toContain('<textarea id="respuesta-abierta" name="respuesta" rows="8"></textarea>');
    expect(cuerpo).not.toContain(RESUMEN);
  });

  it('con solo la segunda respondida, la vista de la primera, la primera sin responder (TARE-2.1)', async () => {
    const cuerpo = await cuerpoCon([undefined, RESPUESTA_ABIERTA], '');

    expect(cuerpo).toContain('<h2 class="enunciado">Primera pregunta</h2>');
    expect(cuerpo).not.toContain(RESUMEN);
  });

  it('con todas respondidas, la vista de la última con su respuesta (TARE-2.1)', async () => {
    const cuerpo = await cuerpoCon([RESPUESTA_CERRADA, RESPUESTA_ABIERTA], '');

    expect(cuerpo).toContain('<h2 class="enunciado">Segunda pregunta</h2>');
    expect(cuerpo).toContain(ABIERTA_RELLENA);
  });

  it.each([
    ['n cero', '&n=0'],
    ['n mayor que el total', '&n=3'],
    ['n con letras', '&n=abc'],
  ])('%s y con respuestas, también retoma el examen (TARE-2.1)', async (_caso, resto) => {
    const cuerpo = await cuerpoCon([RESPUESTA_CERRADA], resto);

    expect(cuerpo).toContain('<h2 class="enunciado">Segunda pregunta</h2>');
    expect(cuerpo).not.toContain(RESUMEN);
  });
});
