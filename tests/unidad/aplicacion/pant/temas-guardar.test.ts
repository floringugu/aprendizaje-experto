import { describe, expect, it } from 'vitest';
import { calcularColores } from '../../../../src/dominio/pant/calculo-de-tema.ts';
import { borradorDeFabrica } from '../../../../src/dominio/pant/temas-de-fabrica.ts';
import { borradorQueNoSeLee, borradorValido, escenaDeTemas, preferenciasGuardadas } from './escena-de-temas.ts';

// Guardar un tema personal (@PANT-5.5 a @PANT-5.9, @PANT-6.5, @PANT-8.6, @PANT-8.7).

const BORRADOR = borradorValido();

describe('guardarTemaPersonal', () => {
  it('guarda el tema nuevo y devuelve cómo se ve, con sus colores calculados (@PANT-5.5)', () => {
    const { app, contenidos } = escenaDeTemas();
    expect(app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR })).toStrictEqual({
      ok: true,
      valor: { nombre: 'Bosque', base: 'Mar', personal: true, colores: calcularColores(BORRADOR) },
    });
    expect(preferenciasGuardadas(contenidos)).toStrictEqual({
      temaElegido: 'Base',
      temasPersonales: [{ nombre: 'Bosque', borrador: BORRADOR }],
    });
  });

  it('guardarlo no lo elige, y el modo y la vibración siguen como estaban', () => {
    const { app, contenidos } = escenaDeTemas();
    app.cambiarPreferencias({ tema: 'oscuro', vibracion: false });
    app.elegirTema({ nombre: 'Prado' });
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ tema: 'oscuro', vibracion: false, temaElegido: 'Prado' });
  });

  it('el nombre se guarda sin los espacios del principio y del final', () => {
    const { app, contenidos } = escenaDeTemas();
    expect(app.guardarTemaPersonal({ nombre: '  Bosque  ', borrador: BORRADOR })).toMatchObject({
      ok: true,
      valor: { nombre: 'Bosque' },
    });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ temasPersonales: [{ nombre: 'Bosque' }] });
  });

  it('los temas nuevos se añaden al final, en el orden en que se guardan (@PANT-5.7)', () => {
    const { app, contenidos } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    app.guardarTemaPersonal({ nombre: 'Duna', borrador: borradorDeFabrica('Arcilla') });
    const guardadas = preferenciasGuardadas(contenidos) as { temasPersonales: { nombre: string }[] };
    expect(guardadas.temasPersonales.map(({ nombre }) => nombre)).toStrictEqual(['Bosque', 'Duna']);
  });

  it('un nombre vacío, o de solo espacios, se rechaza con sin_nombre y no escribe nada (@PANT-5.8)', () => {
    const { app, contenidos } = escenaDeTemas();
    for (const nombre of ['', '   ']) {
      expect(app.guardarTemaPersonal({ nombre, borrador: BORRADOR })).toStrictEqual({
        ok: false,
        causa: 'sin_nombre',
        motivo: 'El tema necesita un nombre.',
      });
    }
    expect(contenidos.size).toBe(0);
  });

  it('un nombre repetido, personal o de fábrica, se rechaza con nombre_repetido y no escribe (@PANT-5.9)', () => {
    const { app, contenidos } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    const antes = contenidos.get('preferencias.json');
    for (const nombre of ['Bosque', ' Bosque ', 'Mar', 'Base']) {
      expect(app.guardarTemaPersonal({ nombre, borrador: BORRADOR })).toMatchObject({
        ok: false,
        causa: 'nombre_repetido',
      });
    }
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('con el mismo nombre en otras mayúsculas es un tema distinto', () => {
    const { app } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    expect(app.guardarTemaPersonal({ nombre: 'bosque', borrador: BORRADOR })).toMatchObject({ ok: true });
  });

  it('un tema que no se lee se rechaza con no_se_lee y no escribe nada (@PANT-6.5)', () => {
    const { app, contenidos } = escenaDeTemas();
    const resultado = app.guardarTemaPersonal({ nombre: 'Oscuro', borrador: borradorQueNoSeLee() });
    expect(resultado).toMatchObject({ ok: false, causa: 'no_se_lee' });
    expect(resultado).toHaveProperty(
      'motivo',
      expect.stringMatching(/^Todavía no se puede guardar: .* \d+ avisos por corregir\.$/) as unknown,
    );
    expect(contenidos.size).toBe(0);
  });

  it('el rechazo por no leerse usa los mínimos de config/parametros/: con mínimos bajos se guarda (@PANT-6.5)', () => {
    const { app } = escenaDeTemas({
      contraste_minimo_texto: 1,
      contraste_minimo_foco_y_bordes: 1,
      distancia_minima_daltonismo: 0,
    });
    expect(app.guardarTemaPersonal({ nombre: 'Oscuro', borrador: borradorQueNoSeLee() })).toMatchObject({ ok: true });
  });

  it('un borrador mal formado se rechaza señalando su campo y no escribe nada', () => {
    const { app, contenidos } = escenaDeTemas();
    const borrador = { ...BORRADOR, fondo: 'blanco' };
    expect(app.guardarTemaPersonal({ nombre: 'Bosque', borrador })).toStrictEqual({
      ok: false,
      campo: 'fondo',
      motivo: 'El fondo tiene que ser un color #rrggbb.',
    });
    expect(contenidos.size).toBe(0);
  });

  it('el orden de los rechazos: nombre antes que máximo, y los dos antes que los colores', () => {
    const { app } = escenaDeTemas({ maximo_temas_personales: 1 });
    app.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    const malo = { ...BORRADOR, fondo: 'blanco' };
    expect(app.guardarTemaPersonal({ nombre: '', borrador: malo })).toMatchObject({ causa: 'sin_nombre' });
    expect(app.guardarTemaPersonal({ nombre: 'Bosque', borrador: malo })).toMatchObject({ causa: 'nombre_repetido' });
    expect(app.guardarTemaPersonal({ nombre: 'Duna', borrador: malo })).toMatchObject({ causa: 'maximo_de_temas' });
    expect(app.guardarTemaPersonal({ nombre: 'Duna', borrador: borradorQueNoSeLee() })).toMatchObject({
      causa: 'maximo_de_temas',
    });
  });
});

