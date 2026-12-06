import { describe, expect, it } from 'vitest';
import { codificarFicheroDeTema } from '../../../../../src/aplicacion/pant/fichero-de-tema.ts';
import { borradorDeFabrica } from '../../../../../src/dominio/pant/temas-de-fabrica.ts';
import {
  borrarElTema,
  exportarElTema,
  importarElTema,
  renombrarElTema,
  RUTA_DEL_RECHAZO_DE_TEMAS,
} from '../../../../../src/interfaz/pantallas/ajustes/acciones-de-temas.ts';
import { parametrosDelEditor } from '../../../../../src/interfaz/pantallas/temas/borrador-del-editor.ts';
import { tomarElRechazoDeTemas } from '../../../../../src/interfaz/pantallas/temas/rechazo-de-temas.ts';
import { textoDelAviso } from '../../../../../src/interfaz/pantallas/temas/textos-de-temas.ts';
import type { PeticionDePantalla } from '../../../../../src/interfaz/render/pantalla-web.ts';
import { borradorQueNoSeLee, borradorValido } from '../../../aplicacion/pant/escena-de-temas.ts';
import { conFormulario, peticionEmparejada } from '../peticion-de-prueba.ts';

// Lo que hacen los formularios de «Mis temas» (@PANT-7.1 a @PANT-7.9, @PANT-8.1 a @PANT-8.4, @PANT-8.9): cada acción con la
// aplicación de verdad, y a dónde redirige.

const BORRADOR = borradorValido();
const CODIFICADOR = new TextEncoder();

/** Una petición con estos temas personales ya guardados, con el nombre y el borrador dados. */
function conTemas(...nombres: readonly string[]): PeticionDePantalla {
  const peticion = peticionEmparejada();
  for (const nombre of nombres) {
    expect(peticion.aplicacion.guardarTemaPersonal({ nombre, borrador: BORRADOR }).ok).toBe(true);
  }
  return peticion;
}

/** Los nombres que tiene el selector de la petición, de fábrica y personales. */
function nombresDelSelector(peticion: PeticionDePantalla): string[] {
  const modelo = peticion.aplicacion.abrirPantalla({ dispositivo: peticion.dispositivo, pantalla: 'ajustes' });
  if (!modelo.ok || modelo.valor.pantalla !== 'ajustes') {
    throw new Error('No se pudo abrir Ajustes');
  }
  return modelo.valor.selectorDeTema.opciones.map((opcion) => opcion.nombre);
}

/** La petición de un formulario con un fichero de tema en el campo `fichero`. */
function conFichero(peticion: PeticionDePantalla, bytes: Uint8Array): PeticionDePantalla {
  return conFormulario(peticion, {}, { fichero: { nombre: 'tema.json', bytes } });
}

describe('RUTA_DEL_RECHAZO_DE_TEMAS', () => {
  it('es Ajustes con el foco en el mensaje de error', () => {
    expect(RUTA_DEL_RECHAZO_DE_TEMAS).toBe('/ajustes#error-temas');
  });
});

describe('POST /temas/renombrar (@PANT-8.3, @PANT-8.4, @PANT-8.9)', () => {
  it('renombra el tema sin tocar sus colores y redirige a /ajustes (@PANT-8.3)', () => {
    const peticion = conTemas('Bosque');
    const destino = renombrarElTema(conFormulario(peticion, { nombre: 'Bosque', nuevoNombre: 'Selva' }));
    expect(destino).toBe('/ajustes');
    expect(nombresDelSelector(peticion)).toContain('Selva');
    expect(nombresDelSelector(peticion)).not.toContain('Bosque');
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBeUndefined();
  });

  it('con el nombre de otro tema apunta el motivo y vuelve a Ajustes con el foco en él (@PANT-8.4)', () => {
    const peticion = conTemas('Bosque', 'Duna');
    const destino = renombrarElTema(conFormulario(peticion, { nombre: 'Duna', nuevoNombre: 'Bosque' }));
    expect(destino).toBe('/ajustes#error-temas');
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBe('Ya hay un tema llamado «Bosque».');
    expect(nombresDelSelector(peticion)).toContain('Duna');
  });

  it('sin nombre nuevo apunta el motivo y el tema conserva su nombre (@PANT-8.9)', () => {
    const peticion = conTemas('Bosque');
    expect(renombrarElTema(conFormulario(peticion, { nombre: 'Bosque', nuevoNombre: '' }))).toBe(
      '/ajustes#error-temas',
    );
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBeDefined();
    expect(nombresDelSelector(peticion)).toContain('Bosque');
  });

  it('un formulario sin campos pasa vacíos a la aplicación, que rechaza', () => {
    const peticion = conTemas('Bosque');
    expect(renombrarElTema(conFormulario(peticion, {}))).toBe('/ajustes#error-temas');
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBeDefined();
  });

  it('renombrar un tema de fábrica o uno que no existe se rechaza', () => {
    const peticion = peticionEmparejada();
    expect(renombrarElTema(conFormulario(peticion, { nombre: 'Mar', nuevoNombre: 'Otro' }))).toBe(
      '/ajustes#error-temas',
    );
    expect(renombrarElTema(conFormulario(peticion, { nombre: 'Nada', nuevoNombre: 'Otro' }))).toBe(
      '/ajustes#error-temas',
    );
  });
});

