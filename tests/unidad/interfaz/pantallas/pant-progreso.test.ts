import { describe, expect, it, vi } from 'vitest';
import { aceptar, rechazar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ModeloDeProgreso, ObjetivoDeProgreso } from '../../../../src/aplicacion/pant/pantallas.ts';
import { ICONO_GENERAL, iconoDeObjetivo } from '../../../../src/interfaz/iconos/icono.ts';
import { hojaDeLaTarjeta } from '../../../../src/interfaz/render/bloque-de-la-tarjeta.ts';
import { paradaDeObjetivo } from '../../../../src/interfaz/render/parada-de-objetivo.ts';
import { cuerpoDeProgreso, pantalla } from '../../../../src/interfaz/pantallas/pant-progreso.ts';
import { TEMA_BASE } from '../../aplicacion/pant/tema-de-prueba.ts';
import { conCasos, paginaSincrona, peticionEmparejada, peticionSinEmparejar } from './peticion-de-prueba.ts';

// «Progreso» (PANT-11): el camino de paradas y la lista de objetivos de un dominio, con el «?» que abre la hoja de los rangos.
// Sin clasificaciones, comparaciones, comunidad, racha ni puntos (PANT-11.7).

const TARJETA = 'Texto de la tarjeta.';
const RARO = `a<"&'>b`;
const RARO_ESCAPADO = 'a&lt;&quot;&amp;&#39;&gt;b';

const SIN_PRACTICAR: ObjetivoDeProgreso = {
  objetivo: 'O3',
  color: 'sin-rango',
  candado: false,
  rango: 'Sin practicar',
};
const CERRADO: ObjetivoDeProgreso = { objetivo: 'O4', color: 'sin-rango', candado: true, rango: 'Cerrado' };
const BRONCE: ObjetivoDeProgreso = {
  objetivo: 'O2',
  nombre: 'Integrales',
  icono: 'integral',
  color: 'rango-bronce',
  candado: false,
  rango: 'Bronce III',
  insignia: { forma: 'medalla', rango: 'Bronce', nivel: 'III' },
  barra: { acierto: 0.76, umbral: 0.85, texto: '76 %' },
};
const ORO: ObjetivoDeProgreso = {
  objetivo: 'O1',
  nombre: 'Derivadas',
  color: 'rango-oro',
  candado: false,
  rango: 'Oro',
  insignia: { forma: 'medalla', rango: 'Oro' },
  proximaPrueba: '2026-03-30',
};

function progresoCon(...objetivos: readonly ObjetivoDeProgreso[]): ModeloDeProgreso {
  return { pantalla: 'progreso', tema: TEMA_BASE, dominio: 'ficticio', objetivos };
}

function cuerpoCon(...objetivos: readonly ObjetivoDeProgreso[]): string {
  return cuerpoDeProgreso(progresoCon(...objetivos), TARJETA);
}

/** El `<main>` del cuerpo, y lo que queda fuera de él. */
function partes(cuerpo: string): { dentro: string; fuera: string } {
  const fin = cuerpo.indexOf('</main>');
  return { dentro: cuerpo.slice(0, fin), fuera: cuerpo.slice(fin) };
}

