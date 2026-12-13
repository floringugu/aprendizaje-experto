import { describe, expect, it } from 'vitest';
import { intentosDeCalibracion } from '../../../../src/aplicacion/bucl/calibracion.ts';
import type { ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';
import { escribirMesa, item, mesaDe, objetivo, problema, reservado } from '../comun/revision-fabricas.ts';
import { DOMINIO, INICIO, prepararBucle, situacionDe } from './preparacion-bucle.ts';
import { registrarEn } from './preparacion-calibracion.ts';

// `intentosDeCalibracion`: los intentos del estado como los leen las reglas de CALI (BUCL-2.6).

describe('intentosDeCalibracion: el origen de cada intento', () => {
  it.each<ContextoRespuesta>(['diagnostico', 'practica', 'repaso', 'intercalado', 'retencion', 'transferencia'])(
    '@CALI-2.1 el contexto «%s» es un intento, con su confianza y sin ayuda',
    (contexto) => {
      const preparado = prepararBucle();
      registrarEn(preparado.estado, { item: 'H1', contexto, correcta: false, confianza: 60 });
      expect(intentosDeCalibracion(situacionDe(preparado))).toStrictEqual([
        {
          item: 'H1',
          objetivo: 'O1',
          correcta: false,
          sinAyuda: true,
          reservado: false,
          fecha: INICIO,
          origen: 'intento',
          confianza: 60,
        },
      ]);
    },
  );

  it.each<ContextoRespuesta>(['exploracion', 'prepregunta'])(
    '@CALI-2.3 el contexto «%s» conserva su origen y su confianza',
    (contexto) => {
      const preparado = prepararBucle();
      registrarEn(preparado.estado, { item: 'H1', contexto, confianza: 40 });
      expect(intentosDeCalibracion(situacionDe(preparado))).toMatchObject([{ origen: contexto, confianza: 40 }]);
    },
  );

  it('@CALI-2.6 un reintento no lleva confianza', () => {
    const preparado = prepararBucle();
    registrarEn(preparado.estado, { item: 'H1', contexto: 'reintento', correcta: true });
    const [reintento] = intentosDeCalibracion(situacionDe(preparado));
    expect(reintento?.origen).toBe('reintento');
    expect(reintento !== undefined && 'confianza' in reintento).toBe(false);
  });
});

describe('intentosDeCalibracion: lo que no se pasa', () => {
  it.each<ContextoRespuesta>(['experimento_estudio', 'experimento_prueba'])(
    '@CALI-12 @CALI-13 los intentos del contexto «%s» quedan fuera, aunque lleven confianza',
    (contexto) => {
      const preparado = prepararBucle();
      registrarEn(preparado.estado, { item: 'H1', contexto, confianza: 90 });
      expect(intentosDeCalibracion(situacionDe(preparado))).toStrictEqual([]);
    },
  );

  it.each<ContextoRespuesta>(['practica', 'exploracion', 'prepregunta'])(
    '@CALI-2.2 un intento de «%s» sin confianza queda fuera: no puede contar',
    (contexto) => {
      const preparado = prepararBucle();
      registrarEn(preparado.estado, { item: 'H1', contexto });
      expect(intentosDeCalibracion(situacionDe(preparado))).toStrictEqual([]);
    },
  );

  it('@CALI-2.2 sin intentos no devuelve ninguno', () => {
    expect(intentosDeCalibracion(situacionDe(prepararBucle()))).toStrictEqual([]);
  });
});

describe('intentosDeCalibracion: reservados y orden', () => {
  it('@CALI-4.4 `reservado` es el del ítem en el contenido; un ítem que ya no está no es reservado', () => {
    const preparado = prepararBucle();
    const items = [item('H1'), reservado(problema('R1'))];
    escribirMesa(preparado.ficheros, mesaDe({}, { objetivos: [objetivo('O1')], items }), DOMINIO);
    for (const id of ['H1', 'R1', 'BORRADO']) registrarEn(preparado.estado, { item: id, confianza: 50 });
    const reservados = intentosDeCalibracion(situacionDe(preparado)).map((intento) => intento.reservado);
    expect(reservados).toStrictEqual([false, true, false]);
  });

  it('@CALI-12 @CALI-13 devuelve todos los intentos que se pasan, en el orden en que se registraron', () => {
    const preparado = prepararBucle();
    registrarEn(preparado.estado, { item: 'H2', confianza: 10 });
    registrarEn(preparado.estado, { item: 'H1', contexto: 'experimento_prueba', confianza: 20 });
    registrarEn(preparado.estado, { item: 'H1', confianza: 30 });
    registrarEn(preparado.estado, { item: 'H3', contexto: 'reintento' });
    const orden = intentosDeCalibracion(situacionDe(preparado)).map((intento) => intento.item);
    expect(orden).toStrictEqual(['H2', 'H1', 'H3']);
  });
});
