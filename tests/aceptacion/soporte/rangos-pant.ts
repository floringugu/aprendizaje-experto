import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { ColorDeRango, ObjetivoDeProgreso } from '../../../src/aplicacion/pant/pantallas.ts';
import type { ModoDeColor, TemaVisible } from '../../../src/aplicacion/pant/temas.ts';
import type { Mundo } from './mundo.ts';
import { ITEMS_POR_OBJETIVO, dominarEl, hacerPruebaDeRetencion, irAlDia } from './rangos.ts';
import { aFase, llegarAFase, llevarAcierto, progresoDe } from './acciones.ts';
import { presente } from './comprobar.ts';
import { aceptado } from './mundo.ts';
import { progresoAbierto } from './pantalla-abierta.ts';

// Lo que comparten los pasos de los rangos de PANT (PANT-10 a PANT-13): dejar un objetivo en un estado, buscarlo en lo que
// enseña «Progreso», los colores de los rangos y de las fases, y el texto de la tarjeta.

/** El color que lleva cada rango de un objetivo y cada fase de un dominio, por el nombre con que los escribe el feature. */
export const COLOR_DE_RANGO: Readonly<Record<string, ColorDeRango>> = {
  Bronce: 'rango-bronce',
  Plata: 'rango-plata',
  Oro: 'rango-oro',
  Diamante: 'rango-diamante',
  Novato: 'fase-novato',
  Intermedio: 'fase-intermedio',
  Avanzado: 'fase-avanzado',
  Experto: 'fase-experto',
};

export const COLORES_DE_RANGO: readonly ColorDeRango[] = ['rango-bronce', 'rango-plata', 'rango-oro', 'rango-diamante'];
export const COLORES_DE_FASE: readonly ColorDeRango[] = [
  'fase-novato',
  'fase-intermedio',
  'fase-avanzado',
  'fase-experto',
];
export const SIN_RANGO: ColorDeRango = 'sin-rango';

export function colorDe(nombre: string): ColorDeRango {
  return presente(COLOR_DE_RANGO[nombre], `ningún color para «${nombre}»`);
}

const RANGOS_CSS = readFileSync(
  path.join(process.cwd(), 'docs', 'areas', 'PANT', 'maquetas', 'componentes', 'rangos.css'),
  'utf8',
);

/** La variable de `rangos.css` de cada color: todos van con `light-dark`, salvo la tinta, que es la misma en claro y en oscuro. */
function variableDelColor(color: ColorDeRango | `${ColorDeRango}-tinta`): string {
  if (color.endsWith('-tinta')) {
    return 'rango-tinta';
  }
  return color === 'sin-rango' ? 'rango-sin' : color;
}

/**
 * El color de un rango o de una fase en un modo, con o sin tinta (PANT-13). Los colores de los rangos y de las fases no están en
 * `tema.colores`, que lleva solo los 25 de cada tema (PANT-4 a 6): son los mismos en los cuatro temas y salen de la maqueta
 * `componentes/rangos.css`, que es lo que `src/interfaz/` reproduce (`COLORES_DE_RANGO` de `temas-de-fabrica.ts`). Como
 * `soporte/temas-de-fabrica.ts`, la leen de `docs/` porque la aceptación no importa de `src/dominio/` (la capa `aceptacion-contra-la-capa-de-aplicacion`).
 * El tema va para decir de cuál se habla en el mensaje de error.
 */
export function colorDelTema(
  tema: TemaVisible,
  color: ColorDeRango | `${ColorDeRango}-tinta`,
  modo: ModoDeColor,
): string {
  const variable = variableDelColor(color);
  const declarado = new RegExp(
    `--${variable}: (?:light-dark\\((#[\\da-f]{6}), (#[\\da-f]{6})\\)|(#[\\da-f]{6}));`,
    'u',
  ).exec(RANGOS_CSS);
  const hex = declarado?.[3] ?? (modo === 'claro' ? declarado?.[1] : declarado?.[2]);
  return presente(hex, `el color «${color}» en el modo «${modo}» del tema «${tema.nombre}»`);
}

const ACIERTO_DE_CADA_NIVEL: Readonly<Record<string, number>> = { I: 0.2, II: 0.6, III: 0.75 };
const FECHA_DE_DOMINIO = '2026-03-02';
const PRUEBAS_DE_CADA_RANGO: Readonly<Record<string, readonly string[]>> = {
  Plata: [],
  Oro: ['2026-03-09'],
  Diamante: ['2026-03-09', '2026-03-30'],
};

/**
 * Deja al objetivo en el estado que dice el feature: «sin practicar y abierto», «cerrado», «Bronce I» a «Bronce III», «Plata», «Oro»
 * o «Diamante». Un objetivo cerrado no puede ser el primero del dominio (se abre al dominar el anterior, MAST-2.1), así que el
 * dominio pasa a O2, O1, O3: O1 queda tras un objetivo sin dominar.
 */
export function dejarElObjetivoEn(mundo: Mundo, peticion: { objetivo: string; estado: string }): void {
  const { objetivo, estado } = peticion;
  const contenido = mundo.contenido();
  contenido.asegurarItemsPorObjetivo(ITEMS_POR_OBJETIVO);
  if (estado === 'sin practicar y abierto') {
    assert.equal(progresoDe(mundo, objetivo).estado, 'abierto', `${objetivo} no está abierto`);
    return;
  }
  if (estado === 'cerrado') {
    contenido.fijarObjetivos(['O2', objetivo, 'O3']);
    assert.equal(progresoDe(mundo, objetivo).estado, 'cerrado', `${objetivo} no está cerrado`);
    return;
  }
  const nivel = /^Bronce (I{1,3})$/u.exec(estado)?.[1];
  if (nivel !== undefined) {
    llevarAcierto(mundo, objetivo, presente(ACIERTO_DE_CADA_NIVEL[nivel], `ningún acierto para Bronce ${nivel}`));
    return;
  }
  const pruebas = presente(PRUEBAS_DE_CADA_RANGO[estado], `ningún estado «${estado}»`);
  dominarEl(mundo, { objetivo, fecha: FECHA_DE_DOMINIO, acierto: 0.85 });
  pruebas.forEach((fecha) => {
    hacerPruebaDeRetencion(mundo, { objetivo, fecha });
  });
  irAlDia(mundo, pruebas.at(-1) ?? FECHA_DE_DOMINIO);
}

