import type { NetworkInterfaceInfo } from 'node:os';
import { describe, expect, it } from 'vitest';
import { direccionPermitida, esLoopback, primeraIPv4Privada } from '../../../src/interfaz/filtro.ts';

// El filtro de direcciones del servidor (PANT, «El servidor»): solo la red local.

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
