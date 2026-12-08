import { connect } from 'node:net';
import { describe, expect, it } from 'vitest';
import { pedirConHost, servidorPorTest } from './servidor-de-prueba.ts';

// El servidor con origen HTTPS (`ORIGEN`, pant-pantalla-completa): el `Host` del origen, la cookie `Secure`, el 301 de
// la dirección vieja y que loopback nunca redirige. Sin origen, lo de siempre.

const arrancar = servidorPorTest();

const ORIGEN = 'https://periciapp.ts.net';
const HOST_DEL_ORIGEN = 'periciapp.ts.net';
const DIRECCION_VIEJA = '192.168.1.20';
const DESDE_EL_PC = { direccionRemota: () => '127.0.0.1' };

describe('el Host del origen', () => {
  it('sin puerto se acepta, con la petición que llega desde 127.0.0.1 (tailscale serve)', async () => {
    const { url } = await arrancar({ origen: ORIGEN, ...DESDE_EL_PC });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, HOST_DEL_ORIGEN);
    expect(respuesta.estado).toBe(200);
  });

  it('con el puerto del servidor no vale: un GET se redirige al origen, un POST da 421', async () => {
    const { url, puerto } = await arrancar({ origen: ORIGEN, ...DESDE_EL_PC });
    const host = `${HOST_DEL_ORIGEN}:${String(puerto)}`;
    const get = await pedirConHost(`${url}/cliente/hoja.ts`, host);
    expect(get.estado).toBe(301);
    expect(get.cabeceras['location']).toBe(`${ORIGEN}/cliente/hoja.ts`);
    expect((await pedirConHost(`${url}/`, host, { metodo: 'POST' })).estado).toBe(421);
  });

  it('un Host ajeno redirige al origen, nunca a sí mismo', async () => {
    const { url } = await arrancar({ origen: ORIGEN });
    const respuesta = await pedirConHost(`${url}/material`, 'mala.example');
    expect(respuesta.estado).toBe(301);
    expect(respuesta.cabeceras['location']).toBe(`${ORIGEN}/material`);
  });

  it('un Host que falta da 421, no 301', async () => {
    const { puerto } = await arrancar({ origen: ORIGEN });
    // HTTP/1.0 no exige `Host`, y `request` siempre lo pone: se habla con el socket en crudo.
    const primeraLinea = await new Promise<string>((resolver, rechazar) => {
      const conexion = connect(puerto, '127.0.0.1', () => {
        conexion.write('GET / HTTP/1.0\r\n\r\n');
      });
      conexion.on('data', (trozo: Buffer) => {
        resolver(trozo.toString('utf8').split('\r\n')[0] ?? '');
        conexion.destroy();
      });
      conexion.on('error', rechazar);
    });
    expect(primeraLinea).toContain('421');
  });
});

describe('la dirección vieja con origen', () => {
  it('un GET con la ruta y la consulta da 301 al origen con la misma ruta y consulta', async () => {
    const { url, puerto } = await arrancar({ origen: ORIGEN, nombresPropios: [DIRECCION_VIEJA] });
    const respuesta = await pedirConHost(`${url}/material?x=1&y=2`, `${DIRECCION_VIEJA}:${String(puerto)}`);
    expect(respuesta.estado).toBe(301);
    expect(respuesta.cabeceras['location']).toBe(`${ORIGEN}/material?x=1&y=2`);
    expect(respuesta.cuerpo).toBe('');
  });

  it('un HEAD también da 301', async () => {
    const { url, puerto } = await arrancar({ origen: ORIGEN, nombresPropios: [DIRECCION_VIEJA] });
    const respuesta = await pedirConHost(`${url}/material?x=1`, `${DIRECCION_VIEJA}:${String(puerto)}`, {
      metodo: 'HEAD',
    });
    expect(respuesta.estado).toBe(301);
    expect(respuesta.cabeceras['location']).toBe(`${ORIGEN}/material?x=1`);
  });

  it('un POST da 421: no se redirige lo que escribe', async () => {
    const { url, puerto } = await arrancar({ origen: ORIGEN, nombresPropios: [DIRECCION_VIEJA] });
    const respuesta = await pedirConHost(`${url}/material`, `${DIRECCION_VIEJA}:${String(puerto)}`, { metodo: 'POST' });
    expect(respuesta.estado).toBe(421);
  });

  it('un PUT da 421', async () => {
    const { url, puerto } = await arrancar({ origen: ORIGEN, nombresPropios: [DIRECCION_VIEJA] });
    const respuesta = await pedirConHost(`${url}/material`, `${DIRECCION_VIEJA}:${String(puerto)}`, { metodo: 'PUT' });
    expect(respuesta.estado).toBe(421);
  });

  it('una ruta que empieza por // no saca de origen', async () => {
    const { url } = await arrancar({ origen: ORIGEN });
    const respuesta = await pedirConHost(`${url}//evil.example/x`, 'mala.example');
    expect(respuesta.estado).toBe(301);
    expect(String(respuesta.cabeceras['location']).startsWith(`${ORIGEN}/`)).toBe(true);
  });

  it('con el Host del origen, un HEAD sigue dando 405: el servidor solo contesta GET y POST', async () => {
    const { url } = await arrancar({ origen: ORIGEN, ...DESDE_EL_PC });
    const respuesta = await pedirConHost(`${url}/material`, HOST_DEL_ORIGEN, { metodo: 'HEAD' });
    expect(respuesta.estado).toBe(405);
  });
});

