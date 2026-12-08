import { afterEach, describe, expect, it, vi } from 'vitest';
import { BYTES_MAXIMOS_DESCARGA_WEB } from '../../../../src/dominio/comun/unidades.ts';
import { BYTES_MAXIMOS_DE_UNA_SUBIDA } from '../../../../src/interfaz/render/pantalla-web.ts';
import { pdfDePrueba } from '../../../aceptacion/soporte/pdf.ts';
import { publicarUnFicheroEnFlujo, servidorPorTest, UN_MEBIBYTE } from '../servidor-de-prueba.ts';
import type { ServidorDePrueba } from '../servidor-de-prueba.ts';

// Subir ficheros a Material de punta a punta (PANT, `pant-anadir-archivos`): el servidor de verdad con las pantallas de
// verdad, un `multipart/form-data` de verdad con varios ficheros, la redirección y la página a la que lleva.

const arrancar = servidorPorTest();

/** Un servidor con un móvil emparejado, y cómo hablarle: subir un formulario y pedir una página con su cookie. */
async function conMovil() {
  const servidor = await arrancar();
  const cookie = `dispositivo=${servidor.emparejarMovil()}`;
  const subir = (formulario: FormData) =>
    fetch(`${servidor.url}/material/subir`, {
      method: 'POST',
      redirect: 'manual',
      headers: { Origin: servidor.url, Cookie: cookie },
      body: formulario,
    });
  /** Sigue la redirección de una respuesta como lo haría el navegador y devuelve el HTML de la página a la que lleva. */
  const seguir = async (respuesta: Response): Promise<string> => {
    const destino = respuesta.headers.get('location') ?? '';
    return await (await fetch(`${servidor.url}${destino}`, { headers: { Cookie: cookie } })).text();
  };
  return { servidor, subir, seguir, cookie };
}

/** Un PDF de verdad con una línea de texto, como fichero para el formulario. */
const pdf = (nombre: string, texto: string): File => new File([new Uint8Array(pdfDePrueba([[texto]]))], nombre);

function formularioCon(dominio: string, ficheros: readonly File[]): FormData {
  const formulario = new FormData();
  formulario.append('dominio', dominio);
  for (const fichero of ficheros) {
    formulario.append('fichero', fichero);
  }
  return formulario;
}

