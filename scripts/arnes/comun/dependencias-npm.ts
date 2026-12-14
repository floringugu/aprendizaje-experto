// Las órdenes de npm, pnpm y yarn que cambian dependencias o rehacen node_modules, para la guardia
// (guardia.ts). Se niegan en todo el repositorio salvo para npm dentro de movil/, la app del móvil: tiene su
// propio package.json y su propio node_modules en cada carril (docs/tickets/arnes-movil.md).
// Se da por hecho que el directorio actual de Bash es la raíz del checkout.

import { existsSync } from 'node:fs';
import path from 'node:path';

/** Las órdenes que cambian dependencias o rehacen node_modules (ci, prune, dedupe y rebuild también), con sus alias. */
const SUBCOMANDOS = new Set(
  (
    'install i in ins inst insta instal isnt isnta isntal isntall add uninstall un unlink ln remove rm r ' +
    'update up upgrade udpate link ci clean-install install-clean isntall-clean ic cit sit it install-test ' +
    'install-ci-test clean-install-test prune dedupe ddp find-dupes rebuild rb import patch patch-commit ' +
    'patch-remove approve-builds dislink upgrade-interactive unplug'
  ).split(' '),
);

/** Las órdenes que, aunque lleven detrás una palabra de SUBCOMANDOS, no cambian nada: es su argumento. */
const ORDENES_QUE_NO_INSTALAN = new Set(
  (
    'run run-script rum urn exec dlx test tst start stop restart view info show ls list la ll config ' +
    'help pack publish init create explain why outdated search whoami version'
  ).split(' '),
);

/** Subórdenes que editan o arreglan dependencias: «audit fix», «pkg set», «config set» (que puede cambiar el prefijo). */
const COMPUESTAS = /^(?:audit\s+(?:--)?fix|pkg\s+(?:set|delete)|config\s+(?:set|edit|delete))\b/;

/** Cuántas palabras sin guion se miran tras el gestor: las opciones con valor (--omit dev) meten palabras de por medio. */
const PALABRAS_MIRADAS = 8;

/** Opciones de npm cuyo valor va en la palabra siguiente: se quitan, para que el valor no pase por una orden (--loglevel info ci). */
const OPCION_CON_VALOR_SUELTO =
  /(?:^|\s)(?:-w|--(?:loglevel|tag|otp|omit|include|cache|registry|userconfig|globalconfig|workspace|before|install-strategy|save-prefix|min-release-age|scope|auth-type|access|logs-dir))\s+\S+/g;

const GESTOR = /\b(npm|pnpm|yarn)\b/g;

/** El cuerpo, sin comillas o con un par de ellas: una comilla suelta no vale. */
function conComillasOpcionales(cuerpo: string): string {
  return `(?:"${cuerpo}"|'${cuerpo}'|${cuerpo})`;
}

/** movil, ./movil o movil/, con comillas o sin ellas. */
const DIRECTORIO_MOVIL = conComillasOpcionales(String.raw`(?:\.\/)?movil\/?`);
const ES_MOVIL = new RegExp(`^${DIRECTORIO_MOVIL}$`);

/** La ruta absoluta de movil/ del checkout, con o sin barra final y con un par de comillas o sin ellas. */
function rutaAbsolutaDeMovil(checkout: string): string {
  const ruta = path.join(checkout, 'movil').replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
  return conComillasOpcionales(`${ruta}\\/?`);
}

/** «cd» a movil/: relativo, o con la ruta absoluta de movil/ del checkout (la de otro carril no vale). */
function cdAMovil(checkout: string): RegExp {
  return new RegExp(String.raw`^cd\s+(?:${DIRECTORIO_MOVIL}|${rutaAbsolutaDeMovil(checkout)})$`);
}

