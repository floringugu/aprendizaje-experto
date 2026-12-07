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

/** El rango de Tailscale (CGNAT, 100.64.0.0/10): se acepta siempre, tenga el PC Tailscale o no. Sus IPv6 (`fd7a:115c:a1e0::/48`) ya están en `fc00::/7`. */
const TAILSCALE_IPV4: readonly Red[] = [['100.64.0.0', '10', 'ipv4']];

function listaDe(...grupos: (readonly Red[])[]): BlockList {
  const lista = new BlockList();
  for (const [direccion, prefijo, familia] of grupos.flat()) {
    lista.addSubnet(direccion, Number(prefijo), familia);
  }
  return lista;
}

const LISTA_LOOPBACK = listaDe(LOOPBACK);
const LISTA_PRIVADAS_IPV4 = listaDe(PRIVADAS_IPV4);
const LISTA_TAILSCALE_IPV4 = listaDe(TAILSCALE_IPV4);
const LISTA_PERMITIDAS = listaDe(LOOPBACK, PRIVADAS_IPV4, OTRAS_DE_LA_RED_LOCAL, TAILSCALE_IPV4);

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
 * Si la dirección remota es de la red local o de Tailscale: loopback, una red privada (10/8, 172.16/12, 192.168/16),
 * enlace local, `fc00::/7` o `100.64.0.0/10`. Todo lo demás, y una dirección que no se puede leer, se rechaza.
 */
export function direccionPermitida(remota: string | undefined): boolean {
  return perteneceA(LISTA_PERMITIDAS, remota);
}

/** Si la dirección remota es el propio PC: `127.0.0.0/8` o `::1`, también como `::ffff:127.0.0.1`. */
export function esLoopback(remota: string | undefined): boolean {
  return perteneceA(LISTA_LOOPBACK, remota);
}

type Interfaces = Readonly<Record<string, readonly NetworkInterfaceInfo[] | undefined>>;

/**
 * La primera IPv4 no interna de las interfaces que cae en `lista`. Se exige `family === 'IPv4'` y no solo mirar la
 * dirección: una `::ffff:10.1.2.3` de una interfaz IPv6 no es la dirección que lee el móvil.
 */
function primeraIPv4De(lista: BlockList, interfaces: Interfaces): string | undefined {
  for (const direcciones of Object.values(interfaces)) {
    const encontrada = direcciones?.find(
      (direccion) => direccion.family === 'IPv4' && !direccion.internal && perteneceA(lista, direccion.address),
    );
    if (encontrada !== undefined) {
      return encontrada.address;
    }
  }
  return undefined;
}

/** La primera IPv4 privada de las interfaces de red del PC: la dirección que lee el móvil en el QR. */
export function primeraIPv4Privada(interfaces: Interfaces): string | undefined {
  return primeraIPv4De(LISTA_PRIVADAS_IPV4, interfaces);
}

/** La primera IPv4 de Tailscale (`100.64.0.0/10`) no interna de las interfaces del PC, o `undefined` si no tiene. */
export function primeraIPv4DeTailscale(interfaces: Interfaces): string | undefined {
  return primeraIPv4De(LISTA_TAILSCALE_IPV4, interfaces);
}

/**
 * Cómo se llama el servidor para el móvil. `nombre` es la dirección del QR, sin esquema ni puerto: `indicada`
 * (`DIRECCION`, si no está vacía), si no la primera IPv4 de Tailscale, si no la primera IPv4 privada, si no
 * `localhost`. `propios` son los `Host` que el servidor acepta además de los de loopback: con `indicada`, solo ella;
 * sin ella, la de Tailscale y la de casa, las que existan (son redes distintas, no se repiten). La de casa sigue
 * valiendo aunque el QR lleve la de Tailscale, para los móviles ya emparejados con ella.
 */
export function nombresDelServidor(
  indicada: string | undefined,
  interfaces: Interfaces,
): { readonly nombre: string; readonly propios: readonly string[] } {
  if (indicada !== undefined && indicada !== '') {
    return { nombre: indicada, propios: [indicada] };
  }
  const propios = [primeraIPv4DeTailscale(interfaces), primeraIPv4Privada(interfaces)].filter(
    (direccion): direccion is string => direccion !== undefined,
  );
  return { nombre: propios[0] ?? 'localhost', propios };
}
