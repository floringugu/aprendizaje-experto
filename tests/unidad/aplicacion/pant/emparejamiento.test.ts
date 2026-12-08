import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import { dispositivoEmparejado } from '../../../../src/aplicacion/pant/emparejamiento.ts';
import { textoDeLaTarjeta } from '../../../../src/aplicacion/pant/tarjeta-de-rangos.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { TEMA_BASE } from './tema-de-prueba.ts';

function nuevaApp(ficheros = ficherosEnMemoria()) {
  const app = crearAplicacion(dependenciasDePrueba(ficheros.ficheros, () => ({})));
  return { app, ...ficheros };
}

/** La clave del texto del QR: lo que va tras `clave=`. */
function claveDelQr(texto: string): string {
  return texto.split('clave=')[1] ?? '';
}

function textoDeDispositivos(contenidos: Map<string, Uint8Array>): string | undefined {
  const bytes = contenidos.get('dispositivos.json');
  return bytes === undefined ? undefined : new TextDecoder().decode(bytes);
}

describe('abrirEmparejamiento (@PANT-1.1)', () => {
  it('el texto del QR lleva la dirección y una clave de 22 caracteres base64url', () => {
    const { app } = nuevaApp();
    const { texto } = app.abrirEmparejamiento();
    expect(texto).toMatch(/^http:\/\/192\.168\.1\.20:3000\/entrar\?clave=[A-Za-z0-9_-]{22}$/);
  });

  it('cada llamada da una clave distinta', () => {
    const { app } = nuevaApp();
    expect(claveDelQr(app.abrirEmparejamiento().texto)).not.toBe(claveDelQr(app.abrirEmparejamiento().texto));
  });
});

