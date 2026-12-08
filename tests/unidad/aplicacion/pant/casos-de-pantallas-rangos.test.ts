import { describe, expect, it } from 'vitest';
import { dominioValido } from '../../../../src/aplicacion/comun/dominio-valido.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { crearCasosDePantallas } from '../../../../src/aplicacion/pant/casos-de-pantallas.ts';
import { modeloDeHoy } from '../../../../src/aplicacion/pant/pantalla-hoy.ts';
import { modeloDeProgreso } from '../../../../src/aplicacion/pant/pantalla-progreso.ts';
import { tarjetaDeRangos } from '../../../../src/aplicacion/pant/tarjeta-de-rangos.ts';
import { PARAMETROS, preparar, responderO1 } from '../mast/preparacion-rangos.ts';
import { DOMINIO } from '../tare/preparacion-examen.ts';
import { REGLAS_DE_PRUEBA } from '../comun/revision-fabricas.ts';
import { emparejarUnDispositivo } from './dispositivo-emparejado.ts';

// Las dos puertas nuevas de los rangos (PANT-11, PANT-12): `abrirPantalla` de «Progreso» y `tarjetaDeRangos`, sobre el dominio de
// prueba de los rangos de MAST. Sin dispositivo emparejado no se ve nada (PANT-1.2).

/** La configuración de los rangos con las reglas del nombre y del icono, que lee «Progreso». */
const PARAMETROS_CON_NOMBRES = {
  ...PARAMETROS,
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_PRUEBA.maximo },
  catalogo_iconos_objetivo: { valor: REGLAS_DE_PRUEBA.catalogo },
};

function escena() {
  const preparado = preparar(PARAMETROS_CON_NOMBRES);
  const { entorno } = preparado;
  const dispositivo = emparejarUnDispositivo(entorno);
  return { preparado, entorno, dispositivo, casos: crearCasosDePantallas(entorno) };
}

const SIN_EMPAREJAR = {
  ok: false,
  motivo: 'Este dispositivo no está emparejado: abre el QR en el PC',
  causa: 'sin_emparejar',
};

describe('abrirPantalla de «Progreso» (@PANT-11, @PANT-1.2)', () => {
  it('con el dispositivo emparejado y el dominio, da el modelo de «Progreso» de ese dominio', () => {
    const { preparado, entorno, dispositivo, casos } = escena();
    responderO1(preparado, 9);
    const resultado = casos.abrirPantalla({ dispositivo, pantalla: 'progreso', dominio: DOMINIO });
    expect(resultado).toStrictEqual(modeloDeProgreso(entorno, DOMINIO));
    expect(resultado).toMatchObject({ ok: true, valor: { pantalla: 'progreso', dominio: DOMINIO } });
  });

  it('sin dominio rechaza: «Progreso» es de un dominio', () => {
    const { dispositivo, casos } = escena();
    expect(casos.abrirPantalla({ dispositivo, pantalla: 'progreso' })).toStrictEqual({
      ok: false,
      motivo: 'Falta el dominio de «Progreso».',
    });
  });

  it('con un dominio que no vale para una ruta, rechaza con el motivo de `dominioValido`', () => {
    const { dispositivo, casos } = escena();
    const resultado = casos.abrirPantalla({ dispositivo, pantalla: 'progreso', dominio: '../fuera' });
    expect(resultado.ok).toBe(false);
    expect(resultado).toStrictEqual(dominioValido('../fuera'));
  });

  it('con un dominio que no existe, rechaza', () => {
    const { dispositivo, casos } = escena();
    expect(casos.abrirPantalla({ dispositivo, pantalla: 'progreso', dominio: 'otro' }).ok).toBe(false);
  });

  it('sin dispositivo emparejado rechaza con la causa sin_emparejar', () => {
    const { casos } = escena();
    expect(casos.abrirPantalla({ dispositivo: 'desconocido', pantalla: 'progreso', dominio: DOMINIO })).toStrictEqual(
      SIN_EMPAREJAR,
    );
  });
});

describe('tarjetaDeRangos (@PANT-12.6, @PANT-1.2)', () => {
  it('con el dispositivo emparejado da el texto de la tarjeta de ahora', () => {
    const { entorno, dispositivo, casos } = escena();
    expect(casos.tarjetaDeRangos({ dispositivo })).toStrictEqual(aceptar(tarjetaDeRangos(entorno)));
  });

  it('sin dispositivo emparejado rechaza con la causa sin_emparejar', () => {
    const { casos } = escena();
    expect(casos.tarjetaDeRangos({ dispositivo: 'desconocido' })).toStrictEqual(SIN_EMPAREJAR);
    expect(casos.tarjetaDeRangos({})).toStrictEqual(SIN_EMPAREJAR);
  });

  it('no la da por vista: Hoy sigue enseñándola la primera vez y el fichero de preferencias no se toca', () => {
    const { preparado, entorno, dispositivo, casos } = escena();
    casos.tarjetaDeRangos({ dispositivo });
    expect(preparado.contenidos.has('preferencias.json')).toBe(false);
    expect(modeloDeHoy(entorno)).toHaveProperty('tarjetaDeRangos', tarjetaDeRangos(entorno));
  });
});
