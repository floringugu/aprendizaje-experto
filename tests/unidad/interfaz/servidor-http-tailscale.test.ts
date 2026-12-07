import { describe, expect, it } from 'vitest';
import { pedirConHost, servidorPorTest } from './servidor-de-prueba.ts';

// El servidor con la red privada de Tailscale (100.64.0.0/10): el filtro de direcciones, el `Host` y /emparejar.

const arrancar = servidorPorTest();

const TAILSCALE = '100.64.0.7';
const CASA = '192.168.1.20';
const NOMBRES_PROPIOS = [TAILSCALE, CASA];

describe('la dirección remota de Tailscale pasa el filtro', () => {
  it.each(['100.64.0.1', '100.127.255.254'])('deja pasar %s con el Host de Tailscale', async (remota) => {
    const { url, puerto } = await arrancar({ nombresPropios: NOMBRES_PROPIOS, direccionRemota: () => remota });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${TAILSCALE}:${String(puerto)}`);
    expect(respuesta.estado).toBe(200);
  });

  it.each(['100.63.255.255', '100.128.0.0', '8.8.8.8'])('da 403 a %s, fuera del rango', async (remota) => {
    const { url, puerto } = await arrancar({ nombresPropios: NOMBRES_PROPIOS, direccionRemota: () => remota });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${TAILSCALE}:${String(puerto)}`);
    expect(respuesta.estado).toBe(403);
  });
});

describe('el Host con Tailscale', () => {
  it.each([TAILSCALE, CASA])('deja pasar %s con el puerto del servidor', async (host) => {
    const { url, puerto } = await arrancar({ nombresPropios: NOMBRES_PROPIOS });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${host}:${String(puerto)}`);
    expect(respuesta.estado).toBe(200);
  });

  it.each(['mala.example', '100.64.0.8'])('da 421 a %s, que no es un nombre del PC', async (host) => {
    const { url, puerto } = await arrancar({ nombresPropios: NOMBRES_PROPIOS });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${host}:${String(puerto)}`);
    expect(respuesta.estado).toBe(421);
  });

  it('sin nombres propios indicados, el Host de Tailscale da 421: solo vale el que el servidor conoce', async () => {
    const { url, puerto } = await arrancar();
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${TAILSCALE}:${String(puerto)}`);
    expect(respuesta.estado).toBe(421);
  });
});

describe('GET /emparejar con Tailscale: solo desde el PC', () => {
  it('da 403 sin QR a una dirección de Tailscale con el Host de Tailscale', async () => {
    const { url, puerto } = await arrancar({ nombresPropios: NOMBRES_PROPIOS, direccionRemota: () => '100.64.0.1' });
    const respuesta = await pedirConHost(`${url}/emparejar`, `${TAILSCALE}:${String(puerto)}`);
    expect(respuesta.estado).toBe(403);
    expect(respuesta.cuerpo).not.toContain('svg');
  });

  it('desde loopback con Host localhost sigue dando la página con el QR', async () => {
    const { url, puerto } = await arrancar({ nombresPropios: NOMBRES_PROPIOS });
    const respuesta = await pedirConHost(`${url}/emparejar`, `localhost:${String(puerto)}`);
    expect(respuesta.estado).toBe(200);
    expect(respuesta.cuerpo).toContain('svg');
  });
});