describe('guardarTemaPersonal: el máximo de temas (@PANT-8.6, @PANT-8.7)', () => {
  it('hasta el máximo se guarda y el siguiente se rechaza con maximo_de_temas, sin escribir', () => {
    const { app, contenidos } = escenaDeTemas({ maximo_temas_personales: 2 });
    expect(app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR })).toMatchObject({ ok: true });
    expect(app.guardarTemaPersonal({ nombre: 'Dos', borrador: BORRADOR })).toMatchObject({ ok: true });
    const antes = contenidos.get('preferencias.json');
    expect(app.guardarTemaPersonal({ nombre: 'Tres', borrador: BORRADOR })).toStrictEqual({
      ok: false,
      causa: 'maximo_de_temas',
      motivo: 'Ya hay 2 temas personales, el máximo: borra alguno para guardar otro.',
    });
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('el máximo sale del parámetro, no de un número fijo', () => {
    const { app } = escenaDeTemas({ maximo_temas_personales: 3 });
    for (const nombre of ['Uno', 'Dos', 'Tres']) {
      expect(app.guardarTemaPersonal({ nombre, borrador: BORRADOR })).toMatchObject({ ok: true });
    }
    expect(app.guardarTemaPersonal({ nombre: 'Cuatro', borrador: BORRADOR })).toMatchObject({
      causa: 'maximo_de_temas',
    });
  });

  it('con el máximo lleno, reemplazar uno sí se puede: no añade ninguno', () => {
    const { app } = escenaDeTemas({ maximo_temas_personales: 1 });
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    expect(
      app.guardarTemaPersonal({ nombre: 'Uno', borrador: borradorValido('#7a1f5c'), reemplaza: 'Uno' }),
    ).toMatchObject({
      ok: true,
    });
  });

  it('borrar uno deja sitio para otro', () => {
    const { app } = escenaDeTemas({ maximo_temas_personales: 1 });
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    app.borrarTemaPersonal({ nombre: 'Uno' });
    expect(app.guardarTemaPersonal({ nombre: 'Dos', borrador: BORRADOR })).toMatchObject({ ok: true });
  });
});

