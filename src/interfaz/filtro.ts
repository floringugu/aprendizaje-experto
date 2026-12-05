import { BlockList, isIPv4, isIPv6 } from 'node:net';
import type { NetworkInterfaceInfo } from 'node:os';

// Quién puede hablar con el servidor (PANT, «El servidor»). Son funciones puras sobre la dirección remota
// que da `node:http`; el servidor escucha en `::`, así que una IPv4 llega como `::ffff:192.168.…`.

type Familia = 'ipv4' | 'ipv6';

/** Una red como `[dirección, bits de prefijo, familia]`. Los bits van como texto: ESLint no admite números sueltos. */
type Red = readonly [string, string, Familia];

const LOOPBACK: readonly Red[] = [
  ['127.0.0.0', '8', 'ipv4'],
  ['::1', '128', 'ipv6'],
];

const PRIVADAS_IPV4: readonly Red[] = [
  ['10.0.0.0', '8', 'ipv4'],
  ['172.16.0.0', '12', 'ipv4'],
  ['192.168.0.0', '16', 'ipv4'],
];

/** Enlace local (IPv4 e IPv6) y las direcciones únicas locales de IPv6, que son las privadas de IPv6. */
const OTRAS_DE_LA_RED_LOCAL: readonly Red[] = [
  ['169.254.0.0', '16', 'ipv4'],
  ['fe80::', '10', 'ipv6'],
  ['fc00::', '7', 'ipv6'],
];

function listaDe(...grupos: (readonly Red[])[]): BlockList {
  const lista = new BlockList();
  for (const [direccion, prefijo, familia] of grupos.flat()) {
    lista.addSubnet(direccion, Number(prefijo), familia);
  }
  return lista;
}

const LISTA_LOOPBACK = listaDe(LOOPBACK);
const LISTA_PRIVADAS_IPV4 = listaDe(PRIVADAS_IPV4);
const LISTA_PERMITIDAS = listaDe(LOOPBACK, PRIVADAS_IPV4, OTRAS_DE_LA_RED_LOCAL);

/** Quita la zona de una IPv6 de enlace local (`fe80::1%eth0`) y pasa a minúsculas. */
function normalizada(direccion: string): string {
  const [sinZona = ''] = direccion.split('%');
  return sinZona.toLowerCase();
}

function perteneceA(lista: BlockList, direccion: string | undefined): boolean {
  if (direccion === undefined) {
    return false;
  }
  const limpia = normalizada(direccion);
  if (isIPv4(limpia)) {
    return lista.check(limpia, 'ipv4');
  }
  return isIPv6(limpia) && lista.check(limpia, 'ipv6');
}

/**
 * Si la dirección remota es de la red local: loopback, una red privada (10/8, 172.16/12, 192.168/16), enlace
 * local o `fc00::/7`. Todo lo demás, y una dirección que no se puede leer, se rechaza.
 */
export function direccionPermitida(remota: string | undefined): boolean {
  return perteneceA(LISTA_PERMITIDAS, remota);
}

/** Si la dirección remota es el propio PC: `127.0.0.0/8` o `::1`, también como `::ffff:127.0.0.1`. */
export function esLoopback(remota: string | undefined): boolean {
  return perteneceA(LISTA_LOOPBACK, remota);
}

/** La primera IPv4 privada de las interfaces de red del PC: la dirección que lee el móvil en el QR. */
export function primeraIPv4Privada(
  interfaces: Readonly<Record<string, readonly NetworkInterfaceInfo[] | undefined>>,
): string | undefined {
  for (const direcciones of Object.values(interfaces)) {
    const encontrada = direcciones?.find(
      (direccion) =>
        direccion.family === 'IPv4' && !direccion.internal && perteneceA(LISTA_PRIVADAS_IPV4, direccion.address),
    );
    if (encontrada !== undefined) {
      return encontrada.address;
    }
  }
  return undefined;
}
