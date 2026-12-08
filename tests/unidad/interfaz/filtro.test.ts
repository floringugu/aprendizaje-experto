import type { NetworkInterfaceInfo } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  direccionParaElMovil,
  direccionPermitida,
  esLoopback,
  nombresDelServidor,
  origenIndicado,
  primeraIPv4DeTailscale,
  primeraIPv4Privada,
} from '../../../src/interfaz/filtro.ts';

// El filtro de direcciones del servidor (PANT, «El servidor»): la red local y Tailscale.

describe('direccionPermitida', () => {
  it.each([
    '127.0.0.1',
    '127.255.255.255',
    '::1',
    '10.0.0.1',
    '10.255.255.254',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.0.1',
    '192.168.255.254',
    '169.254.10.20',
    'fe80::1',
    'fe80::1%eth0',
    'fc00::1',
    'fd12:3456:789a::1',
    'FD12::1',
    '100.64.0.1',
    '100.127.255.254',
    'fd7a:115c:a1e0::1',
  ])('deja pasar %s', (direccion) => {
    expect(direccionPermitida(direccion)).toBe(true);
  });

  it.each([
    '::ffff:127.0.0.1',
    '::ffff:10.1.2.3',
    '::ffff:172.16.5.5',
    '::ffff:192.168.1.20',
    '::FFFF:192.168.1.20',
    '::ffff:169.254.1.1',
    '::ffff:100.64.0.1',
    '::ffff:100.127.255.254',
  ])('deja pasar %s, una IPv4 que llega por el socket de IPv6', (direccion) => {
    expect(direccionPermitida(direccion)).toBe(true);
  });

  it.each([
    '8.8.8.8',
    '11.0.0.1',
    '9.255.255.255',
    '172.15.255.255',
    '172.32.0.1',
    '192.167.255.255',
    '192.169.0.1',
    '169.253.0.1',
    '128.0.0.1',
    '100.63.255.255',
    '100.128.0.0',
    '2001:4860:4860::8888',
    'fe00::1',
    'fec0::1',
    'fbff::1',
    '::',
    '::ffff:8.8.8.8',
    '::ffff:172.32.0.1',
    '::ffff:192.169.1.1',
  ])('rechaza %s', (direccion) => {
    expect(direccionPermitida(direccion)).toBe(false);
  });

  it.each([undefined, '', 'localhost', 'no es una dirección', '192.168.1', '192.168.1.1.1'])(
    'rechaza lo que no es una dirección (%s)',
    (direccion) => {
      expect(direccionPermitida(direccion)).toBe(false);
    },
  );
});

describe('esLoopback', () => {
  it.each(['127.0.0.1', '127.1.2.3', '::1', '::ffff:127.0.0.1'])('%s es el propio PC', (direccion) => {
    expect(esLoopback(direccion)).toBe(true);
  });

  it.each(['192.168.1.20', '10.0.0.1', '126.255.255.255', '128.0.0.1', '::2', 'fe80::1', undefined, 'x'])(
    '%s no lo es',
    (direccion) => {
      expect(esLoopback(direccion)).toBe(false);
    },
  );

  it('una dirección de Tailscale no es el propio PC', () => {
    expect(esLoopback('100.64.0.1')).toBe(false);
  });
});

function interfaz(
  address: string,
  opciones: { family?: 'IPv4' | 'IPv6'; internal?: boolean } = {},
): NetworkInterfaceInfo {
  return {
    address,
    netmask: '255.255.255.0',
    family: opciones.family ?? 'IPv4',
    mac: '00:00:00:00:00:00',
    internal: opciones.internal ?? false,
    cidr: null,
  } as NetworkInterfaceInfo;
}

describe('primeraIPv4Privada', () => {
  it('da la primera IPv4 privada que no es interna', () => {
    const interfaces = {
      lo: [interfaz('127.0.0.1', { internal: true })],
      docker0: [interfaz('172.17.0.1')],
      wlan0: [interfaz('192.168.1.20')],
    };
    expect(primeraIPv4Privada(interfaces)).toBe('172.17.0.1');
  });

  it('salta las públicas, las de enlace local, las IPv6 y las internas', () => {
    const interfaces = {
      lo: [interfaz('10.0.0.5', { internal: true })],
      eth0: [interfaz('8.8.8.8'), interfaz('169.254.1.1'), interfaz('fd00::1', { family: 'IPv6' })],
      vacia: undefined,
      wlan0: [interfaz('10.1.2.3')],
    };
    expect(primeraIPv4Privada(interfaces)).toBe('10.1.2.3');
  });

  it('salta una IPv6 aunque sea una IPv4 privada escrita como ::ffff:… (no es la dirección que lee el móvil)', () => {
    const interfaces = {
      eth0: [interfaz('::ffff:10.1.2.3', { family: 'IPv6' })],
      wlan0: [interfaz('192.168.1.20')],
    };
    expect(primeraIPv4Privada(interfaces)).toBe('192.168.1.20');
    expect(primeraIPv4Privada({ eth0: [interfaz('::ffff:10.1.2.3', { family: 'IPv6' })] })).toBeUndefined();
  });

  it('da undefined si no hay ninguna', () => {
    expect(primeraIPv4Privada({ eth0: [interfaz('8.8.8.8')] })).toBeUndefined();
    expect(primeraIPv4Privada({})).toBeUndefined();
  });
});