describe('cuerpoDeProgreso: la estructura (@PANT-11.1)', () => {
  const html = cuerpoCon(ORO);

  it('es el <main class="pantalla"> con el enlace de vuelta a Hoy, la cabecera y el dominio, por este orden', () => {
    expect(html.startsWith('<main class="pantalla">')).toBe(true);
    const volver =
      '<a class="boton boton--secundario boton--volver" href="/"><svg class="icono" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M15 5l-7 7 7 7"/></svg>Volver a Hoy</a>';
    const cabecera = '<div class="cabecera"><h1>Progreso</h1>';
    const dominio = '<p class="texto-suave">Dominio ficticio</p>';
    expect(html.indexOf(volver)).toBeGreaterThan(-1);
    expect(html.indexOf(volver)).toBeLessThan(html.indexOf(cabecera));
    expect(html.indexOf(cabecera)).toBeLessThan(html.indexOf(dominio));
    expect(html.indexOf(dominio)).toBeLessThan(
      html.indexOf('<section class="bloque" aria-labelledby="titulo-camino">'),
    );
  });

  it('el «?» abre la hoja de los rangos, y la hoja va fuera del <main> (@PANT-12)', () => {
    const { dentro, fuera } = partes(html);
    expect(dentro).toContain(
      '<button type="button" class="boton boton--secundario boton--icono cabecera__ayuda" ' +
        'aria-label="Qué significan los rangos" command="show-modal" commandfor="hoja-rangos">?</button></div>',
    );
    expect(dentro).not.toContain('<dialog');
    expect(fuera).toBe(`</main>${hojaDeLaTarjeta(TARJETA)}`);
    expect(fuera).toContain('id="hoja-rangos"');
  });

  it('lleva el camino y la lista, cada uno con su título', () => {
    expect(html).toContain(
      '<section class="bloque" aria-labelledby="titulo-camino"><h2 id="titulo-camino">Camino</h2>',
    );
    expect(html).toContain('<ol class="camino" aria-label="Camino de objetivos">');
    expect(html).toContain(
      '<section class="bloque" aria-labelledby="titulo-lista"><h2 id="titulo-lista">Objetivos</h2>',
    );
    expect(html).toContain('<ul class="objetivos">');
  });

  it('no lleva clasificaciones, comparaciones, racha ni puntos (@PANT-11.7)', () => {
    expect(html).not.toMatch(/clasificaci|comparaci|comunidad|racha|puntos/i);
  });
});

describe('cuerpoDeProgreso: el camino (@PANT-11.1, @PANT-11.2)', () => {
  const html = cuerpoCon(ORO, BRONCE, SIN_PRACTICAR, CERRADO);
  const camino = html.slice(html.indexOf('<ol class="camino"'), html.indexOf('</ol>'));

  it('una parada por objetivo, en el orden del modelo, con su nombre y su rango', () => {
    expect(camino.match(/<li>/g)).toHaveLength(4);
    expect(camino).toContain(
      `<li>${paradaDeObjetivo(ORO)}<span class="camino__texto"><strong class="objetivo__nombre">Derivadas</strong>` +
        '<span class="texto-suave">Oro</span></span></li>',
    );
    const orden = ['Derivadas', 'Integrales', 'O3', 'O4'].map((nombre) => camino.indexOf(`>${nombre}</strong>`));
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
    expect(orden.every((posicion) => posicion > -1)).toBe(true);
  });

  it('el objetivo cerrado lleva el candado en su parada, y la sin practicar no lleva ni candado ni insignia', () => {
    expect(camino).toContain(paradaDeObjetivo(CERRADO));
    expect(paradaDeObjetivo(CERRADO)).toContain('tema__candado');
    expect(camino.match(/tema__candado/g)).toHaveLength(1);
    expect(camino).toContain(`<li>${paradaDeObjetivo(SIN_PRACTICAR)}`);
  });

  it('sin nombre usa el id del objetivo, y sin icono el icono general', () => {
    expect(camino).toContain(
      '<strong class="objetivo__nombre">O3</strong><span class="texto-suave">Sin practicar</span>',
    );
    expect(camino).toContain(iconoDeObjetivo(ICONO_GENERAL));
  });
});

