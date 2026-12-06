// La intención del paso 5 del bucle semanal, sin DOM. Con JavaScript, «Terminar la revisión» queda con `aria-disabled`
// hasta que la intención está lista (como en la maqueta, `docs/areas/BUCL/maquetas/Main.dc.html`); sin él, es el servidor
// quien la exige (`intencionDelFormulario` de `src/interfaz/pantallas/bucl-bucle.ts`, BUCL-3.1).

/**
 * Si la intención está lista para terminar el bucle: `modo` es el valor del campo `intencion` (`mantener` u `otra`;
 * `null` si no hay elegido) y `si` y `entonces` son lo escrito en los dos campos. Con `mantener`, siempre; con `otra`,
 * solo si `si` y `entonces` tienen algo más que espacios; con cualquier otro modo, no.
 */
export function intencionLista(modo: string | null, si: string, entonces: string): boolean {
  if (modo === 'mantener') return true;
  if (modo === 'otra') return tieneTexto(si) && tieneTexto(entonces);
  // Sin modo elegido (`null`) o con uno desconocido, la intención no está lista.
  return false;
}

// `trim` quita espacios, tabuladores y saltos de línea: un campo con solo eso cuenta como vacío.
function tieneTexto(texto: string): boolean {
  return texto.trim() !== '';
}
