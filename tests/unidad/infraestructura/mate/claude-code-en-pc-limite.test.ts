import { describe, expect, it } from 'vitest';
import { LimiteDeUsoDeLaIa } from '../../../../src/aplicacion/mate/limite-de-uso.ts';
import {
  crear,
  crearPega,
  ENTREGA,
  pegaDeRedaccion,
  peticionTexto,
  rechazo,
  SECRETO,
  usarCarpetaDePrueba,
} from './claude-code-de-prueba.ts';

// El límite de uso en el adaptador de `ClaudeCode` (PANT, «Adaptadores»): se prueba con programas de pega, como
// en `claude-code-en-pc.test.ts`; los ayudantes comunes están en `claude-code-de-prueba.ts`.

usarCarpetaDePrueba();

describe('redactor.redactar: límite de uso', () => {
  // Texto que `claude` escribe al llegar al límite; el adaptador no debe repetir nada de esto en su error.
  const salidaDeLimite = (resultado: string) =>
    `echo '${JSON.stringify({ is_error: true, result: resultado, secreto: SECRETO }).replaceAll("'", `'\\''`)}'`;

  it.each([
    ['«usage limit» con código 0', 'Claude usage limit reached|123', 0],
    ['«5-hour limit» con código 0', '5-hour limit reached ∙ resets 3pm', 0],
    ['«usage limit» con código de salida 1', 'Claude usage limit reached|123', 1],
    ['«5-hour limit» con código de salida 1', '5-hour limit reached ∙ resets 3pm', 1],
    // El texto real de la CLI 2.1.337 (registros de esta máquina, 06-12-2026), con el nombre del límite en medio.
    ['el límite real de 5 horas', "You've hit your 5-hour limit · resets 10pm (Europe/Madrid)", 1],
    ['el límite real de 5 horas con código 0', "You've hit your 5-hour limit · resets 10pm (Europe/Madrid)", 0],
    ['el límite semanal', "You've hit your weekly limit · resets Mon 9am", 1],
  ])('rechaza con LimiteDeUsoDeLaIa si la salida dice %s', async (_caso, resultado, codigo) => {
    const claude = crear(crearPega([salidaDeLimite(resultado), `exit ${String(codigo)}`]));
    const error = await rechazo(claude);
    expect(error).toBeInstanceOf(LimiteDeUsoDeLaIa);
    expect(error.cause).toBeUndefined();
    expect(error.message).toBe(new LimiteDeUsoDeLaIa().message);
    expect(error.message).not.toContain(resultado);
    expect(error.message).not.toContain(SECRETO);
  });

  it('con is_error y otro result sigue siendo un Error genérico, sin el result en el mensaje', async () => {
    const error = await rechazo(crear(crearPega([salidaDeLimite(`fallo raro ${SECRETO}`)])));
    expect(error).not.toBeInstanceOf(LimiteDeUsoDeLaIa);
    expect(error.message).toMatch(/error/);
    expect(error.message).not.toContain(SECRETO);
  });

  it('con is_error y un result que no es texto sigue siendo un Error genérico', async () => {
    const salida = `echo '{"is_error":true,"result":{"usage limit":1}}'`;
    const error = await rechazo(crear(crearPega([salida])));
    expect(error).not.toBeInstanceOf(LimiteDeUsoDeLaIa);
  });

  it('con código distinto de 0 y una salida que no es JSON sigue el error de código', async () => {
    const error = await rechazo(crear(crearPega(['echo "usage limit reached"', 'exit 2'])));
    expect(error).not.toBeInstanceOf(LimiteDeUsoDeLaIa);
    expect(error.message).toMatch(/código 2/);
  });

  it('un aviso pasajero del servidor, que dice que no es el límite de la cuenta, no es LimiteDeUsoDeLaIa', async () => {
    const aviso = 'Server is temporarily limiting requests (not your usage limit)';
    const error = await rechazo(crear(crearPega([salidaDeLimite(aviso)])));
    expect(error).not.toBeInstanceOf(LimiteDeUsoDeLaIa);
  });

  it('con is_error falso, un result que dice «usage limit» y structured_output devuelve la entrega', async () => {
    const salida = JSON.stringify({
      is_error: false,
      result: 'Se acerca el usage limit',
      structured_output: ENTREGA,
    });
    expect(await crear(pegaDeRedaccion(salida)).redactor.redactar(peticionTexto)).toEqual(ENTREGA);
  });
});