describe('cuerpoDeProgreso: la lista (@PANT-11.3, @PANT-11.4, @PANT-11.5)', () => {
  const html = cuerpoCon(ORO, BRONCE, SIN_PRACTICAR, CERRADO);
  const lista = html.slice(html.indexOf('<ul class="objetivos">'), html.indexOf('</ul>'));

  it('una fila por objetivo, en el orden del modelo, con su icono, su nombre y su rango con el color', () => {
    expect(lista.match(/<li>/g)).toHaveLength(4);
    expect(lista).toContain(
      `<div class="objetivos__linea"><span class="objetivo">${iconoDeObjetivo(ICONO_GENERAL)}<span class="objetivo__nombre">Derivadas</span></span>` +
        '<span class="rango rango--oro">Oro</span></div>',
    );
    expect(lista).toContain(
      `<span class="objetivo">${iconoDeObjetivo('integral')}<span class="objetivo__nombre">Integrales</span></span>` +
        '<span class="rango rango--bronce">Bronce III</span>',
    );
    expect(lista.indexOf('Derivadas')).toBeLessThan(lista.indexOf('Integrales'));
    expect(lista.indexOf('Integrales')).toBeLessThan(lista.indexOf('>O3<'));
    expect(lista.indexOf('>O3<')).toBeLessThan(lista.indexOf('>O4<'));
  });

  it('sin color de rango, la clase del rango queda sin color', () => {
    expect(lista).toContain('<span class="rango ">Sin practicar</span>');
  });

  it('el candado va suelto dentro de .rango, delante del texto, solo en el cerrado', () => {
    expect(lista).toContain(
      '<span class="rango "><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/>' +
        '<path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Cerrado</span>',
    );
    expect(lista.match(/<rect x="5"/g)).toHaveLength(1);
  });

  it('la barra de Bronce lleva su valor, su aria-label con el umbral, la marca y el texto (@PANT-11.4)', () => {
    expect(lista).toContain(
      '<div class="umbral"><progress class="bucle__barra" max="100" value="76" ' +
        'aria-label="Integrales: 76 %, umbral de dominio 85 %"></progress>' +
        '<span class="umbral__marca" aria-hidden="true"></span><span class="umbral__valor">76 %</span></div>',
    );
    expect(lista.match(/<progress/g)).toHaveLength(1);
  });

  it('el porcentaje de la barra y el del umbral se redondean al entero más cercano', () => {
    const redondeo = cuerpoCon({ ...BRONCE, barra: { acierto: 0.745, umbral: 0.855, texto: '75 %' } });
    expect(redondeo).toContain('value="75" aria-label="Integrales: 75 %, umbral de dominio 86 %"');
  });

  it('Plata y Oro llevan la fecha de la próxima prueba, y los demás no (@PANT-11.5)', () => {
    expect(lista).toContain('<p class="texto-suave">Próxima prueba: 2026-03-30</p>');
    expect(lista.match(/Próxima prueba/g)).toHaveLength(1);
  });
});

describe('cuerpoDeProgreso: sin objetivos y texto escapado', () => {
  it('sin objetivos dice que no hay, en lugar de las dos secciones', () => {
    const html = cuerpoCon();
    expect(html).toContain('<p>Este dominio aún no tiene objetivos.</p>');
    expect(html).not.toContain('titulo-camino');
    expect(html).not.toContain('titulo-lista');
    expect(html).not.toContain('<section');
    expect(html).toContain('Volver a Hoy');
  });

  it('el dominio, el nombre, el rango, la fecha y el texto de la barra van escapados', () => {
    const modelo: ModeloDeProgreso = {
      ...progresoCon({
        ...BRONCE,
        nombre: RARO,
        rango: RARO,
        proximaPrueba: RARO,
        barra: { acierto: 0.5, umbral: 0.85, texto: RARO },
      }),
      dominio: RARO,
    };
    const html = cuerpoDeProgreso(modelo, TARJETA);
    expect(html).not.toContain(RARO);
    expect(html).toContain(`<p class="texto-suave">Dominio ${RARO_ESCAPADO}</p>`);
    expect(html).toContain(`<strong class="objetivo__nombre">${RARO_ESCAPADO}</strong>`);
    expect(html).toContain(`<span class="rango rango--bronce">${RARO_ESCAPADO}</span>`);
    expect(html).toContain(`Próxima prueba: ${RARO_ESCAPADO}</p>`);
    expect(html).toContain(`aria-label="${RARO_ESCAPADO}: ${RARO_ESCAPADO}, umbral de dominio 85 %"`);
    expect(html).toContain(`<span class="umbral__valor">${RARO_ESCAPADO}</span>`);
  });

  it('sin nombre, el id del objetivo va escapado', () => {
    const html = cuerpoCon({ ...SIN_PRACTICAR, objetivo: RARO });
    expect(html).not.toContain(RARO);
    expect(html).toContain(`<span class="objetivo__nombre">${RARO_ESCAPADO}</span>`);
  });
});

