import { describe, expect, it } from 'vitest';

// Las redes del filtro se cargan al importar el módulo, y una red mal escrita lo rompe antes de que corra ningún
// test. Con un `import` de arriba el fallo sería de todo el fichero y no de un test; aquí el módulo se importa
// dentro del test, y una red mal escrita lo hace fallar (PANT-1.2).

describe('el módulo del filtro', () => {
  it('se carga con todas sus redes bien escritas y las usa', async () => {
    const filtro = await import('../../../src/interfaz/filtro.ts');
    expect(filtro.direccionPermitida('127.0.0.1')).toBe(true);
    expect(filtro.direccionPermitida('::1')).toBe(true);
    expect(filtro.esLoopback('::1')).toBe(true);
  });
});