describe('POST /temas/borrar (@PANT-8.1, @PANT-8.2)', () => {
  it('borra el tema, deja los demás y redirige a /ajustes (@PANT-8.1)', () => {
    const peticion = conTemas('Bosque', 'Duna');
    expect(borrarElTema(conFormulario(peticion, { nombre: 'Duna' }))).toBe('/ajustes');
    expect(nombresDelSelector(peticion)).toContain('Bosque');
    expect(nombresDelSelector(peticion)).not.toContain('Duna');
  });

  it('si era el elegido, vuelve Base (@PANT-8.2)', () => {
    const peticion = conTemas('Bosque');
    peticion.aplicacion.elegirTema({ nombre: 'Bosque' });
    expect(borrarElTema(conFormulario(peticion, { nombre: 'Bosque' }))).toBe('/ajustes');
    expect(peticion.aplicacion.consultarTemaElegido().nombre).toBe('Base');
  });

  it.each(['Mar', 'Nada', ''])('borrar %j se rechaza: apunta el motivo y vuelve con el foco en él', (nombre) => {
    const peticion = conTemas('Bosque');
    expect(borrarElTema(conFormulario(peticion, { nombre }))).toBe('/ajustes#error-temas');
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBeDefined();
    expect(nombresDelSelector(peticion)).toContain('Bosque');
  });
});

describe('POST /temas/importar (@PANT-7.2, @PANT-7.4, @PANT-7.5, @PANT-7.9, @PANT-8.7)', () => {
  it('con un fichero válido no guarda nada y redirige al editor con el borrador y el nombre del fichero (@PANT-7.2)', () => {
    const peticion = peticionEmparejada();
    const destino = importarElTema(conFichero(peticion, codificarFicheroDeTema('Bosque', BORRADOR)));
    expect(destino).toBe(`/temas/editar?${parametrosDelEditor(BORRADOR, 'Bosque', undefined).toString()}`);
    expect(nombresDelSelector(peticion)).not.toContain('Bosque');
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBeUndefined();
  });

  it('el nombre del fichero, con caracteres especiales, viaja codificado en la consulta del editor', () => {
    const destino = importarElTema(conFichero(peticionEmparejada(), codificarFicheroDeTema('A&B <1>', BORRADOR)));
    expect(new URLSearchParams(destino.split('?')[1]).get('nombre')).toBe('A&B <1>');
  });

  it('lo que se exporta se importa: el editor lleva el mismo tema (@PANT-7.3)', () => {
    const peticion = conTemas('Bosque');
    const exportado = peticion.aplicacion.exportarTemaPersonal({ nombre: 'Bosque' });
    const bytes = exportado.ok ? exportado.valor.bytes : new Uint8Array();
    const destino = importarElTema(conFichero(peticion, bytes));
    expect(destino).toBe(`/temas/editar?${parametrosDelEditor(BORRADOR, 'Bosque', undefined).toString()}`);
  });

  it('sin fichero pasa bytes vacíos: la aplicación rechaza, y se apunta el motivo (@PANT-7.4)', () => {
    const peticion = peticionEmparejada();
    expect(importarElTema(conFormulario(peticion, {}))).toBe('/ajustes#error-temas');
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBeDefined();
  });

  it('con un campo de fichero con otro nombre, es como no tener fichero', () => {
    const peticion = peticionEmparejada();
    const otro = conFormulario(
      peticion,
      {},
      { otro: { nombre: 'x.json', bytes: codificarFicheroDeTema('X', BORRADOR) } },
    );
    expect(importarElTema(otro)).toBe('/ajustes#error-temas');
  });

  it('un fichero que no es un tema apunta el motivo, sin avisos (@PANT-7.4)', () => {
    const peticion = peticionEmparejada();
    const lectura = peticion.aplicacion.leerFicheroDeTema({ bytes: CODIFICADOR.encode('esto no es JSON') });
    expect(importarElTema(conFichero(peticion, CODIFICADOR.encode('esto no es JSON')))).toBe('/ajustes#error-temas');
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBe(lectura.ok ? undefined : lectura.motivo);
  });

  it('un fichero que no se lee apunta el motivo general, la frase de los tres primeros avisos, cuántos faltan y cómo seguir (@PANT-7.5)', () => {
    const peticion = peticionEmparejada();
    const bytes = codificarFicheroDeTema('Oscuro', borradorQueNoSeLee());
    const lectura = peticion.aplicacion.leerFicheroDeTema({ bytes });
    if (lectura.ok) {
      throw new Error('El fichero de prueba debería no leerse');
    }
    expect(lectura.causa).toBe('no_se_lee');
    expect(lectura.avisos.length).toBeGreaterThan(3);
    expect(importarElTema(conFichero(peticion, bytes))).toBe('/ajustes#error-temas');
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBe(
      [
        lectura.motivo,
        ...lectura.avisos.slice(0, 3).map(textoDelAviso),
        `Y ${String(lectura.avisos.length - 3)} más.`,
        'No se ha importado nada. Cambia esos colores en el fichero e inténtalo de nuevo.',
      ].join(' '),
    );
  });

  it('un fichero demasiado grande o que no es un tema deja el motivo de la aplicación tal cual (@PANT-7.4, @PANT-7.9)', () => {
    const peticion = peticionEmparejada();
    const grande = new Uint8Array(1 + codificarFicheroDeTema('Bosque', BORRADOR).length * 100);
    for (const bytes of [grande, CODIFICADOR.encode('esto no es JSON')]) {
      const lectura = peticion.aplicacion.leerFicheroDeTema({ bytes });
      expect(importarElTema(conFichero(peticion, bytes))).toBe('/ajustes#error-temas');
      expect(tomarElRechazoDeTemas(peticion.aplicacion)).toBe(lectura.ok ? undefined : lectura.motivo);
    }
  });

  it('con el máximo de temas personales no se importa otro (@PANT-8.7)', () => {
    const nombres = Array.from({ length: 12 }, (_, indice) => `Tema ${String(indice)}`);
    const peticion = conTemas(...nombres);
    expect(importarElTema(conFichero(peticion, codificarFicheroDeTema('Uno más', BORRADOR)))).toBe(
      '/ajustes#error-temas',
    );
    expect(tomarElRechazoDeTemas(peticion.aplicacion)).toMatch(/borra/u);
  });
});