/** Espía `anadirMaterial` de la aplicación del servidor (la misma que usan las pantallas) y apunta el nombre de cada fichero. */
function espiarLosNombres(servidor: ServidorDePrueba): string[] {
  const nombres: string[] = [];
  const original = servidor.aplicacion.anadirMaterial.bind(servidor.aplicacion);
  vi.spyOn(servidor.aplicacion, 'anadirMaterial').mockImplementation((peticion) => {
    nombres.push('nombre' in peticion ? peticion.nombre : peticion.url);
    return original(peticion);
  });
  return nombres;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /material/subir con el servidor de verdad', () => {
  it('varios ficheros en un POST llegan todos, en orden, y la página a la que redirige los nombra, escapados', async () => {
    const { servidor, subir, seguir } = await conMovil();
    const nombres = espiarLosNombres(servidor);
    const formulario = formularioCon('e2e-varios', [
      pdf('primero.pdf', 'Texto del primero'),
      pdf('<b>segundo.pdf', 'Texto del segundo'),
      pdf('tercero.pdf', 'Texto del tercero'),
    ]);
    const respuesta = await subir(formulario);
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('location')).toBe('/material?dominio=e2e-varios#anadido-ficheros');
    expect(nombres).toEqual(['primero.pdf', '<b>segundo.pdf', 'tercero.pdf']);
    const html = await seguir(respuesta);
    expect(html).toContain('<p>Se han añadido los 3 ficheros.</p>');
    expect(html).toContain('<li><span>«primero.pdf»</span><span class="marca">Añadido</span></li>');
    expect(html).toContain('<li><span>«&lt;b&gt;segundo.pdf»</span><span class="marca">Añadido</span></li>');
    expect(html).not.toContain('<b>segundo');
    // Y están en el material del dominio.
    expect(servidor.aplicacion.listarMaterial({ dominio: 'e2e-varios' })).toEqual({
      ok: true,
      valor: ['primero.pdf', '<b>segundo.pdf', 'tercero.pdf'],
    });
  });

  it('uno de tipo no admitido se rechaza y los demás entran', async () => {
    const { subir, seguir } = await conMovil();
    const formulario = formularioCon('e2e-tipo', [
      pdf('bien.pdf', 'Texto de bien'),
      new File(['hola'], 'notas.txt'),
      pdf('tambien.pdf', 'Texto de tambien'),
    ]);
    const html = await seguir(await subir(formulario));
    expect(html).toContain('<p>Se han añadido 2 de 3 ficheros.</p>');
    expect(html).toContain(
      '<li><span>«notas.txt»</span><span class="marca">No añadido</span>' +
        '<p class="texto-suave">Solo se admiten PDF, PPTX y DOCX.</p></li>',
    );
    expect(html).toContain('<li><span>«tambien.pdf»</span><span class="marca">Añadido</span></li>');
  });

  it('uno de más de 50 MB se rechaza con su motivo, sin llamar a la aplicación, y los demás entran', async () => {
    const { servidor, subir, seguir } = await conMovil();
    const nombres = espiarLosNombres(servidor);
    const grande = new File([new Uint8Array(BYTES_MAXIMOS_DESCARGA_WEB + 1)], 'enorme.pdf');
    const formulario = formularioCon('e2e-grande', [pdf('antes.pdf', 'Texto de antes'), grande]);
    const html = await seguir(await subir(formulario));
    expect(nombres).toEqual(['antes.pdf']);
    expect(html).toContain('<p>Se han añadido 1 de 2 ficheros.</p>');
    expect(html).toContain(
      '<li><span>«enorme.pdf»</span><span class="marca">No añadido</span><p class="texto-suave">Pasa de 50 MB.</p></li>',
    );
  }, 60_000);

  it('más de 200 MB en total no añade nada y Material lo dice, una vez, en una página normal', async () => {
    const { servidor, cookie } = await conMovil();
    const nombres = espiarLosNombres(servidor);
    const respuesta = await publicarUnFicheroEnFlujo(
      servidor,
      '/material/subir',
      BYTES_MAXIMOS_DE_UNA_SUBIDA / UN_MEBIBYTE + 1,
    );
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('location')).toBe('/material#aviso-de-subida');
    expect(nombres).toEqual([]);
    const pagina = await fetch(`${servidor.url}/material`, { headers: { Cookie: cookie } });
    expect(pagina.status).toBe(200);
    expect(await pagina.text()).toContain(
      '<p>No se ha añadido nada: la subida pasa de 200 MB. Sube menos ficheros cada vez.</p>',
    );
    expect(await (await fetch(`${servidor.url}/material`, { headers: { Cookie: cookie } })).text()).not.toContain(
      'aviso-de-subida',
    );
  }, 60_000);

  it('un dominio nuevo escrito a mano se crea y sale en la página del dominio', async () => {
    const { servidor, subir, seguir } = await conMovil();
    expect(servidor.aplicacion.listarMaterial({ dominio: 'dominio-nuevo' })).toEqual({ ok: true, valor: [] });
    const respuesta = await subir(formularioCon('dominio-nuevo', [pdf('apuntes.pdf', 'Texto de los apuntes')]));
    expect(respuesta.headers.get('location')).toBe('/material?dominio=dominio-nuevo#anadido-ficheros');
    const html = await seguir(respuesta);
    expect(html).toContain('<h2 id="titulo-material">Material de dominio-nuevo</h2>');
    expect(html).toContain('<li><span>apuntes.pdf</span><span class="marca">PDF</span><form');
  });

  it('lo que lleva la hoja de «Añadir archivos» (fichero y dominio) basta: dominio nuevo escrito a mano y varios ficheros', async () => {
    const { servidor, subir, seguir, cookie } = await conMovil();
    // Material sin dominio ofrece la hoja con esos mismos nombres de campo.
    const material = await (await fetch(`${servidor.url}/material`, { headers: { Cookie: cookie } })).text();
    expect(material).toContain('name="fichero" type="file" accept=".pdf,.pptx,.docx" multiple required');
    expect(material).toContain('name="dominio" type="text" list="dominios-de-la-hoja"');
    const formulario = new FormData();
    formulario.append('fichero', pdf('uno.pdf', 'Texto de uno'));
    formulario.append('fichero', pdf('dos.pdf', 'Texto de dos'));
    formulario.append('dominio', 'desde-la-hoja');
    const respuesta = await subir(formulario);
    expect(respuesta.headers.get('location')).toBe('/material?dominio=desde-la-hoja#anadido-ficheros');
    const html = await seguir(respuesta);
    expect(html).toContain('<p>Se han añadido los 2 ficheros.</p>');
    expect(servidor.aplicacion.listarMaterial({ dominio: 'desde-la-hoja' })).toEqual({
      ok: true,
      valor: ['uno.pdf', 'dos.pdf'],
    });
  });

  it('un dominio que no vale no añade nada y Material lo dice, con su motivo', async () => {
    const { servidor, subir, seguir } = await conMovil();
    const nombres = espiarLosNombres(servidor);
    const respuesta = await subir(formularioCon('Dominio Mal Escrito', [pdf('a.pdf', 'Texto de a')]));
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('location')).toBe('/material#aviso-de-subida');
    expect(nombres).toEqual([]);
    const html = await seguir(respuesta);
    expect(html).toContain('<p>No se ha añadido nada. El nombre del dominio solo puede llevar letras minúsculas');
  });
});
