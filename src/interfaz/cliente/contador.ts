import { CIFRAS_DEL_RELOJ, INTERVALO_DEL_CONTADOR_MS, MS_POR_SEGUNDO, SEGUNDOS_POR_MINUTO } from './constantes.ts';

// El contador del examen en curso, sin DOM. La vista del examen pinta `<time data-termina="<ISO>">H:MM:SS</time>`; el
// navegador lo sigue contando cada segundo con `contar` (`principal.ts` solo le da los elementos y la recarga). Las
// otras dos funciones repiten las de
// `src/aplicacion/pant/pantalla-examen.ts` (`segundosQueQuedan` y `textoDelTiempo`) porque el cliente no puede
// importar de `aplicacion/`.

const SEGUNDOS_POR_HORA = SEGUNDOS_POR_MINUTO * SEGUNDOS_POR_MINUTO;

/** Un número de reloj con ceros a la izquierda hasta dos cifras. */
function conDosCifras(valor: number): string {
  return String(valor).padStart(CIFRAS_DEL_RELOJ, '0');
}

/**
 * Los segundos que quedan hasta `termina` (ISO 8601), a las `ahora` (milisegundos desde la época), redondeados hacia
 * arriba a segundos enteros y sin bajar de 0. Con un `termina` que no es una fecha, 0.
 */
export function segundosQueQuedanHasta(termina: string, ahora: number): number {
  const fin = Date.parse(termina);
  // Una fecha que no se entiende da NaN: sin un final fiable no hay tiempo que dar (y el cliente recargaría).
  if (Number.isNaN(fin)) return 0;
  // Hacia arriba: mientras quede una fracción de segundo, el reloj no marca 0 (el examen sigue abierto).
  return Math.max(0, Math.ceil((fin - ahora) / MS_POR_SEGUNDO));
}

/**
 * Los segundos como `H:MM:SS`, con las horas sin ceros a la izquierda: 4360 es «1:12:40»; 2885, «0:48:05»; 0, «0:00:00».
 * Un valor negativo o que no es finito se toma por 0.
 */
export function textoDelContador(segundos: number): string {
  const total = Number.isFinite(segundos) ? Math.max(0, Math.floor(segundos)) : 0;
  const horas = Math.floor(total / SEGUNDOS_POR_HORA);
  const minutos = Math.floor((total % SEGUNDOS_POR_HORA) / SEGUNDOS_POR_MINUTO);
  const resto = total % SEGUNDOS_POR_MINUTO;
  return `${String(horas)}:${conDosCifras(minutos)}:${conDosCifras(resto)}`;
}

/** Lo que `contar` necesita de un elemento `<time data-termina>`: es un `HTMLElement`, y las pruebas usan un doble. */
export interface ContadorEnPantalla {
  readonly dataset: { readonly termina?: string };
  textContent: string | null;
}

/**
 * Cuenta cada elemento solo, cada `INTERVALO_DEL_CONTADOR_MS`: su `textContent` pasa a ser `textoDelContador` de lo que
 * queda hasta su `data-termina`. Al llegar a 0 se para y llama a `alAcabar` (la página se recarga: el servidor decide si el
 * examen ya se entrega, y su reloj y el del navegador pueden diferir unos segundos). Un elemento sin `data-termina` o con
 * uno ilegible no se toca: no hay final que contar, y recargar cada segundo sería peor que dejar el texto del servidor.
 */
export function contar(contadores: Iterable<ContadorEnPantalla>, alAcabar: () => void): void {
  for (const contador of contadores) {
    const termina = contador.dataset.termina ?? '';
    if (Number.isNaN(Date.parse(termina))) continue;
    const vuelta = setInterval(() => {
      const segundos = segundosQueQuedanHasta(termina, Date.now());
      contador.textContent = textoDelContador(segundos);
      if (segundos === 0) {
        clearInterval(vuelta);
        alAcabar();
      }
    }, INTERVALO_DEL_CONTADOR_MS);
  }
}