/** La fila de un objetivo en el «Progreso» abierto. */
export function filaDe(mundo: Mundo, objetivo: string): ObjetivoDeProgreso {
  return presente(
    progresoAbierto(mundo).objetivos.find((fila) => fila.objetivo === objetivo),
    `la fila de ${objetivo} en «Progreso»`,
  );
}

/** Lo que ve la persona en «Progreso» de cada objetivo, en orden: el nombre de cada parada del camino (PANT-11.1). */
export function caminoAbierto(mundo: Mundo): readonly (string | undefined)[] {
  return filasConNombre(mundo).map((fila) => fila.nombre);
}

/** «1 semana», «4 semanas»: como las escribe la tarjeta. */
function semanas(cantidad: number): string {
  return `${String(cantidad)} semana${cantidad === 1 ? '' : 's'}`;
}

/** El texto de la tarjeta de los rangos con las semanas de retención configuradas (PANT-12.5). */
export function textoDeLaTarjeta(mundo: Mundo): string {
  const configuradas = mundo.parametros['retencion_diferida_semanas']?.valor as readonly number[];
  const primera = presente(configuradas[0], 'la primera semana de retención');
  const ultima = presente(configuradas.at(-1), 'la última semana de retención');
  return (
    'Cada objetivo tiene un rango que dice cómo lo dominas hoy. Bronce: lo estás practicando, con tres niveles según tu ' +
    `acierto. Plata: lo dominas. Oro: lo sigues dominando en la prueba de ${semanas(primera)}. Diamante: lo sigues ` +
    `dominando en la prueba de ${semanas(ultima)}. Si dejas de dominarlo, vuelve a Bronce. Cada dominio tiene su fase: ` +
    'Novato, Intermedio, Avanzado y Experto. Los rangos son solo tuyos: no se comparan con nadie.'
  );
}

/** Lo que no enseñan ni Hoy ni «Progreso» (PANT-11.7): ninguna clasificación, comparación, comunidad, racha ni punto. */
export const LO_QUE_NO_ENSENAN = /clasific|ranking|comparaci|comunidad|racha|punto/iu;

/**
 * La persona llega a su fase por el camino de verdad (diagnóstico, dominar objetivos…). Se prepara en cola porque el contenido y la
 * configuración de los pasos siguientes tienen que estar ya puestos. En el diagnóstico (MAST-12.2) la persona abre el dominio y
 * no lo termina.
 */
export function ponerElDominioEnFase(mundo: Mundo, textoFase: string): void {
  const fase = aFase(textoFase);
  if (fase === 'diagnostico') {
    mundo.diagnosticoPrevio = false;
    mundo.descartarPreparacion();
    mundo.preparar(() => {
      aceptado(mundo.aplicacion().abrirDominio({ dominio: mundo.dominio }));
    });
    return;
  }
  mundo.preparar(() => {
    llegarAFase(mundo, fase);
  });
}

/**
 * Lo que «Progreso» enseña de cada objetivo además de su rango (PANT-11.8, 11.9 y 14): el nombre y el icono del objetivo, y la
 * insignia de su rango. Los campos son provisionales: `ObjetivoDeProgreso` aún no los declara y el ticket `pant-iconos-nombres`
 * los fija en la aplicación; si cambian, cambian aquí y en ningún paso. La insignia es `medalla` (Bronce con su nivel, Plata y
 * Oro) o `gema` (Diamante); sin ella, el objetivo está sin practicar, o cerrado, que lleva el candado en su lugar.
 */
export type FilaConNombre = ObjetivoDeProgreso & {
  readonly nombre?: string | undefined;
  readonly icono?: string | undefined;
  readonly insignia?:
    { readonly forma: 'medalla' | 'gema'; readonly rango: string; readonly nivel?: string } | undefined;
};

/** Las filas de «Progreso» con lo que el feature pide que lleven, en el orden del dominio. */
export function filasConNombre(mundo: Mundo): readonly FilaConNombre[] {
  return progresoAbierto(mundo).objetivos;
}

/** La insignia que dice el feature: «la insignia de Bronce con «II»», «la insignia de Oro», «ninguna insignia»… */
export function insigniaEsperada(frase: string): FilaConNombre['insignia'] | 'candado' {
  if (frase === 'ninguna insignia') {
    return undefined;
  }
  if (frase === 'un candado en lugar de la insignia') {
    return 'candado';
  }
  const [, rango = '', nivel] = presente(
    /^la insignia de (\w+)(?: con «(I{1,3})»)?$/u.exec(frase) ?? undefined,
    `ninguna insignia que diga «${frase}»`,
  );
  return { forma: rango === 'Diamante' ? 'gema' : 'medalla', rango, ...(nivel === undefined ? {} : { nivel }) };
}

/** La fila de un objetivo en «Progreso», con su nombre, su icono y su insignia. */
export function filaConNombreDe(mundo: Mundo, objetivo: string): FilaConNombre {
  return filaDe(mundo, objetivo);
}