describe('primeraIPv4DeTailscale', () => {
  it('da la primera IPv4 de Tailscale que no es interna', () => {
    const interfaces = {
      lo: [interfaz('100.64.0.9', { internal: true })],
      wlan0: [interfaz('192.168.1.20')],
      tailscale0: [interfaz('100.101.102.103'), interfaz('100.100.100.100')],
    };
    expect(primeraIPv4DeTailscale(interfaces)).toBe('100.101.102.103');
  });

  it('salta las privadas, las públicas, las vecinas del rango, las IPv6 y las internas', () => {
    const interfaces = {
      lo: [interfaz('100.64.0.1', { internal: true })],
      eth0: [
        interfaz('10.1.2.3'),
        interfaz('8.8.8.8'),
        interfaz('100.63.255.255'),
        interfaz('100.128.0.0'),
        interfaz('::ffff:100.64.0.1', { family: 'IPv6' }),
        interfaz('fd7a:115c:a1e0::1', { family: 'IPv6' }),
      ],
      vacia: undefined,
      tailscale0: [interfaz('100.127.255.254')],
    };
    expect(primeraIPv4DeTailscale(interfaces)).toBe('100.127.255.254');
  });

  it('da undefined si no hay ninguna', () => {
    expect(primeraIPv4DeTailscale({ eth0: [interfaz('192.168.1.20')] })).toBeUndefined();
    expect(primeraIPv4DeTailscale({ tailscale0: [interfaz('::ffff:100.64.0.1', { family: 'IPv6' })] })).toBeUndefined();
    expect(primeraIPv4DeTailscale({})).toBeUndefined();
  });
});

describe('nombresDelServidor', () => {
  const tailscale = { tailscale0: [interfaz('100.101.102.103')] };
  const casa = { wlan0: [interfaz('192.168.1.20')] };

  it('la dirección indicada gana a todo, y es la única propia', () => {
    const resultado = nombresDelServidor('mi-pc.local', { ...casa, ...tailscale });
    expect(resultado).toEqual({ nombre: 'mi-pc.local', propios: ['mi-pc.local'] });
  });

  it('una dirección indicada vacía se trata como no indicada: gana Tailscale y propios lleva Tailscale y luego casa', () => {
    const resultado = nombresDelServidor('', { ...casa, ...tailscale });
    expect(resultado).toEqual({ nombre: '100.101.102.103', propios: ['100.101.102.103', '192.168.1.20'] });
  });

  it('solo con Tailscale: nombre y propios son esa dirección', () => {
    expect(nombresDelServidor(undefined, tailscale)).toEqual({
      nombre: '100.101.102.103',
      propios: ['100.101.102.103'],
    });
  });

  it('solo con casa: nombre y propios son la dirección de casa', () => {
    expect(nombresDelServidor(undefined, casa)).toEqual({ nombre: '192.168.1.20', propios: ['192.168.1.20'] });
  });

  it('sin ninguna: localhost, y ningún Host propio (los de loopback ya valen)', () => {
    expect(nombresDelServidor(undefined, {})).toEqual({ nombre: 'localhost', propios: [] });
  });
});

describe('origenIndicado', () => {
  it.each([undefined, ''])('sin origen (%j): se acepta, sin valor', (indicado) => {
    expect(origenIndicado(indicado)).toEqual({ ok: true, valor: undefined });
  });

  it.each([
    ['https://periciapp.ts.net', 'https://periciapp.ts.net'],
    ['https://periciapp.ts.net/', 'https://periciapp.ts.net'],
    ['HTTPS://Periciapp.TS.net', 'https://periciapp.ts.net'],
    ['https://periciapp.ts.net:443', 'https://periciapp.ts.net'],
  ])('%s se acepta y se normaliza a %s', (indicado, esperado) => {
    expect(origenIndicado(indicado)).toEqual({ ok: true, valor: esperado });
  });

  it.each([
    'http://periciapp.ts.net',
    'periciapp.ts.net',
    'https://periciapp.ts.net/ruta',
    'https://periciapp.ts.net//',
    'https://periciapp.ts.net/?x=1',
    'https://periciapp.ts.net?',
    'https://periciapp.ts.net/#a',
    'https://usuario@periciapp.ts.net',
    'https://usuario:clave@periciapp.ts.net',
    'ftp://periciapp.ts.net',
  ])('%s se rechaza con una frase que dice qué espera ORIGEN', (indicado) => {
    const resultado = origenIndicado(indicado);
    expect(resultado.ok).toBe(false);
    expect(resultado.ok ? '' : resultado.motivo).toContain('ORIGEN');
  });
});

describe('direccionParaElMovil', () => {
  it('con origen, el origen tal cual: sin puerto ni nombre', () => {
    expect(direccionParaElMovil('https://periciapp.ts.net', '100.64.0.7', 3000)).toBe('https://periciapp.ts.net');
  });

  it('sin origen, http://<nombre>:<puerto>', () => {
    expect(direccionParaElMovil(undefined, '100.64.0.7', 3000)).toBe('http://100.64.0.7:3000');
  });
});
