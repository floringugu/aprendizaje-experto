import { describe, expect, it, vi } from 'vitest';
import { aceptar, rechazar, rechazarElCampo } from '../../../../src/aplicacion/comun/resultado.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-nombres.ts';
import { RUTA_DE_APROBAR_NOMBRES, RUTA_DE_NOMBRES } from '../../../../src/interfaz/pantallas/material/vista-iconos.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { propuesta } from '../../aplicacion/mate/nombres-e-iconos-fabricas.ts';
import { conCasos, conFormulario, enviarAccion, paginasDe, peticionConBorrador } from './peticion-de-prueba.ts';

// La revisión «Nombres e iconos» (@MATE-10.11, @MATE-10.13, @MATE-10.14 y @MATE-10.17): `GET` y `POST /material/nombres` y
// `POST /material/nombres/aprobar` con la aplicación real y ficheros en memoria; cada prueba usa su propio dominio. El
// catálogo de las pruebas tiene i1 e i2 (ámbito A) y tema-general. El único objetivo aprobado es O1 (`peticionConBorrador`).

const { pedir, cuerpoDe } = paginasDe(pantalla);

/** Los 11 sugeridos que la IA completó: con ellos la fila lleva rejilla; sin ellos, el catálogo entero. */
const SUGERIDOS = ['i2', 'tema-general'];

/** Una petición con una propuesta de la IA para `O1` (con sugeridos) en `dominio`. */
const conPropuesta = (dominio: string, nombre = 'Fracciones'): PeticionDePantalla =>
  peticionConBorrador(dominio, {
    propuestas_de_nombre: [propuesta('O1', { nombre, iconos_sugeridos: SUGERIDOS })],
  });

/** Una petición sin propuesta: `O1` está aprobado sin nombre ni icono (sin IA, MATE-10.14). */
const sinPropuesta = (dominio: string): PeticionDePantalla => peticionConBorrador(dominio, {});

/** El `POST` de guardar una fila con esos campos; devuelve adónde redirige. */
const guardar = (peticion: PeticionDePantalla, campos: Record<string, string>): Promise<string> =>
  enviarAccion(pantalla, RUTA_DE_NOMBRES, conFormulario(peticion, campos));

/** El `POST` de aprobar con esos campos; devuelve adónde redirige. */
const aprobar = (peticion: PeticionDePantalla, campos: Record<string, string>): Promise<string> =>
  enviarAccion(pantalla, RUTA_DE_APROBAR_NOMBRES, conFormulario(peticion, campos));

