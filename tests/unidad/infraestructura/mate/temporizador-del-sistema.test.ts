import { describe, expect, it } from 'vitest';
import { crearTemporizadorDelSistema } from '../../../../src/infraestructura/mate/temporizador-del-sistema.ts';

// El temporizador de producción: se prueba con esperas reales y cortas.

const ESPERA_CORTA_MS = 20;
const MARGEN_MS = 80;

function esperar(milisegundos: number): Promise<void> {
  return new Promise((resolver) => {
    setTimeout(resolver, milisegundos);
  });
}

describe('crearTemporizadorDelSistema', () => {
  it('ejecuta la acción una sola vez cuando pasa el tiempo', async () => {
    let veces = 0;
    crearTemporizadorDelSistema().programar(ESPERA_CORTA_MS, () => {
      veces += 1;
    });
    expect(veces).toBe(0);
    await esperar(ESPERA_CORTA_MS + MARGEN_MS);
    expect(veces).toBe(1);
  });

  it('no ejecuta la acción si se cancela antes, y cancelar dos veces no hace nada', async () => {
    let veces = 0;
    const cancelar = crearTemporizadorDelSistema().programar(ESPERA_CORTA_MS, () => {
      veces += 1;
    });
    cancelar();
    cancelar();
    await esperar(ESPERA_CORTA_MS + MARGEN_MS);
    expect(veces).toBe(0);
  });

  it('cancelar después de que la acción haya corrido no hace nada', async () => {
    let veces = 0;
    const cancelar = crearTemporizadorDelSistema().programar(ESPERA_CORTA_MS, () => {
      veces += 1;
    });
    await esperar(ESPERA_CORTA_MS + MARGEN_MS);
    cancelar();
    expect(veces).toBe(1);
  });
});