describe('la pantalla Progreso', () => {
  const MODELO = progresoCon(ORO);

  function peticionDeProgreso(consulta: string, llamadas: unknown[] = []): ReturnType<typeof peticionEmparejada> {
    const base = peticionEmparejada(consulta);
    return conCasos(base, {
      abrirPantalla: (peticion) => {
        llamadas.push(peticion);
        return aceptar(MODELO);
      },
      tarjetaDeRangos: () => aceptar(TARJETA),
    });
  }

  it('va en la ruta /progreso y no tiene acciones (@PANT-11.1)', () => {
    expect(pantalla.ruta).toBe('/progreso');
    expect(pantalla.acciones).toBeUndefined();
  });

  it('da la página «Progreso» con la pestaña Hoy marcada y el cuerpo del modelo y la tarjeta', () => {
    const resultado = paginaSincrona(pantalla, peticionDeProgreso('dominio=ficticio'));
    expect(resultado.ok && resultado.valor.titulo).toBe('Progreso');
    expect(resultado.ok && resultado.valor.pestana).toBe('hoy');
    expect(resultado.ok && resultado.valor.cuerpo).toBe(cuerpoDeProgreso(MODELO, TARJETA));
  });

  it('pide el modelo de Progreso del dominio de la consulta, con el dispositivo', () => {
    const llamadas: unknown[] = [];
    const peticion = peticionDeProgreso('dominio=ficticio', llamadas);
    paginaSincrona(pantalla, peticion);
    expect(llamadas).toEqual([{ dispositivo: peticion.dispositivo, pantalla: 'progreso', dominio: 'ficticio' }]);
  });

  it('al abrirse pide los nombres y los iconos del dominio, sin esperarlos, y la página sale aunque la IA falle (@MATE-10.7)', () => {
    const pedir = vi.fn(() => Promise.reject(new Error('IA caída')));
    const peticion = conCasos(peticionDeProgreso('dominio=ficticio'), { pedirNombresEIconos: pedir });
    expect(paginaSincrona(pantalla, peticion).ok).toBe(true);
    expect(pedir).toHaveBeenCalledExactlyOnceWith({ dominio: 'ficticio' });
  });

  it('sin dominio no pide nombres ni iconos (@MATE-10.7)', () => {
    const pedir = vi.fn(() => Promise.resolve(aceptar({ apartadas: [] })));
    paginaSincrona(pantalla, conCasos(peticionDeProgreso(''), { pedirNombresEIconos: pedir }));
    expect(pedir).not.toHaveBeenCalled();
  });

  it('sin dominio rechaza, sin llamar a la aplicación', () => {
    const llamadas: unknown[] = [];
    const resultado = paginaSincrona(pantalla, peticionDeProgreso('', llamadas));
    expect(resultado).toMatchObject({ ok: false, motivo: 'Falta el dominio de Progreso.' });
    expect(llamadas).toEqual([]);
  });

  it('si el dispositivo no está emparejado, devuelve el rechazo tal cual', () => {
    const sinEmparejar = { ...peticionSinEmparejar(), parametros: new URLSearchParams('dominio=ficticio') };
    expect(paginaSincrona(pantalla, sinEmparejar)).toMatchObject({ ok: false, causa: 'sin_emparejar' });
  });

  it('si abrirPantalla rechaza, devuelve su rechazo', () => {
    const peticion = conCasos(peticionEmparejada('dominio=ficticio'), {
      abrirPantalla: () => rechazar('No se puede abrir.'),
      tarjetaDeRangos: () => aceptar(TARJETA),
    });
    expect(paginaSincrona(pantalla, peticion)).toMatchObject({ ok: false, motivo: 'No se puede abrir.' });
  });

  it('si tarjetaDeRangos rechaza, devuelve su rechazo', () => {
    const peticion = conCasos(peticionDeProgreso('dominio=ficticio'), {
      tarjetaDeRangos: () => rechazar('Sin tarjeta.'),
    });
    expect(paginaSincrona(pantalla, peticion)).toMatchObject({ ok: false, motivo: 'Sin tarjeta.' });
  });

  it('si abrirPantalla devuelve el modelo de otra pantalla, rechaza en vez de pintar Progreso con él', () => {
    const hoy = { pantalla: 'hoy', tema: TEMA_BASE, dominios: [] } as const;
    const peticion = conCasos(peticionDeProgreso('dominio=ficticio'), { abrirPantalla: () => aceptar(hoy) });
    expect(paginaSincrona(pantalla, peticion)).toMatchObject({
      ok: false,
      motivo: 'La aplicación no devolvió el modelo de Progreso.',
    });
  });
});
