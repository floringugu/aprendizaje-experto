// .claude/settings.local.json: ajustes de Claude Code de esta máquina, fuera de git.
//
// La fase y el área en curso de la carpeta principal se guardan ahí, en env.ARNES_FASE y
// env.ARNES_AREA (fijarFase, con «make fase»; en la CI, «ci.ts ajustes»). Los hooks y los scripts del
// arnés las leen del fichero en cada llamada, no del entorno del proceso (faseYAreaDelCheckout en
// checkout.ts). Un carril no las guarda: salen del nombre de su rama.
//
// Con ellas se guardan el modelo y el esfuerzo con que empieza la conversación («model» y
// «effortLevel»), que dependen de la fase (MODELO_POR_FASE en fases.ts). Un carril solo guarda estos
// (fijarModeloDeLaFase, con «make abrir»), para las conversaciones que empiezan en él.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { MODELO_POR_FASE } from './fases.ts';
import type { Fase } from './fases.ts';

export const RUTA_AJUSTES_LOCALES = '.claude/settings.local.json';

/**
 * Texto de los ajustes con env.ARNES_FASE, env.ARNES_AREA (se quita si no hay área), model y
 * effortLevel cambiados. Conserva todo lo demás: Claude Code también guarda ahí los permisos que
 * el dueño acepta («Allow always»).
 */
export function ajustesConFase(textoAnterior: string | undefined, fase: Fase, area: string | undefined): string {
  const ajustes = objetoJson(textoAnterior);
  const env = Object.entries(objetoOVacio(ajustes['env'], '«env»')).filter(([nombre]) => nombre !== 'ARNES_AREA');
  const nuevoEnv = {
    ...Object.fromEntries(env),
    ARNES_FASE: fase,
    ...(area === undefined ? {} : { ARNES_AREA: area }),
  };
  return conModelo({ ...ajustes, env: nuevoEnv }, fase);
}

/** Texto de `ajustes` con el modelo y el esfuerzo de `fase`. */
function conModelo(ajustes: Record<string, unknown>, fase: Fase): string {
  const { modelo, esfuerzo } = MODELO_POR_FASE[fase];
  return `${JSON.stringify({ ...ajustes, model: modelo, effortLevel: esfuerzo }, null, 2)}\n`;
}

/** Guarda la fase y el área, con su modelo y su esfuerzo, en los ajustes de `raiz`: la carpeta principal o la CI. */
export function fijarFase(
  raiz: string,
  { fase, area }: { readonly fase: Fase; readonly area: string | undefined },
): void {
  reescribir(raiz, (anterior) => ajustesConFase(anterior, fase, area));
}

/**
 * Guarda en los ajustes de `raiz` el modelo y el esfuerzo de `fase`, sin la fase ni el área, y
 * conserva lo demás: los de un carril, cuya fase sale del nombre de su rama.
 */
export function fijarModeloDeLaFase(raiz: string, fase: Fase): void {
  reescribir(raiz, (anterior) => conModelo(objetoJson(anterior), fase));
}

function reescribir(raiz: string, ajustes: (textoAnterior: string | undefined) => string): void {
  const ruta = path.join(raiz, RUTA_AJUSTES_LOCALES);
  mkdirSync(path.dirname(ruta), { recursive: true });
  writeFileSync(ruta, ajustes(textoSiExiste(ruta)));
}

/** El objeto «env» de los ajustes de `raiz`: vacío si no hay fichero o no tiene «env». */
export function entornoDeAjustesLocales(raiz: string): Record<string, unknown> {
  return objetoOVacio(objetoJson(textoSiExiste(path.join(raiz, RUTA_AJUSTES_LOCALES)))['env'], '«env»');
}

function textoSiExiste(ruta: string): string | undefined {
  return existsSync(ruta) ? readFileSync(ruta, 'utf8') : undefined;
}

/** Los ajustes del texto del fichero: ninguno si no existe o está vacío. */
function objetoJson(texto: string | undefined): Record<string, unknown> {
  if (texto === undefined || texto.trim() === '') return {};
  return objetoOVacio(JSON.parse(texto) as unknown, 'el fichero');
}

function objetoOVacio(valor: unknown, que: string): Record<string, unknown> {
  if (valor === undefined) return {};
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    throw new Error(`${RUTA_AJUSTES_LOCALES}: ${que} debe ser un objeto JSON. Corrígelo a mano y repite.`);
  }
  return valor as Record<string, unknown>;
}