describe('GET /material/nombres', () => {
  // @MATE-10.11
  it('pinta la revisión con la pestaña Material y el título «Nombres e iconos»', () => {
    const peticion = conPropuesta('nm-pagina');
    const pagina = pedir(peticion, 'dominio=nm-pagina');
    expect(pagina.ok && pagina.valor.titulo).toBe('Nombres e iconos');
    expect(pagina.ok && pagina.valor.pestana).toBe('material');
    const cuerpo = cuerpoDe(peticion, 'dominio=nm-pagina');
    expect(cuerpo).toContain('<h2 id="objetivo-1">Objetivo 1 de 1</h2>');
    expect(cuerpo).toContain('<span class="marca marca--aviso">Propuesto por la IA</span>');
    expect(cuerpo).toContain('name="nombre" value="Fracciones"');
    expect(cuerpo).toContain('maxlength="30"');
  });

  // @MATE-10.17
  it('la fila abierta lleva su rejilla de sugeridos, «Ver todos» y el id del objetivo oculto', () => {
    const cuerpo = cuerpoDe(conPropuesta('nm-rejilla'), 'dominio=nm-rejilla&objetivo=O1');
    expect(cuerpo).toContain('Iconos que sugiere la IA');
    expect(cuerpo).toContain('type="radio" name="icono" value="i1" checked');
    expect(cuerpo).toContain('type="radio" name="icono" value="tema-general"');
    expect(cuerpo).toContain('href="/material/iconos?dominio=nm-rejilla&amp;objetivo=O1&amp;desde=nombres"');
    expect(cuerpo).toContain('<input type="hidden" name="objetivo" value="O1">');
    expect(cuerpo).not.toContain('<h3');
  });

  // @MATE-10.17
  it('con un objetivo que no está entre las filas, se abre la primera', () => {
    const cuerpo = cuerpoDe(conPropuesta('nm-no-esta'), 'dominio=nm-no-esta&objetivo=O99');
    expect(cuerpo).toContain('<input type="hidden" name="objetivo" value="O1">');
    expect(cuerpo).toContain('<form method="post" action="/material/nombres">');
  });

  // @MATE-10.14
  it('sin propuesta, la fila sale sin marca, con la instrucción y el catálogo entero', () => {
    const cuerpo = cuerpoDe(sinPropuesta('nm-sin-ia'), 'dominio=nm-sin-ia');
    expect(cuerpo).not.toContain('marca--aviso');
    expect(cuerpo).toContain('Escribe un nombre corto y elige un icono para cada objetivo.');
    expect(cuerpo).toContain('<p class="texto-suave">Instrucción de O1</p>');
    expect(cuerpo).toContain('name="nombre" value=""');
    expect(cuerpo).toContain('<h3 id="ambito-0">Ámbito A</h3>');
    expect(cuerpo).toContain('<h3 id="ambito-1">Tema general</h3>');
    expect(cuerpo).not.toContain('Ver todos');
  });

  // @MATE-10.14
  it('sin objetivos por revisar, la página lo dice y no hay formulario', () => {
    const peticion = peticionConBorrador('nm-vacio', {});
    // Un dominio sin objetivos aprobados: la aplicación responde con cero filas.
    const sinFilas = conCasos(peticion, {
      abrirRevisionDeNombres: () => aceptar({ propuestas: [], catalogoEntero: false, longitudMaximaDelNombre: 30 }),
    });
    const cuerpo = cuerpoDe(sinFilas, 'dominio=nm-vacio');
    expect(cuerpo).toContain('No hay nombres ni iconos por revisar.');
    expect(cuerpo).not.toContain('<form');
    expect(cuerpo).not.toContain('Aprobar los nombres');
  });

  // @MATE-10.11
  it('un dominio que no vale es un 404 con el rechazo de la aplicación', () => {
    const pagina = pedir(conPropuesta('nm-valido'), 'dominio=No%20Vale');
    expect(pagina.ok).toBe(false);
    expect(!pagina.ok && pagina.motivo).not.toBe('');
  });

  // @MATE-10.11
  it('sin parámetros es un 404', () => {
    expect(pedir(conPropuesta('nm-nada'), '').ok).toBe(false);
  });

  // @MATE-10.7
  it('abrir la revisión pide a la IA los nombres que faltan, y la página sale sin esperarla', () => {
    const peticion = conPropuesta('nm-pide');
    const pedirNombresEIconos = vi.fn(() => new Promise<never>(() => undefined));
    const cuerpo = cuerpoDe(conCasos(peticion, { pedirNombresEIconos }), 'dominio=nm-pide');
    expect(pedirNombresEIconos).toHaveBeenCalledWith({ dominio: 'nm-pide' });
    expect(cuerpo).toContain('<h1>Nombres e iconos</h1>');
  });

  // @MATE-10.7
  it('un dominio que no vale no pide nada a la IA', () => {
    const pedirNombresEIconos = vi.fn(() => new Promise<never>(() => undefined));
    pedir(conCasos(conPropuesta('nm-no-pide'), { pedirNombresEIconos }), 'dominio=No%20Vale');
    expect(pedirNombresEIconos).not.toHaveBeenCalled();
  });
});

