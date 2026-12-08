import { afterEach, describe, expect, it, vi } from 'vitest';
import { aceptar, rechazarPorCausa } from '../../../../src/aplicacion/comun/resultado.ts';
import type { Aplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { BYTES_MAXIMOS_DESCARGA_WEB } from '../../../../src/dominio/comun/unidades.ts';
import { pantalla } from '../../../../src/interfaz/pantallas/mate-material.ts';
import { gastarElAvisoDeSubida } from '../../../../src/interfaz/pantallas/material/anadidos.ts';
import { RUTA_DE_SUBIR } from '../../../../src/interfaz/pantallas/material/vista.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { pdfDePrueba } from '../../../aceptacion/soporte/pdf.ts';
import { conCasos, conFormulario, cuerpoDelDominio, enviarAccion, peticionEmparejada } from './peticion-de-prueba.ts';

// Subir varios ficheros a la vez por `POST /material/subir` (PANT, `pant-anadir-archivos`): cada uno se añade por su
// cuenta, uno detrás de otro, y el resumen dice cuáles entraron. Los dominios son de cada prueba (la memoria es del módulo).

const ARCHIVO = (nombre: string, ...bytes: number[]) => ({ nombre, bytes: new Uint8Array(bytes) });

/** Lo que recibe `anadirMaterial`. */
type PeticionMaterial = Parameters<Aplicacion['anadirMaterial']>[0];

/** El nombre del fichero de una petición de `anadirMaterial`; las de una URL no lo tienen. */
const nombreDe = (peticion: PeticionMaterial): string => ('nombre' in peticion ? peticion.nombre : '');

const enviar = (peticion: PeticionDePantalla): Promise<string> => enviarAccion(pantalla, RUTA_DE_SUBIR, peticion);

/** El cuerpo de `GET /material?dominio=<dominio>`. */
const cuerpoDe = (peticion: PeticionDePantalla, dominio: string): string =>
  cuerpoDelDominio(pantalla, peticion, dominio);

/** El cuerpo de `GET /material`, sin dominio. */
function cuerpoSinDominio(peticion: PeticionDePantalla): string {
  const pagina = pantalla.pagina({ ...peticion, parametros: new URLSearchParams() });
  if (pagina instanceof Promise || !pagina.ok) {
    throw new Error('La página de elegir dominio no debía rechazar');
  }
  return pagina.valor.cuerpo;
}

afterEach(() => {
  // El aviso es de todo el módulo: lo que una prueba deje sin gastar saldría en la siguiente.
  gastarElAvisoDeSubida();
});

describe('POST /material/subir con varios ficheros', () => {
  it('llegan todos a anadirMaterial, en su orden y de uno en uno', async () => {
    const eventos: string[] = [];
    const anadirMaterial = vi.fn(async (peticionDeMaterial: PeticionMaterial) => {
      eventos.push(`empieza ${nombreDe(peticionDeMaterial)}`);
      // Una espera real: si la acción no esperara a cada fichero, los eventos se mezclarían.
      await new Promise((resolver) => setTimeout(resolver, 5));
      eventos.push(`acaba ${nombreDe(peticionDeMaterial)}`);
      return aceptar({ paginasSinTexto: [] });
    });
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    const archivos = [ARCHIVO('uno.pdf', 1), ARCHIVO('dos.docx', 2), ARCHIVO('tres.pptx', 3)];
    const destino = await enviar(conFormulario(peticion, { dominio: 'varios-orden' }, { fichero: archivos }));
    expect(destino).toBe('/material?dominio=varios-orden#anadido-ficheros');
    expect(anadirMaterial.mock.calls.map(([llamada]) => llamada)).toEqual(
      archivos.map(({ nombre, bytes }) => ({ dominio: 'varios-orden', nombre, bytes })),
    );
    expect(eventos).toEqual([
      'empieza uno.pdf',
      'acaba uno.pdf',
      'empieza dos.docx',
      'acaba dos.docx',
      'empieza tres.pptx',
      'acaba tres.pptx',
    ]);
    const cuerpo = cuerpoDe(peticion, 'varios-orden');
    expect(cuerpo).toContain('<p>Se han añadido los 3 ficheros.</p>');
    expect(cuerpo.indexOf('«uno.pdf»')).toBeLessThan(cuerpo.indexOf('«dos.docx»'));
    expect(cuerpo.indexOf('«dos.docx»')).toBeLessThan(cuerpo.indexOf('«tres.pptx»'));
  });

  it('uno de tipo no admitido se rechaza y los demás entran', async () => {
    const anadirMaterial = vi.fn((peticionDeMaterial: PeticionMaterial) =>
      Promise.resolve(
        nombreDe(peticionDeMaterial).endsWith('.txt')
          ? rechazarPorCausa('tipo_no_admitido', 'Solo se admiten PDF, PPTX, DOCX y URL.')
          : aceptar({ paginasSinTexto: [] }),
      ),
    );
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    const archivos = [ARCHIVO('a.pdf', 1), ARCHIVO('notas.txt', 2), ARCHIVO('b.docx', 3)];
    await enviar(conFormulario(peticion, { dominio: 'varios-tipo' }, { fichero: archivos }));
    expect(anadirMaterial).toHaveBeenCalledTimes(3);
    const cuerpo = cuerpoDe(peticion, 'varios-tipo');
    expect(cuerpo).toContain('<p>Se han añadido 2 de 3 ficheros.</p>');
    expect(cuerpo).toContain('<li><span>«a.pdf»</span><span class="marca">Añadido</span></li>');
    expect(cuerpo).toContain(
      '<li><span>«notas.txt»</span><span class="marca">No añadido</span>' +
        '<p class="texto-suave">Solo se admiten PDF, PPTX y DOCX.</p></li>',
    );
    expect(cuerpo).toContain('<li><span>«b.docx»</span><span class="marca">Añadido</span></li>');
  });

  it('uno de más de 50 MB se rechaza con su motivo, sin llamar a la aplicación, y los demás entran', async () => {
    const recibidos: string[] = [];
    const anadirMaterial = vi.fn((peticionDeMaterial: PeticionMaterial) => {
      recibidos.push(nombreDe(peticionDeMaterial));
      return Promise.resolve(aceptar({ paginasSinTexto: [] }));
    });
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    const grande = { nombre: 'enorme.pdf', bytes: new Uint8Array(BYTES_MAXIMOS_DESCARGA_WEB + 1) };
    await enviar(
      conFormulario(
        peticion,
        { dominio: 'varios-grande' },
        { fichero: [ARCHIVO('antes.pdf', 1), grande, ARCHIVO('despues.pdf', 2)] },
      ),
    );
    expect(recibidos).toEqual(['antes.pdf', 'despues.pdf']);
    const cuerpo = cuerpoDe(peticion, 'varios-grande');
    expect(cuerpo).toContain('<p>Se han añadido 2 de 3 ficheros.</p>');
    expect(cuerpo).toContain(
      '<li><span>«enorme.pdf»</span><span class="marca">No añadido</span><p class="texto-suave">Pasa de 50 MB.</p></li>',
    );
  });

  it('uno de exactamente 50 MB sí se manda a la aplicación: el tope es «más de»', async () => {
    const anadirMaterial = vi.fn(() => Promise.resolve(aceptar({ paginasSinTexto: [] })));
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    const justo = { nombre: 'justo.pdf', bytes: new Uint8Array(BYTES_MAXIMOS_DESCARGA_WEB) };
    await enviar(conFormulario(peticion, { dominio: 'varios-justo' }, { fichero: justo }));
    expect(anadirMaterial).toHaveBeenCalledTimes(1);
    expect(cuerpoDe(peticion, 'varios-justo')).toContain('<p>Se ha añadido el fichero.</p>');
  });

  it('si todos se rechazan, el titular dice que no se añadió ninguno', async () => {
    const anadirMaterial = vi.fn(() => Promise.resolve(rechazarPorCausa('pdf_ilegible', 'No se puede leer.')));
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    const archivos = [ARCHIVO('a.pdf', 1), ARCHIVO('b.pdf', 2)];
    await enviar(conFormulario(peticion, { dominio: 'varios-ninguno' }, { fichero: archivos }));
    expect(cuerpoDe(peticion, 'varios-ninguno')).toContain('<p>No se ha añadido ningún fichero.</p>');
  });

  it('escapa el nombre de cada fichero en el resumen', async () => {
    const peticion = conCasos(peticionEmparejada(), {
      anadirMaterial: () => Promise.resolve(aceptar({ paginasSinTexto: [] })),
    });
    await enviar(conFormulario(peticion, { dominio: 'varios-escape' }, { fichero: ARCHIVO('<b>x</b>.pdf', 1) }));
    const cuerpo = cuerpoDe(peticion, 'varios-escape');
    expect(cuerpo).toContain('«&lt;b&gt;x&lt;/b&gt;.pdf»');
    expect(cuerpo).not.toContain('<b>x');
  });
});

describe('POST /material/subir que no añade nada', () => {
  it('una subida demasiado grande no llama a la aplicación y la página sin dominio lo dice, una vez', async () => {
    const anadirMaterial = vi.fn(() => Promise.resolve(aceptar({ paginasSinTexto: [] })));
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    // Lo que entrega el servidor: sin campos ni archivos, solo la marca.
    const destino = await enviar({ ...peticion, subidaDemasiadoGrande: true });
    expect(destino).toBe('/material#aviso-de-subida');
    expect(anadirMaterial).not.toHaveBeenCalled();
    expect(cuerpoSinDominio(peticion)).toContain(
      '<p>No se ha añadido nada: la subida pasa de 200 MB. Sube menos ficheros cada vez.</p>',
    );
    expect(cuerpoSinDominio(peticion)).not.toContain('aviso-de-subida');
  });

  it('la subida demasiado grande gana al dominio: aunque haya uno que valga, no se añade nada', async () => {
    const anadirMaterial = vi.fn(() => Promise.resolve(aceptar({ paginasSinTexto: [] })));
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    const conDominio = conFormulario(peticion, { dominio: 'grande-con-dominio' }, { fichero: ARCHIVO('a.pdf', 1) });
    expect(await enviar({ ...conDominio, subidaDemasiadoGrande: true })).toBe('/material#aviso-de-subida');
    expect(anadirMaterial).not.toHaveBeenCalled();
  });

  it('un dominio que no vale no llama a la aplicación y la página sin dominio lo dice, con su motivo', async () => {
    const anadirMaterial = vi.fn(() => Promise.resolve(aceptar({ paginasSinTexto: [] })));
    const peticion = conCasos(peticionEmparejada(), { anadirMaterial });
    const destino = await enviar(
      conFormulario(peticion, { dominio: 'Con Mayúsculas' }, { fichero: ARCHIVO('a.pdf', 1) }),
    );
    expect(destino).toBe('/material#aviso-de-subida');
    expect(anadirMaterial).not.toHaveBeenCalled();
    const cuerpo = cuerpoSinDominio(peticion);
    expect(cuerpo).toContain('<p>No se ha añadido nada. El nombre del dominio solo puede llevar letras minúsculas');
    expect(cuerpoSinDominio(peticion)).not.toContain('aviso-de-subida');
  });
});

describe('POST /material/subir con la aplicación de verdad', () => {
  it('un dominio nuevo escrito a mano se crea al subir: listarMaterial lo muestra después', async () => {
    const peticion = peticionEmparejada();
    expect(peticion.aplicacion.listarMaterial({ dominio: 'recien-escrito' })).toEqual(aceptar([]));
    const archivos = [
      { nombre: 'uno.pdf', bytes: pdfDePrueba([['Primer documento de texto']]) },
      { nombre: 'dos.pdf', bytes: pdfDePrueba([['Segundo documento de texto']]) },
    ];
    const destino = await enviar(conFormulario(peticion, { dominio: 'recien-escrito' }, { fichero: archivos }));
    expect(destino).toBe('/material?dominio=recien-escrito#anadido-ficheros');
    expect(peticion.aplicacion.listarMaterial({ dominio: 'recien-escrito' })).toEqual(aceptar(['uno.pdf', 'dos.pdf']));
    const cuerpo = cuerpoDe(peticion, 'recien-escrito');
    expect(cuerpo).toContain('<p>Se han añadido los 2 ficheros.</p>');
    expect(cuerpo).toContain('<li><span>uno.pdf</span><span class="marca">PDF</span><form');
  });

  it('con la aplicación de verdad, un fichero de otro tipo entre dos PDF se rechaza y los PDF entran', async () => {
    const peticion = peticionEmparejada();
    const archivos = [
      { nombre: 'bien.pdf', bytes: pdfDePrueba([['Texto de la primera']]) },
      { nombre: 'notas.txt', bytes: new Uint8Array([104, 105]) },
      { nombre: 'tambien.pdf', bytes: pdfDePrueba([['Texto de la segunda']]) },
    ];
    await enviar(conFormulario(peticion, { dominio: 'mezcla-real' }, { fichero: archivos }));
    expect(peticion.aplicacion.listarMaterial({ dominio: 'mezcla-real' })).toEqual(
      aceptar(['bien.pdf', 'tambien.pdf']),
    );
    const cuerpo = cuerpoDe(peticion, 'mezcla-real');
    expect(cuerpo).toContain('<p>Se han añadido 2 de 3 ficheros.</p>');
    expect(cuerpo).toContain('<p class="texto-suave">Solo se admiten PDF, PPTX y DOCX.</p>');
  });
});