describe('emparejar (@PANT-1.3, @PANT-1.4, @PANT-1.5)', () => {
  it('con la clave viva da un token que abre las pantallas', () => {
    const { app } = nuevaApp();
    const resultado = app.emparejar({ clave: claveDelQr(app.abrirEmparejamiento().texto) });
    expect(resultado.ok).toBe(true);
    const dispositivo = resultado.ok ? resultado.valor.dispositivo : undefined;
    expect(dispositivo).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(app.abrirPantalla({ dispositivo, pantalla: 'hoy' })).toStrictEqual({
      ok: true,
      valor: {
        pantalla: 'hoy',
        tema: TEMA_BASE,
        dominios: [],
        aviso: TEXTO_DEL_AVISO,
        // La primera vez, justo tras el aviso, sale la tarjeta de los rangos con las semanas de la configuración de prueba (@PANT-12.1).
        tarjetaDeRangos: textoDeLaTarjeta([1, 4]),
      },
    });
  });

  it('una segunda abrirEmparejamiento sustituye a la primera: la anterior ya no empareja', () => {
    const { app, contenidos } = nuevaApp();
    const primera = claveDelQr(app.abrirEmparejamiento().texto);
    const segunda = claveDelQr(app.abrirEmparejamiento().texto);
    expect(app.emparejar({ clave: primera })).toStrictEqual({
      ok: false,
      motivo: 'Esta clave no vale: abre otro QR en el PC',
    });
    expect(contenidos.has('dispositivos.json')).toBe(false);
    expect(app.emparejar({ clave: segunda }).ok).toBe(true);
  });

  it('una clave gastada no empareja dos veces', () => {
    const { app } = nuevaApp();
    const clave = claveDelQr(app.abrirEmparejamiento().texto);
    expect(app.emparejar({ clave }).ok).toBe(true);
    expect(app.emparejar({ clave }).ok).toBe(false);
  });

  it('sin abrir ningún QR no empareja', () => {
    const { app } = nuevaApp();
    expect(app.emparejar({ clave: 'AAAAAAAAAAAAAAAAAAAAAA' }).ok).toBe(false);
  });

  it('una clave ajena no empareja, no escribe dispositivos.json y no gasta la clave viva', () => {
    const { app, contenidos } = nuevaApp();
    const clave = claveDelQr(app.abrirEmparejamiento().texto);
    expect(app.emparejar({ clave: 'AAAAAAAAAAAAAAAAAAAAAA' }).ok).toBe(false);
    expect(app.emparejar({ clave: '' }).ok).toBe(false);
    expect(contenidos.has('dispositivos.json')).toBe(false);
    expect(app.emparejar({ clave }).ok).toBe(true);
  });

  it('dispositivos.json guarda el hash SHA-256 del token y no el token', () => {
    const { app, contenidos } = nuevaApp();
    const resultado = app.emparejar({ clave: claveDelQr(app.abrirEmparejamiento().texto) });
    const token = resultado.ok ? resultado.valor.dispositivo : '';
    const texto = textoDeDispositivos(contenidos) ?? '';
    expect(texto).not.toContain(token);
    expect(JSON.parse(texto)).toStrictEqual({
      version: 1,
      dispositivos: [createHash('sha256').update(token).digest('hex')],
    });
  });

  it('un segundo dispositivo conserva el primero', () => {
    const { app } = nuevaApp();
    const primero = app.emparejar({ clave: claveDelQr(app.abrirEmparejamiento().texto) });
    const segundo = app.emparejar({ clave: claveDelQr(app.abrirEmparejamiento().texto) });
    const tokens = [primero, segundo].map((r) => (r.ok ? r.valor.dispositivo : undefined));
    for (const dispositivo of tokens) {
      expect(app.abrirPantalla({ dispositivo, pantalla: 'hoy' }).ok).toBe(true);
    }
  });

  it('un reinicio no obliga a emparejar otra vez: otra app sobre los mismos ficheros reconoce el token', () => {
    const { app, ficheros } = nuevaApp();
    const resultado = app.emparejar({ clave: claveDelQr(app.abrirEmparejamiento().texto) });
    const dispositivo = resultado.ok ? resultado.valor.dispositivo : undefined;
    const reiniciada = crearAplicacion(dependenciasDePrueba(ficheros, () => ({})));
    expect(reiniciada.abrirPantalla({ dispositivo, pantalla: 'hoy' }).ok).toBe(true);
  });

  it('si dispositivos.json no se puede leer, empareja empezando de cero', () => {
    const { app, contenidos } = nuevaApp();
    contenidos.set('dispositivos.json', new TextEncoder().encode('esto no es JSON'));
    const resultado = app.emparejar({ clave: claveDelQr(app.abrirEmparejamiento().texto) });
    expect(resultado.ok).toBe(true);
    const dispositivo = resultado.ok ? resultado.valor.dispositivo : undefined;
    expect(app.abrirPantalla({ dispositivo, pantalla: 'hoy' }).ok).toBe(true);
  });
});

describe('dispositivoEmparejado (@PANT-1.2)', () => {
  const hash = createHash('sha256').update('mi-token').digest('hex');

  it('reconoce el token cuyo hash está en la lista y no otro', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    contenidos.set('dispositivos.json', new TextEncoder().encode(JSON.stringify({ version: 1, dispositivos: [hash] })));
    expect(dispositivoEmparejado(ficheros, 'mi-token')).toBe(true);
    expect(dispositivoEmparejado(ficheros, 'otro-token')).toBe(false);
    expect(dispositivoEmparejado(ficheros, hash)).toBe(false);
  });

  it('sin token, sin fichero, con un fichero que no es JSON o mal formado da false', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    expect(dispositivoEmparejado(ficheros, 'mi-token')).toBe(false);
    expect(dispositivoEmparejado(ficheros, undefined)).toBe(false);
    for (const texto of ['no es JSON', '[]', 'null', '{"dispositivos": "x"}', '{"version": 1}']) {
      contenidos.set('dispositivos.json', new TextEncoder().encode(texto));
      expect(dispositivoEmparejado(ficheros, 'mi-token')).toBe(false);
    }
  });
});