describe('GET /temas/exportar (@PANT-7.1)', () => {
  /** El recurso de exportar el tema `nombre`, con la aplicación de la petición. */
  function exportar(peticion: PeticionDePantalla, nombre: string) {
    return exportarElTema({ ...peticion, parametros: new URLSearchParams({ nombre }) });
  }

  it('da el fichero como JSON en UTF-8, adjunto con su nombre de fichero', () => {
    const peticion = conTemas('Bosque');
    const esperado = peticion.aplicacion.exportarTemaPersonal({ nombre: 'Bosque' });
    if (!esperado.ok) {
      throw new Error('El tema de prueba debería exportarse');
    }
    expect(exportar(peticion, 'Bosque')).toStrictEqual({
      ok: true,
      valor: {
        tipo: 'application/json; charset=utf-8',
        cuerpo: new TextDecoder('utf-8').decode(esperado.valor.bytes),
        adjunto: esperado.valor.nombreDeFichero,
      },
    });
  });

  it('el cuerpo es el JSON del tema, solo con colores, y con los acentos bien decodificados', () => {
    const peticion = peticionEmparejada();
    peticion.aplicacion.guardarTemaPersonal({ nombre: 'Atardecer ñandú', borrador: borradorDeFabrica('Arcilla') });
    const recurso = exportar(peticion, 'Atardecer ñandú');
    const cuerpo = recurso.ok ? recurso.valor.cuerpo : '';
    expect(JSON.parse(cuerpo)).toMatchObject({ nombre: 'Atardecer ñandú' });
    expect(cuerpo).not.toContain('<style');
  });

  it.each(['Nada', 'Mar', ''])(
    'exportar %j (no es un tema personal) devuelve el rechazo de la aplicación',
    (nombre) => {
      const peticion = conTemas('Bosque');
      const resultado = exportar(peticion, nombre);
      expect(resultado).toMatchObject({ ok: false });
      expect(resultado).toStrictEqual(peticion.aplicacion.exportarTemaPersonal({ nombre }));
    },
  );

  it('sin el parámetro nombre, pide el tema vacío y se rechaza', () => {
    const peticion = conTemas('Bosque');
    expect(exportarElTema({ ...peticion, parametros: new URLSearchParams() })).toMatchObject({ ok: false });
  });
});
