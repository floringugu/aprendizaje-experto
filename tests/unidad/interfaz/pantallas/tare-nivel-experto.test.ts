import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-nivel-experto.ts';
import {
  CONSULTA_HOSTIL,
  NIVEL_SIN_CUMPLIR,
  cuerpoDeLa,
  esperarElMotivo,
  esperarEscapado,
  esperarLaRuta,
  esperarRechazoSinLlamar,
  pedirA,
  peticionDeTare,
} from './tare-de-prueba.ts';

// La pantalla del nivel experto (TARE-3): `GET /nivel-experto?dominio=<d>`, sin estado propio.

describe('la ruta', () => {
  it('es /nivel-experto y no tiene acciones (TARE-3.1)', () => {
    esperarLaRuta(pantalla, '/nivel-experto');
  });
});

describe('cuándo rechaza', () => {
  it('sin dominio, sin llamar a ningún caso de uso (TARE-3.1)', async () => {
    await esperarRechazoSinLlamar(pantalla, ['']);
  });

  it('si evaluarNivelExperto rechaza, con su motivo (TARE-3.1)', async () => {
    await esperarElMotivo(
      pantalla,
      { nivel: rechazar('El dominio no existe.') },
      { consulta: 'dominio=nada', motivo: 'El dominio no existe.', orden: ['evaluarNivelExperto'] },
    );
  });
});

describe('la página', () => {
  it('pide el nivel del dominio y lo enseña con el título «Nivel experto» y sin pestaña (TARE-3.1)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    const pagina = await pedirA(pantalla, peticion, 'dominio=Micro+1');

    expect(pagina.ok).toBe(true);
    if (!pagina.ok) {
      return;
    }
    expect(pagina.valor.titulo).toBe('Nivel experto');
    expect(pagina.valor.pestana).toBeUndefined();
    expect(pagina.valor.cuerpo).toContain('<h2 id="titulo-nivel">Todavía no tienes el nivel experto</h2>');
    expect(pagina.valor.cuerpo).toContain('<p class="etiqueta texto-suave">Micro 1</p>');
    expect(llamadas.dominios).toEqual(['Micro 1']);
  });

  it('con el nivel cumplido enseña el bloque del nivel (TARE-3.1)', async () => {
    const { peticion } = peticionDeTare({
      nivel: aceptar({ ...NIVEL_SIN_CUMPLIR, cumpleDefinicionOperativa: true }),
    });

    expect(await cuerpoDeLa(pantalla, peticion, 'dominio=Micro')).toContain('<section class="bloque bloque--menta"');
  });

  it('escapa un dominio con caracteres especiales (TARE-3.1)', async () => {
    const { peticion } = peticionDeTare();

    esperarEscapado(await cuerpoDeLa(pantalla, peticion, CONSULTA_HOSTIL));
  });
});
