import { describe, expect, it } from 'vitest';
import type { Fuente } from '../../../../src/aplicacion/comun/contenido.ts';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/pant-practica.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { ejemplo, escribirMesa, mesaDe, objetivo, problema } from '../../aplicacion/comun/revision-fabricas.ts';
import { DOMINIO_DE_PRUEBA, PARAMETROS_DE_PRUEBA, emparejarOtroMovil } from './peticion-de-prueba.ts';
import {
  cerrarElDiagnostico,
  cuerpoDe,
  enviar,
  estudiarLaInstruccion,
  itemActual,
  pedir,
  RUTA_DE_LA_PRACTICA,
} from './practica-de-prueba.ts';

// El estudio del ejemplo resuelto en la Sesión de práctica (AYUD, ticket ayud-pantallas): la página con sus fichas, la
// acción que lo da por estudiado y el recurso del diagrama, con la aplicación de verdad.

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';
const FUENTE: Fuente = { documento: 'Apuntes', lugar: 'página 3', fragmento: 'La mitocondria produce energía.' };
const ESTUDIADO = '/practica/ejemplo-estudiado';
const DIAGRAMA = '/practica/diagrama';
const CAMPOS = { dominio: DOMINIO_DE_PRUEBA, ejemplo: 'E1' };

/** Problemas, no hechos: la sesión pone un ejemplo delante de cada uno. I1 e I2 son del diagnóstico. */
const ITEMS = [{ ...problema('I1'), diagnostico: true }, { ...problema('I2'), diagnostico: true }, problema('I3')];

/** Un dominio cuyo objetivo O1 tiene el ejemplo E1 con su diagrama y su fuente, con la práctica recién empezada. */
function peticionEmpezada(): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  const conDiagrama = { ...ejemplo('E1', FUENTE), diagrama: SVG };
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1', [conDiagrama])], items: ITEMS }), DOMINIO_DE_PRUEBA);
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => PARAMETROS_DE_PRUEBA));
  const base = { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams() };
  cerrarElDiagnostico(base, 'b');
  enviar(base, '/practica/empezar', { dominio: DOMINIO_DE_PRUEBA });
  return base;
}

/** Lo mismo, con la instrucción ya estudiada: el primer paso es el ejemplo. */
function peticionConEjemplo(): PeticionDePantalla {
  const base = peticionEmpezada();
  estudiarLaInstruccion(base);
  return base;
}

function pedirDiagrama(base: PeticionDePantalla, consulta: string) {
  const recurso = pantalla.recursos?.[DIAGRAMA];
  if (recurso === undefined) throw new Error('La pantalla no tiene el recurso del diagrama');
  return recurso({ ...base, parametros: new URLSearchParams(consulta) });
}

describe('el ejemplo en la práctica', () => {
  it('la sesión empieza por el ejemplo: una ficha por paso, con su diagrama arriba y su fuente', () => {
    const html = cuerpoDe(peticionConEjemplo());
    expect(html).toContain('data-fichas');
    expect(html).toContain('Ejemplo resuelto');
    expect(html).toContain('Paso 1 de 1');
    expect(html).toContain(`src="${DIAGRAMA}?dominio=${DOMINIO_DE_PRUEBA}&amp;pieza=ejemplo"`);
    expect(html).toContain('Ver en tu documento');
    expect(html).toContain('action="/practica/ejemplo-estudiado"');
  });

  it('estudiar el ejemplo vuelve a la práctica, que ya presenta el ítem', () => {
    const base = peticionConEjemplo();
    expect(enviar(base, ESTUDIADO, CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).not.toContain('data-fichas');
    expect(itemActual(base)).toBeDefined();
  });

  it.each<[string, Record<string, string>]>([
    ['de otro ejemplo', { ejemplo: 'E9' }],
    ['sin ejemplo', {}],
  ])('un formulario %s no estudia nada', (_cual, campos) => {
    const base = peticionConEjemplo();
    expect(enviar(base, ESTUDIADO, { dominio: DOMINIO_DE_PRUEBA, ...campos })).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain('data-fichas');
  });

  it('sin dominio, la acción redirige a Hoy', () => {
    expect(enviar(peticionConEjemplo(), ESTUDIADO, { ejemplo: 'E1' })).toBe('/');
  });
});

describe('de la instrucción al primer ítem, con la instrucción de la sesión de verdad', () => {
  it('empezar da la instrucción; estudiada, sigue el ejemplo y, estudiado, el ítem, sin que la instrucción vuelva', () => {
    const base = peticionEmpezada();
    expect(cuerpoDe(base)).toContain('action="/practica/instruccion-estudiada"');
    expect(cuerpoDe(base)).not.toContain(ESTUDIADO);
    expect(estudiarLaInstruccion(base)).toBe(RUTA_DE_LA_PRACTICA);
    expect(cuerpoDe(base)).toContain(ESTUDIADO);
    expect(cuerpoDe(base)).not.toContain('action="/practica/instruccion-estudiada"');
    expect(enviar(base, ESTUDIADO, CAMPOS)).toBe(RUTA_DE_LA_PRACTICA);
    expect(itemActual(base)).toBeDefined();
    expect(cuerpoDe(base)).not.toContain('action="/practica/instruccion-estudiada"');
  });
});

describe('el diagrama del paso en curso', () => {
  it('el del ejemplo es su SVG', () => {
    const recurso = pedirDiagrama(peticionConEjemplo(), `dominio=${DOMINIO_DE_PRUEBA}&pieza=ejemplo`);
    expect(recurso.ok && recurso.valor).toStrictEqual({ tipo: 'image/svg+xml', cuerpo: SVG });
  });

  it.each(['pieza=instruccion', 'pieza=otra', ''])('con «%s» no hay diagrama', (pieza) => {
    expect(pedirDiagrama(peticionConEjemplo(), `dominio=${DOMINIO_DE_PRUEBA}&${pieza}`).ok).toBe(false);
  });

  it('con el ejemplo ya estudiado, el paso es otro y no hay diagrama', () => {
    const base = peticionConEjemplo();
    enviar(base, ESTUDIADO, CAMPOS);
    expect(pedirDiagrama(base, `dominio=${DOMINIO_DE_PRUEBA}&pieza=ejemplo`).ok).toBe(false);
  });

  it('un dominio que la aplicación no abre rechaza', () => {
    expect(pedirDiagrama(peticionConEjemplo(), 'dominio=no_existe&pieza=ejemplo').ok).toBe(false);
  });
});

describe('la consulta de la página', () => {
  it('una consulta sin más parámetros que el dominio enseña el ejemplo, que no es una instrucción', () => {
    const base = peticionConEjemplo();
    const pagina = pedir(base, `dominio=${DOMINIO_DE_PRUEBA}`);
    expect(pagina.ok && pagina.valor.cuerpo).toContain('Paso 1 de 1');
  });
});
