// El deslizador de confianza, sin DOM. Empieza vacío (§17.7): hasta que la persona lo toca no hay valor, y
// «Comprobar la respuesta» no se puede usar (decisión 4 de `pant-pantallas`).

/** Lo que se ve y lo que dice el lector de pantalla antes de declarar la confianza. */
export const SIN_DECLARAR = 'Sin declarar';

/**
 * El valor declarado como lo enseñan `.confianza__valor` y el `aria-valuetext` del control: el entero y « %»,
 * como «73 %». Un valor con decimales se redondea; uno fuera de 0 a 100 se lleva al extremo más cercano.
 */
export function textoDeLaConfianza(valor: number): string {
  throw new Error(`Sin hacer: ${String(valor)}`);
}