/** El directorio de --prefix, --prefix=<dir> o -C <dir> de npm: dónde instala, sea cual sea el directorio actual. */
const PREFIJO_DE_NPM = /(?:^|\s)(?:--prefix(?:=|\s+)|-C\s+)(\S+)/g;

/**
 * Subshells, llaves, sustituciones, variables de npm (npm_config_prefix=..), comentarios (# --prefix movil) e
 * «npm config set» e instalaciones globales cambian dónde corre o instala una orden sin que se vea en ella: con cualquiera, no hay
 * excepción.
 * Límite conocido: el gestor se busca en todo el comando, no solo en posición de orden, así que un texto como
 * «git commit -m "npm install guard"» también se niega (ya pasaba con la regla anterior); los mensajes y
 * cuerpos de PR que lo mencionen se escriben con Write.
 */
const ALTERA_EL_DIRECTORIO =
  /[(){}`]|\$\(|npm_config_|\s#|config\s+(?:set|edit|delete)\b|(?:^|\s)(?:-[a-z]*g[a-z]*\b|--(?:glo|glob|globa|global|loc|loca|locat|locati|locatio|location|pre|pref|prefi)(?=[\s=]|$))/i;

/** Las órdenes que, tras «cd movil &&», siguen en movil/: la lista es cerrada, y cualquier otra la pierde. */
const ORDEN_QUE_NO_CAMBIA_DE_DIRECTORIO = /^(?:git|echo|ls|cat|pwd|true|make|npm|npx|node)\b/;

/** Sin el contenido de los textos entre comillas, salvo lo que ejecutan ($( y comillas invertidas en las dobles). */
function sinTextos(comando: string): string {
  return comando.replace(/'[^']*'/g, "''").replace(/"(?:[^"$`\\]|\\.)*"/g, '""');
}

/** Una comilla sin cerrar delata que el separador cortó dentro de un texto (bash -c 'cd .. && …'). */
function comillasDesbalanceadas(comando: string): boolean {
  return (comando.split("'").length - 1) % 2 === 1 || (comando.split('"').length - 1) % 2 === 1;
}

const MOTIVO =
  'Las dependencias las cambia el dueño: los carriles comparten el node_modules de la carpeta principal. ' +
  'Propón la dependencia (tamaño, licencia y beneficio) y espera su aprobación. ' +
  'Ci, prune, dedupe y rebuild también rehacen el node_modules compartido de la carpeta principal: ' +
  'el npm ci tras una fusión lo ejecuta el dueño. ' +
  'Solo dentro de movil/ se instala desde el carril, con npm: pasan npm install --prefix movil <paquete>, ' +
  'npm ci --prefix movil, cd movil && npm install <paquete> y cd <ruta absoluta de movil/ de este carril> && npm ci ' +
  '(sin subshells ni otros directorios): cada carril tiene el node_modules de movil/ para él.';

/**
 * Por qué se niega el comando, o undefined si no cambia dependencias o solo lo hace dentro de movil/.
 * `checkout` es el del carril: «cd movil» (o el cd a su ruta absoluta) solo vale si ya tiene su package.json (sin él, npm subiría al de la raíz).
 */
export function motivoDeLasDependencias(comando: string, checkout: string): string | undefined {
  // 2>&1 y >&2 no separan órdenes.
  const limpio = comando.replace(/\d*>&(\d+|-)/g, ' ');
  const hayExcepcion = !ALTERA_EL_DIRECTORIO.test(sinTextos(limpio)) && !comillasDesbalanceadas(limpio);
  const cdAMovilDelCheckout = cdAMovil(checkout);
  const movilListo = existsSync(path.join(checkout, 'movil', 'package.json'));
  // split con grupo de captura alterna orden y separador: los pares son órdenes, los impares, separadores.
  const partes = limpio.split(/(&&|\|\||[;|&\n])/);
  let enMovil = false;
  for (let indice = 0; indice < partes.length; indice += 2) {
    // El directorio solo pasa de una orden a la siguiente con &&: tras «cd movil; …» o «cd movil || …», si cd
    // falla, la orden siguiente corre en la raíz.
    const separador = partes[indice - 1];
    const heredado = separador === '&&' && enMovil;
    const orden = (partes[indice] ?? '').trim();
    // Un cd que no va el primero de un pipeline corre en un subshell: no cambia el directorio.
    // Una comilla suelta en la orden delata que el separador cortó dentro de un texto: «echo "; cd movil" && …».
    const puedeEntrar = hayExcepcion && movilListo && separador !== '|' && !comillasDesbalanceadas(orden);
    enMovil = directorioTrasLaOrden(orden, heredado, cdAMovilDelCheckout.test(orden) ? puedeEntrar : undefined);
    if (niegaLaOrden(orden, enMovil, hayExcepcion)) return MOTIVO;
  }
  return undefined;
}

