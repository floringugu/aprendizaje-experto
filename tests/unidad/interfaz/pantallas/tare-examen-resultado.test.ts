import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/tare-examen-resultado.ts';
import {
  CONSULTA_HOSTIL,
  ENTREGADO_CORRIGIENDO,
  RESULTADO_CORRIGIENDO,
  cuerpoDeLa,
  esperarElMotivo,
  esperarElTituloDelExamen,
  esperarEscapado,
  esperarLaRuta,
  esperarRechazoSinLlamar,
  paginaDeLa,
  peticionDeTare,
} from './tare-de-prueba.ts';

// La pantalla del resultado del examen final (TARE-4.3, TARE-2.10): `GET /examen/resultado?dominio=<d>`, sin estado propio.

const CONSULTA = 'dominio=Micro+1';
const CORREGIR_Y_CONSULTAR = ['corregirExamenFinalPendiente', 'consultarResultadoExamenFinal'];

describe('la ruta', () => {
  it('es /examen/resultado y no tiene acciones (TARE-4.3)', () => {
    esperarLaRuta(pantalla, '/examen/resultado');
  });
});

describe('cuándo rechaza', () => {
  it('sin dominio, sin llamar a ningún caso de uso (TARE-4.3)', async () => {
    await esperarRechazoSinLlamar(pantalla, ['']);
  });

  it('si corregirExamenFinalPendiente rechaza, con su motivo y sin consultar el resultado (TARE-2.10)', async () => {
    await esperarElMotivo(
      pantalla,
      { corregir: rechazar('El dominio no existe.') },
      { consulta: CONSULTA, motivo: 'El dominio no existe.', orden: ['corregirExamenFinalPendiente'] },
    );
  });

  it('si consultarResultadoExamenFinal rechaza, con su motivo (TARE-4.3)', async () => {
    await esperarElMotivo(
      pantalla,
      { resultado: rechazar('Aún no has entregado ningún examen final.') },
      { consulta: CONSULTA, motivo: 'Aún no has entregado ningún examen final.', orden: CORREGIR_Y_CONSULTAR },
    );
  });

  it('si el resultado está corrigiendo y consultarExamenFinal rechaza, con su motivo (TARE-2.10)', async () => {
    await esperarElMotivo(
      pantalla,
      { resultado: aceptar(RESULTADO_CORRIGIENDO), estado: rechazar('Sin examen.') },
      { consulta: CONSULTA, motivo: 'Sin examen.', orden: [...CORREGIR_Y_CONSULTAR, 'consultarExamenFinal'] },
    );
  });
});

describe('la página de un examen corregido', () => {
  it('corrige lo pendiente antes de consultar el resultado y enseña el resultado (TARE-2.10, TARE-4.3)', async () => {
    const { peticion, llamadas } = peticionDeTare();

    const pagina = await paginaDeLa(pantalla, peticion, CONSULTA);

    esperarElTituloDelExamen(pagina);
    expect(pagina.cuerpo).toContain('<h1 class="titulo-barra">Resultado del examen final</h1>');
    expect(pagina.cuerpo).toContain('<span class="marca marca--hecho">Aprobado</span>');
    expect(pagina.cuerpo).toContain('Se aprueba con un acierto del 85\u00a0% o más.');
    expect(pagina.cuerpo).toContain('href="/nivel-experto?dominio=Micro%201">Ver mi nivel experto</a>');
    expect(llamadas.orden).toEqual(CORREGIR_Y_CONSULTAR);
    expect(llamadas.dominios).toEqual(['Micro 1', 'Micro 1']);
  });

  it('escapa un dominio con caracteres especiales (TARE-4.3)', async () => {
    const { peticion } = peticionDeTare();

    esperarEscapado(await cuerpoDeLa(pantalla, peticion, CONSULTA_HOSTIL));
  });
});

describe('la página de un examen que espera a la IA', () => {
  it('enseña «Corrigiendo el examen», no el resultado, con el título del examen y sin pestaña (TARE-2.10)', async () => {
    const { peticion, llamadas } = peticionDeTare({
      resultado: aceptar(RESULTADO_CORRIGIENDO),
      estado: aceptar(ENTREGADO_CORRIGIENDO),
    });

    const pagina = await paginaDeLa(pantalla, peticion, CONSULTA);

    esperarElTituloDelExamen(pagina);
    expect(pagina.cuerpo).toContain('<h2 id="titulo-corrigiendo">Corrigiendo el examen</h2>');
    expect(pagina.cuerpo).toContain('con tus 4 respuestas');
    expect(pagina.cuerpo).not.toContain('Resultado del examen final');
    expect(llamadas.orden).toEqual([...CORREGIR_Y_CONSULTAR, 'consultarExamenFinal', 'consultarResultadoExamenFinal']);
  });
});
