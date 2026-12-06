// Qué significa cada fase para Claude: qué comprobación exige antes de git push y gh pr create
// (.claude/hooks/exigir-check-push.ts) y para qué sirve la fase.
// La fase la elige el dueño antes de abrir la conversación: la de la carpeta principal, con make fase o
// la tarea de VS Code; la de un carril, al abrirlo, en el nombre de su rama.

/**
 * Fase de trabajo de la conversación, la de su checkout (faseYAreaDelCheckout en checkout.ts): en la
 * carpeta principal, la que guarda «make fase» (scripts/arnes/fijar-fase.ts) en su
 * .claude/settings.local.json; en un carril, la del nombre de su rama, que pone «make abrir».
 * - specs: etapa 2, se pueden escribir features/ y config/parametros/.
 * - aceptacion: etapa 3, se pueden escribir los steps de tests/aceptacion/.
 * - impl: resto del tiempo, implementar el área en curso en src/ y tests/unidad/.
 */
export const FASES = ['specs', 'aceptacion', 'impl'] as const;
export type Fase = (typeof FASES)[number];

export function esFase(valor: string): valor is Fase {
  return (FASES as readonly string[]).includes(valor);
}

/** Objetivo de make que el hook exigir-check-push.ts exige en cada fase antes de git push y gh pr create. */
export const OBJETIVO_POR_FASE: Readonly<Record<Fase, string>> = {
  specs: 'check-specs',
  aceptacion: 'check-aceptacion',
  impl: 'check',
};

/**
 * Objetivo de make que la CI ejecuta tras make check, que ya ha pasado, para completar el de la fase: solo lo
 * que make check no incluye (scripts/arnes/ci.ts, «resto»). undefined si make check ya cubre el de la fase:
 * check-specs es un subconjunto de make check. tests/arnes/fases.test.ts lo contrasta con el Makefile.
 */
export const OBJETIVO_TRAS_CHECK_EN_LA_CI: Readonly<Record<Fase, string | undefined>> = {
  specs: undefined,
  aceptacion: 'check-aceptacion-resto',
  impl: undefined,
};

/**
 * Objetivo de make que el hook SubagentStop exige al subagente implementador antes de devolver su
 * encargo (docs/plan.md §7). Solo trabaja en la fase impl.
 */
export const OBJETIVO_DEL_IMPLEMENTADOR = 'check-implementador';

export const PROPOSITO_POR_FASE: Readonly<Record<Fase, string>> = {
  specs: 'etapa 2: escribir features/ y config/parametros/',
  aceptacion: 'etapa 3: escribir los steps de tests/aceptacion/, que deben fallar en rojo',
  impl: 'etapa 4: implementar el área en curso en src/ y tests/unidad/',
};

export interface ModeloDeFase {
  /** Alias del modelo para el ajuste «model» de Claude Code. */
  readonly modelo: 'opus' | 'sonnet';
  /** Valor del ajuste «effortLevel» (low, medium, high o xhigh). */
  readonly esfuerzo: 'high' | 'xhigh';
}

/**
 * Modelo y esfuerzo con que empiezan las conversaciones de cada fase. «make fase» y «make abrir»
 * los escriben en el .claude/settings.local.json del checkout y el aviso de SessionStart los repite.
 *
 * Opus en la fase impl, donde la conversación principal diseña: el paso «Mecanismo», los
 * comentarios de interfaz y las firmas (los cuerpos van al implementador, que usa Sonnet).
 * Sonnet, más barato por token, con un escalón menos de esfuerzo, para escribir specs y steps.
 */
export const MODELO_POR_FASE: Readonly<Record<Fase, ModeloDeFase>> = {
  specs: { modelo: 'sonnet', esfuerzo: 'high' },
  aceptacion: { modelo: 'sonnet', esfuerzo: 'high' },
  impl: { modelo: 'opus', esfuerzo: 'xhigh' },
};

/**
 * Aviso para el dueño si la conversación no usa el modelo de su fase; undefined si lo usa o si
 * no se sabe. `modeloEnUso` es el campo model de SessionStart (claude-sonnet-5-5, por ejemplo),
 * que Claude Code no siempre envía.
 */
export function avisoDeModelo(fase: Fase, modeloEnUso: string | undefined): string | undefined {
  const { modelo } = MODELO_POR_FASE[fase];
  if (modeloEnUso === undefined || modeloEnUso.includes(modelo)) return undefined;
  return `esta conversación usa ${modeloEnUso} y la fase ${fase} pide ${modelo} (cámbialo con /model)`;
}