describe('POST /material/nombres', () => {
  // @MATE-10.12
  it('aceptado, guarda el nombre y el icono y vuelve a su fila', async () => {
    const peticion = conPropuesta('nm-guarda');
    const destino = await guardar(peticion, {
      dominio: 'nm-guarda',
      objetivo: 'O1',
      nombre: 'Derivadas',
      icono: 'i2',
    });
    expect(destino).toBe('/material/nombres?dominio=nm-guarda&objetivo=O1');
    const cuerpo = cuerpoDe(peticion, 'dominio=nm-guarda&objetivo=O1');
    expect(cuerpo).toContain('name="nombre" value="Derivadas"');
    expect(cuerpo).toContain('type="radio" name="icono" value="i2" checked');
    // La persona lo cambió: ya no es «Propuesto por la IA».
    expect(cuerpo).not.toContain('marca--aviso');
    expect(cuerpo).not.toContain('campo--error');
  });

  // @MATE-10.14
  it('sin IA, la persona escribe el nombre y elige el icono de una fila sin propuesta', async () => {
    const peticion = sinPropuesta('nm-sin-ia-guarda');
    const destino = await guardar(peticion, {
      dominio: 'nm-sin-ia-guarda',
      objetivo: 'O1',
      nombre: 'Sumas',
      icono: 'tema-general',
    });
    expect(destino).toBe('/material/nombres?dominio=nm-sin-ia-guarda&objetivo=O1');
    const cuerpo = cuerpoDe(peticion, 'dominio=nm-sin-ia-guarda');
    expect(cuerpo).toContain('name="nombre" value="Sumas"');
    expect(cuerpo).toContain('type="radio" name="icono" value="tema-general" checked');
  });

  // @MATE-10.12
  it('un nombre rechazado vuelve a la fila con el ancla del nombre y enseña lo escrito y el motivo una sola vez', async () => {
    const peticion = conPropuesta('nm-rechaza-nombre');
    const largo = 'x'.repeat(31);
    const destino = await guardar(peticion, {
      dominio: 'nm-rechaza-nombre',
      objetivo: 'O1',
      nombre: largo,
      icono: 'i2',
    });
    expect(destino).toBe('/material/nombres?dominio=nm-rechaza-nombre&objetivo=O1#error-nombre');
    const cuerpo = cuerpoDe(peticion, 'dominio=nm-rechaza-nombre&objetivo=O1');
    expect(cuerpo).toContain(`name="nombre" value="${largo}"`);
    expect(cuerpo).toContain('type="radio" name="icono" value="i2" checked');
    expect(cuerpo).toContain('<div class="campo campo--error">');
    expect(cuerpo).toContain('id="error-nombre" role="alert"');
    expect(cuerpo).toContain('su nombre pasa de 30 caracteres');
    // El rechazo se gasta al leerlo: al recargar, la fila vuelve a lo guardado.
    const recargada = cuerpoDe(peticion, 'dominio=nm-rechaza-nombre&objetivo=O1');
    expect(recargada).toContain('name="nombre" value="Fracciones"');
    expect(recargada).not.toContain('campo--error');
  });

  // @MATE-10.12
  it('un icono rechazado vuelve a la fila con el ancla del icono y el motivo tras la rejilla', async () => {
    const peticion = conPropuesta('nm-rechaza-icono');
    const destino = await guardar(peticion, {
      dominio: 'nm-rechaza-icono',
      objetivo: 'O1',
      nombre: 'Derivadas',
      icono: 'no-existe',
    });
    expect(destino).toBe('/material/nombres?dominio=nm-rechaza-icono&objetivo=O1#error-icono');
    const cuerpo = cuerpoDe(peticion, 'dominio=nm-rechaza-icono&objetivo=O1');
    expect(cuerpo).toContain('id="error-icono" role="alert"');
    expect(cuerpo).toContain('su icono no está en el catálogo');
    expect(cuerpo).toContain('name="nombre" value="Derivadas"');
  });

  // @MATE-10.12
  it('un rechazo que no es de un campo lleva el ancla general y el motivo arriba del formulario', async () => {
    const base = conPropuesta('nm-rechaza-general');
    const peticion = conCasos(base, { corregirNombreEIcono: () => rechazar('La revisión no se puede cambiar ahora') });
    const destino = await guardar(peticion, {
      dominio: 'nm-rechaza-general',
      objetivo: 'O1',
      nombre: 'Algo',
      icono: 'i1',
    });
    expect(destino).toBe('/material/nombres?dominio=nm-rechaza-general&objetivo=O1#error-general');
    const cuerpo = cuerpoDe(peticion, 'dominio=nm-rechaza-general&objetivo=O1');
    expect(cuerpo).toContain('id="error-general" role="alert"');
    expect(cuerpo).toContain('La revisión no se puede cambiar ahora');
    expect(cuerpo).not.toContain('campo--error');
  });

  // @MATE-10.12
  it('el campo del rechazo pasa por las etiquetas de la pantalla antes de apuntarse', async () => {
    const base = conPropuesta('nm-etiqueta');
    const peticion = conCasos(base, {
      corregirNombreEIcono: () => rechazarElCampo('nombre', 'falta o no es válido «nombre» en el objetivo O1'),
    });
    await guardar(peticion, { dominio: 'nm-etiqueta', objetivo: 'O1', nombre: '', icono: 'i1' });
    const cuerpo = cuerpoDe(peticion, 'dominio=nm-etiqueta&objetivo=O1');
    expect(cuerpo).toContain('falta o no es válido «Nombre» en el objetivo O1');
  });

  // @MATE-10.12
  it('un dominio que no vale redirige a /material', async () => {
    const destino = await guardar(conPropuesta('nm-valido-post'), {
      dominio: 'No Vale',
      objetivo: 'O1',
      nombre: 'Algo',
      icono: 'i1',
    });
    expect(destino).toBe('/material');
  });

  // @MATE-10.12
  it('si no llega el icono, solo se cambia el nombre', async () => {
    const corregirNombreEIcono = vi.fn(() => aceptar(null));
    const peticion = conCasos(conPropuesta('nm-solo-nombre'), { corregirNombreEIcono });
    await guardar(peticion, { dominio: 'nm-solo-nombre', objetivo: 'O1', nombre: 'Otro' });
    expect(corregirNombreEIcono).toHaveBeenCalledWith({ dominio: 'nm-solo-nombre', objetivo: 'O1', nombre: 'Otro' });
  });
});