describe('guardarTemaPersonal: reemplazar uno que ya existe (@PANT-5.6)', () => {
  it('lo cambia en su sitio, sin moverlo de posición', () => {
    const { app, contenidos } = escenaDeTemas();
    for (const nombre of ['Uno', 'Dos', 'Tres']) {
      app.guardarTemaPersonal({ nombre, borrador: BORRADOR });
    }
    const nuevo = borradorValido('#7a1f5c');
    expect(app.guardarTemaPersonal({ nombre: 'Dos', borrador: nuevo, reemplaza: 'Dos' })).toMatchObject({
      ok: true,
      valor: { nombre: 'Dos', colores: calcularColores(nuevo) },
    });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({
      temasPersonales: [
        { nombre: 'Uno', borrador: BORRADOR },
        { nombre: 'Dos', borrador: nuevo },
        { nombre: 'Tres', borrador: BORRADOR },
      ],
    });
  });

  it('puede cambiarle el nombre, y si era el elegido sigue siéndolo con el nombre nuevo', () => {
    const { app, contenidos } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    app.guardarTemaPersonal({ nombre: 'Dos', borrador: BORRADOR });
    app.elegirTema({ nombre: 'Uno' });
    app.guardarTemaPersonal({ nombre: 'Primero', borrador: BORRADOR, reemplaza: 'Uno' });
    const guardadas = preferenciasGuardadas(contenidos) as {
      temaElegido: string;
      temasPersonales: { nombre: string }[];
    };
    expect(guardadas.temaElegido).toBe('Primero');
    expect(guardadas.temasPersonales.map(({ nombre }) => nombre)).toStrictEqual(['Primero', 'Dos']);
  });

  it('si no era el elegido, el elegido no cambia', () => {
    const { app, contenidos } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    app.elegirTema({ nombre: 'Mar' });
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: borradorValido('#7a1f5c'), reemplaza: 'Uno' });
    expect(preferenciasGuardadas(contenidos)).toMatchObject({ temaElegido: 'Mar' });
  });

  it('reemplazar uno que no existe se rechaza con tema_no_encontrado y no escribe', () => {
    const { app, contenidos } = escenaDeTemas();
    expect(app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR, reemplaza: 'Nada' })).toStrictEqual({
      ok: false,
      causa: 'tema_no_encontrado',
      motivo: 'No hay ningún tema personal llamado «Nada».',
    });
    expect(contenidos.size).toBe(0);
  });

  it('no se puede quedar con el nombre de otro tema', () => {
    const { app } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    app.guardarTemaPersonal({ nombre: 'Dos', borrador: BORRADOR });
    expect(app.guardarTemaPersonal({ nombre: 'Dos', borrador: BORRADOR, reemplaza: 'Uno' })).toMatchObject({
      causa: 'nombre_repetido',
    });
  });

  it('un reemplazo que no se lee se rechaza y deja el tema como estaba (@PANT-6.5)', () => {
    const { app, contenidos } = escenaDeTemas();
    app.guardarTemaPersonal({ nombre: 'Uno', borrador: BORRADOR });
    const antes = contenidos.get('preferencias.json');
    expect(app.guardarTemaPersonal({ nombre: 'Uno', borrador: borradorQueNoSeLee(), reemplaza: 'Uno' })).toMatchObject({
      causa: 'no_se_lee',
    });
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });
});
