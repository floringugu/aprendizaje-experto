import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import { calcularColores } from '../../../../src/dominio/pant/calculo-de-tema.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { borradorValido, preferenciasGuardadas } from './escena-de-temas.ts';
import { SELECTOR_NUEVO, TEMA_BASE } from './tema-de-prueba.ts';

// El tema elegido llega a cada pantalla (@PANT-4.1, @PANT-4.2, @PANT-4.5) y las preferencias del modo no lo pisan (@PANT-4.4).

const DOMINIO = 'ficticio';
const BORRADOR = borradorValido();

/** Los parámetros que hacen falta para terminar un diagnóstico, abrir la práctica y guardar un tema. */
const PARAMETROS: ParametrosJson = {
  umbral_dominio: { valor: 0.85 },
  items_entre_intento_y_reintento: { valor: 1 },
  aciertos_para_cerrar_item_en_sesion: { valor: 1 },
  contraste_minimo_texto: { valor: 4.5 },
  contraste_minimo_foco_y_bordes: { valor: 3 },
  distancia_minima_daltonismo: { valor: 8 },
  maximo_temas_personales: { valor: 12 },
};

function escena() {
  const { ficheros, contenidos } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1')], items: [item('I1')] }), DOMINIO);
  const app = crearAplicacion(dependenciasDePrueba(ficheros, () => PARAMETROS));
  const clave = app.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
  const emparejado = app.emparejar({ clave });
  const dispositivo = emparejado.ok ? emparejado.valor.dispositivo : '';
  return { app, contenidos, dispositivo };
}

describe('el tema elegido en cada pantalla', () => {
  it('con un tema personal elegido, Hoy, Ajustes y la Práctica se pintan con él (@PANT-4.5)', () => {
    const { app, dispositivo } = escena();
    app.terminarDiagnostico({ dominio: DOMINIO });
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    app.elegirTema({ nombre: 'Bosque' });
    const esperado = { nombre: 'Bosque', base: 'Mar', personal: true, colores: calcularColores(BORRADOR) };
    const hoy = app.abrirPantalla({ dispositivo, pantalla: 'hoy' });
    const ajustes = app.abrirPantalla({ dispositivo, pantalla: 'ajustes' });
    const practica = app.abrirPantalla({ dispositivo, pantalla: 'practica', dominio: DOMINIO });
    expect(hoy).toMatchObject({ ok: true, valor: { pantalla: 'hoy', tema: esperado } });
    expect(ajustes).toMatchObject({ ok: true, valor: { pantalla: 'ajustes', tema: esperado } });
    expect(practica).toMatchObject({ ok: true, valor: { pantalla: 'practica', tema: esperado } });
  });

  it('con uno de fábrica elegido, las pantallas llevan ese tema de fábrica (@PANT-4.3)', () => {
    const { app, dispositivo } = escena();
    app.elegirTema({ nombre: 'Prado' });
    const hoy = app.abrirPantalla({ dispositivo, pantalla: 'hoy' });
    expect(hoy).toMatchObject({ ok: true, valor: { tema: { nombre: 'Prado', base: 'Prado', personal: false } } });
  });

  it('sin tema elegido, Base (@PANT-4.2)', () => {
    const { app, dispositivo } = escena();
    expect(app.abrirPantalla({ dispositivo, pantalla: 'hoy' })).toMatchObject({ ok: true, valor: { tema: TEMA_BASE } });
  });

  it('el selector de Ajustes lleva los de fábrica y detrás los personales, con el elegido y lo que se puede tocar (@PANT-4.1)', () => {
    const { app, dispositivo } = escena();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    app.elegirTema({ nombre: 'Bosque' });
    const ajustes = app.abrirPantalla({ dispositivo, pantalla: 'ajustes' });
    expect(ajustes).toMatchObject({
      ok: true,
      valor: {
        selectorDeTema: {
          elegido: 'Bosque',
          opciones: [
            ...SELECTOR_NUEVO.opciones,
            {
              nombre: 'Bosque',
              base: 'Mar',
              personal: true,
              colores: calcularColores(BORRADOR),
              puedeBorrarse: true,
              puedeRenombrarse: true,
            },
          ],
        },
      },
    });
  });

  it('un tema borrado que era el elegido deja las pantallas con Base (@PANT-8.2)', () => {
    const { app, dispositivo } = escena();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    app.elegirTema({ nombre: 'Bosque' });
    app.borrarTemaPersonal({ nombre: 'Bosque' });
    expect(app.abrirPantalla({ dispositivo, pantalla: 'hoy' })).toMatchObject({ ok: true, valor: { tema: TEMA_BASE } });
  });
});

describe('cambiarPreferencias y los temas (@PANT-4.4)', () => {
  it('cambiar el modo o la vibración conserva el tema elegido y los personales', () => {
    const { app, contenidos } = escena();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    app.elegirTema({ nombre: 'Bosque' });
    expect(app.cambiarPreferencias({ tema: 'oscuro', vibracion: false })).toStrictEqual({
      ok: true,
      valor: { tema: 'oscuro', vibracion: false },
    });
    expect(preferenciasGuardadas(contenidos)).toStrictEqual({
      tema: 'oscuro',
      vibracion: false,
      temaElegido: 'Bosque',
      temasPersonales: [{ nombre: 'Bosque', borrador: BORRADOR }],
    });
  });

  it('las preferencias del modo se leen igual con los temas guardados al lado', () => {
    const { app } = escena();
    app.cambiarPreferencias({ tema: 'claro' });
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    expect(app.consultarPreferencias()).toStrictEqual({ tema: 'claro', vibracion: true });
  });
});