describe('loopback con origen', () => {
  it.each(['localhost', '127.0.0.1', '[::1]'])('el Host %s con el puerto nunca redirige', async (nombre) => {
    const { url, puerto } = await arrancar({ origen: ORIGEN });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${nombre}:${String(puerto)}`);
    expect(respuesta.estado).toBe(200);
  });

  it.each(['localhost', '127.0.0.1', '[::1]'])('el Host %s con otro puerto da 421, nunca 301', async (nombre) => {
    const { url, puerto } = await arrancar({ origen: ORIGEN });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${nombre}:${String(puerto + 1)}`);
    expect(respuesta.estado).toBe(421);
    expect(respuesta.cabeceras['location']).toBeUndefined();
  });

  it.each(['localhost', '127.0.0.1', '[::1]'])('el Host %s sin puerto da 421, nunca 301', async (nombre) => {
    const { url } = await arrancar({ origen: ORIGEN });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, nombre);
    expect(respuesta.estado).toBe(421);
  });
});

describe('/emparejar con origen: solo con Host de loopback', () => {
  it('desde 127.0.0.1 con el Host del origen da 403 sin QR', async () => {
    const { url } = await arrancar({ origen: ORIGEN, ...DESDE_EL_PC });
    const respuesta = await pedirConHost(`${url}/emparejar`, HOST_DEL_ORIGEN);
    expect(respuesta.estado).toBe(403);
    expect(respuesta.cuerpo).not.toContain('svg');
  });

  it('desde 127.0.0.1 con localhost:<puerto> da la página con el QR', async () => {
    const { url, puerto } = await arrancar({ origen: ORIGEN, ...DESDE_EL_PC });
    const respuesta = await pedirConHost(`${url}/emparejar`, `localhost:${String(puerto)}`);
    expect([respuesta.estado, respuesta.cuerpo.includes('<svg')]).toEqual([200, true]);
  });
});

describe('/emparejar con origen: lo que llega por el proxy no vale', () => {
  // `tailscale serve` (un proxy inverso de Go) añade `X-Forwarded-For` a todo lo que reenvía y todo llega desde 127.0.0.1:
  // sin esta guarda, un dispositivo de la red mandaría `Host: localhost:<puerto>` y abriría el emparejamiento.
  it('da 403 sin QR aunque venga con Host de loopback desde 127.0.0.1', async () => {
    const { url, puerto } = await arrancar({ origen: ORIGEN, ...DESDE_EL_PC });
    const respuesta = await pedirConHost(`${url}/emparejar`, `localhost:${String(puerto)}`, {
      cabeceras: { 'X-Forwarded-For': '100.64.0.9' },
    });
    expect(respuesta.estado).toBe(403);
    expect(respuesta.cuerpo).not.toContain('svg');
  });

  it('sin origen, la cabecera no cambia nada: el PC sigue emparejando', async () => {
    const { url, puerto } = await arrancar(DESDE_EL_PC);
    const respuesta = await pedirConHost(`${url}/emparejar`, `localhost:${String(puerto)}`, {
      cabeceras: { 'X-Forwarded-For': '100.64.0.9' },
    });
    expect(respuesta.estado).toBe(200);
  });
});

describe('la cookie del dispositivo', () => {
  async function cookieAlEmparejar(origen: string | undefined): Promise<string> {
    const { url, puerto, aplicacion } = await arrancar(origen === undefined ? {} : { origen });
    const clave = aplicacion.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
    const respuesta = await pedirConHost(`${url}/entrar?clave=${clave}`, `localhost:${String(puerto)}`);
    expect(respuesta.estado).toBe(303);
    return String(respuesta.cabeceras['set-cookie']);
  }

  it('con origen lleva Secure', async () => {
    const cookie = await cookieAlEmparejar(ORIGEN);
    expect(cookie).toContain('dispositivo=');
    expect(cookie).toContain('; Secure');
  });

  it('sin origen no lleva Secure', async () => {
    const cookie = await cookieAlEmparejar(undefined);
    expect(cookie).toContain('dispositivo=');
    expect(cookie).not.toContain('Secure');
  });
});

describe('sin origen', () => {
  it('un Host ajeno da 421, no 301', async () => {
    const { url, puerto } = await arrancar();
    const respuesta = await pedirConHost(`${url}/material`, `mala.example:${String(puerto)}`);
    expect(respuesta.estado).toBe(421);
    expect(respuesta.cabeceras['location']).toBeUndefined();
  });

  it('los nombres propios valen con el puerto', async () => {
    const { url, puerto } = await arrancar({ nombresPropios: [DIRECCION_VIEJA] });
    const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${DIRECCION_VIEJA}:${String(puerto)}`);
    expect(respuesta.estado).toBe(200);
  });
});
