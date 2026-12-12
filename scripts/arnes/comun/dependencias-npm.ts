// Las órdenes de npm, pnpm y yarn que cambian dependencias o rehacen node_modules, para la guardia
// (guardia.ts). Se niegan en todo el repositorio salvo para npm dentro de movil/, la app del móvil: tiene su
// propio package.json y su propio node_modules en cada carril (docs/tickets/arnes-movil.md).

/** Las órdenes que cambian dependencias o rehacen node_modules (ci, prune, dedupe y rebuild también). */
const SUBCOMANDOS = String.raw`install|i|add|uninstall|un|remove|rm|update|up|upgrade|link|ci|clean-install|install-clean|ic|cit|install-test|install-ci-test|prune|dedupe|ddp|rebuild|rb`;

/**
 * Lo que puede ir entre el gestor y la orden: --opción=valor, las opciones que llevan su valor aparte
 * (--prefix movil) y las que no llevan (--silent). Sin esto, «npm --prefix .. ci» se escaparía.
 */
const OPCION_ANTES_DE_LA_ORDEN = String.raw`\s+(?:--?[\w-]+=\S+|--?(?:prefix|C|w|workspace|registry|loglevel|cache|userconfig)\s+\S+|--?[\w-]+)`;

const ORDEN_DE_DEPENDENCIAS = new RegExp(
  String.raw`\b(npm|pnpm|yarn)(?:${OPCION_ANTES_DE_LA_ORDEN})*\s+(?:${SUBCOMANDOS})\b`,
);

/** El directorio de --prefix, --prefix=<dir> o -C <dir> de npm: dónde instala, sea cual sea el directorio actual. */
const PREFIJO_DE_NPM = /(?:^|\s)(?:--prefix(?:=|\s+)|-C\s+)(\S+)/g;

const CD_A_MOVIL = /^cd\s+["']?(?:\.\/)?movil\/?["']?$/;

const MOTIVO =
  'Las dependencias las cambia el dueño: los carriles comparten el node_modules de la carpeta principal. ' +
  'Propón la dependencia (tamaño, licencia y beneficio) y espera su aprobación. ' +
  'Ci, prune, dedupe y rebuild también rehacen el node_modules compartido de la carpeta principal: ' +
  'el npm ci tras una fusión lo ejecuta el dueño. ' +
  'Solo dentro de movil/ se instala desde el carril, con npm (npm install --prefix movil <paquete> o ' +
  'cd movil && npm install <paquete>): cada carril tiene el node_modules de movil/ para él.';

/** Por qué se niega el comando, o undefined si no cambia dependencias o solo lo hace dentro de movil/. */
export function motivoDeLasDependencias(comando: string): string | undefined {
  // 2>&1 y >&2 no separan órdenes.
  const limpio = comando.replace(/\d*>&(\d+|-)/g, ' ');
  // Con subshells, llaves o sustituciones no se sigue el directorio: solo vale --prefix.
  const siguePorCd = !/[(){}`]/.test(limpio);
  const partes = limpio.split(/(&&|\|\||[;|&\n])/);
  let enMovil = false;
  for (let indice = 0; indice < partes.length; indice += 2) {
    const separador = partes[indice - 1];
    // El directorio solo pasa de una orden a la siguiente con &&: tras «cd movil; …» o «cd movil || …», si cd
    // falla, la orden siguiente corre en la raíz.
    if (separador !== '&&') enMovil = false;
    const orden = (partes[indice] ?? '').trim();
    if (CD_A_MOVIL.test(orden)) enMovil = siguePorCd;
    else if (/^(cd|pushd|popd)\b/.test(orden)) enMovil = false;
    const cambio = ORDEN_DE_DEPENDENCIAS.exec(orden);
    if (cambio !== null && !(cambio[1] === 'npm' && instalaEnMovil(orden, enMovil))) return MOTIVO;
  }
  return undefined;
}

/** Con --prefix o -C manda el directorio que dice; sin ellos, el actual. */
function instalaEnMovil(orden: string, enMovil: boolean): boolean {
  const prefijos = [...orden.matchAll(PREFIJO_DE_NPM)].map(([, directorio]) => directorio);
  if (prefijos.length === 0) return enMovil;
  return prefijos.every((directorio) => /^["']?(?:\.\/)?movil\/?["']?$/.test(directorio ?? ''));
}
