import { DURACION_DE_VIBRACION_MS } from './constantes.ts';

/**
 * Lo que se pasa a `navigator.vibrate`: el mismo toque, acierte o falle la persona, para que la vibración
 * no adelante el resultado ni sirva de elogio (§17.4). `undefined` si no hay que vibrar: la vibración está
 * apagada en Ajustes o el navegador no la admite.
 */
export function toqueDeVibracion(vibracionEncendida: boolean, navegadorLaAdmite: boolean): number | undefined {
  return vibracionEncendida && navegadorLaAdmite ? DURACION_DE_VIBRACION_MS : undefined;
}