/**
 * Si la orden siguiente corre en movil/: «cd movil» entra (`entrada` dice si puede; undefined si la orden no es un
 * cd a movil/) y solo una orden conocida, que no cambia de directorio, lo deja como estaba. Con cualquier otra (cd, builtin cd, eval, env -C, bash -c…), se da por perdido.
 */
function directorioTrasLaOrden(orden: string, enMovil: boolean, entrada: boolean | undefined): boolean {
  if (entrada !== undefined) return entrada;
  return enMovil && ORDEN_QUE_NO_CAMBIA_DE_DIRECTORIO.test(orden);
}

/** «make instalar» rehace el node_modules de la raíz sin que el comando lo diga. */
const MAKE_INSTALAR = /\bmake\b[^;&|\n]*\sinstalar(?=\s|$)/;

function niegaLaOrden(orden: string, enMovil: boolean, hayExcepcion: boolean): boolean {
  if (MAKE_INSTALAR.test(orden)) return true;
  return ordenesDeGestores(orden).some(
    ({ gestor, resto }) =>
      cambiaDependencias(gestor, resto) && !(gestor === 'npm' && hayExcepcion && instalaEnMovil(resto, enMovil)),
  );
}

/** Cada gestor que aparece en la orden, con lo que va hasta el siguiente. */
function ordenesDeGestores(orden: string): { gestor: string; resto: string }[] {
  const encontrados = [...orden.matchAll(GESTOR)];
  return encontrados.map((encontrado, indice) => ({
    gestor: encontrado[1] ?? '',
    resto: orden.slice(encontrado.index + encontrado[0].length, encontrados[indice + 1]?.index),
  }));
}

function cambiaDependencias(gestor: string, resto: string): boolean {
  if (gestor === 'yarn' && /^(?:\s+-.*)?$/.test(resto)) return true; // «yarn» a secas ya instala
  const palabras = resto
    .replace(OPCION_CON_VALOR_SUELTO, ' ')
    .split(/\s+/)
    .map((palabra) => palabra.replace(/^["'()`]+|["'()`]+$/g, ''))
    .filter(
      (palabra) => palabra !== '' && (!palabra.startsWith('-') || palabra === '--fix') && !palabra.startsWith('@'),
    )
    .slice(0, PALABRAS_MIRADAS);
  for (const [posicion, palabra] of palabras.entries()) {
    if (COMPUESTAS.test(palabras.slice(posicion).join(' '))) return true;
    if (ORDENES_QUE_NO_INSTALAN.has(palabra)) return false;
    if (SUBCOMANDOS.has(palabra)) return true;
  }
  return false;
}

/** Con --prefix o -C manda el directorio que dice; sin ellos, el actual. */
function instalaEnMovil(resto: string, enMovil: boolean): boolean {
  const prefijos = [...resto.matchAll(PREFIJO_DE_NPM)].map(([, directorio]) => directorio ?? '');
  if (prefijos.length === 0) return enMovil;
  return prefijos.every((directorio) => ES_MOVIL.test(directorio));
}