describe('POST /material/nombres/aprobar', () => {
  // @MATE-10.13
  it('aprueba todos los nombres y los iconos y vuelve a Material', async () => {
    const peticion = conPropuesta('nm-aprueba');
    const destino = await aprobar(peticion, { dominio: 'nm-aprueba' });
    expect(destino).toBe('/material?dominio=nm-aprueba');
    // Ya no queda nada por revisar: la fila se enseña como aprobada, sin la marca de la IA.
    const cuerpo = cuerpoDe(peticion, 'dominio=nm-aprueba');
    expect(cuerpo).not.toContain('marca--aviso');
  });

  // @MATE-10.13
  it('llama a la aplicación con el dominio', async () => {
    const aprobarNombresEIconos = vi.fn(() => aceptar(null));
    await aprobar(conCasos(conPropuesta('nm-llama'), { aprobarNombresEIconos }), { dominio: 'nm-llama' });
    expect(aprobarNombresEIconos).toHaveBeenCalledWith({ dominio: 'nm-llama' });
  });

  // @MATE-10.13
  it('si la aplicación lo rechaza, vuelve a la revisión', async () => {
    const peticion = conCasos(conPropuesta('nm-rechaza-aprobar'), {
      aprobarNombresEIconos: () => rechazar('Falta el nombre de un objetivo'),
    });
    const destino = await aprobar(peticion, { dominio: 'nm-rechaza-aprobar' });
    expect(destino).toBe('/material/nombres?dominio=nm-rechaza-aprobar');
  });

  // @MATE-10.13
  it('un dominio que no vale redirige a /material, sin aprobar nada', async () => {
    const aprobarNombresEIconos = vi.fn(() => aceptar(null));
    const peticion = conCasos(conPropuesta('nm-valido-aprobar'), { aprobarNombresEIconos });
    expect(await aprobar(peticion, { dominio: 'No Vale' })).toBe('/material');
    expect(aprobarNombresEIconos).not.toHaveBeenCalled();
  });

  // @MATE-10.13
  it('sin dominio redirige a /material', async () => {
    expect(await aprobar(conPropuesta('nm-sin-dominio'), {})).toBe('/material');
  });
});
