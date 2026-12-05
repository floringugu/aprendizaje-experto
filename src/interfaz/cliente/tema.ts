// La elección del tema, sin DOM. El nombre y los valores son los de `Preferencias.tema` en
// src/aplicacion/pant/preferencias.ts: el cliente no puede importarlos, así que los repite.

export type Tema = 'automatico' | 'claro' | 'oscuro';

/** El tema que se ve: el elegido, o el del sistema cuando es `automatico` (PANT-3.1). */
export function temaVisible(tema: Tema, sistemaEnOscuro: boolean): 'claro' | 'oscuro' {
  if (tema === 'automatico') return sistemaEnOscuro ? 'oscuro' : 'claro';
  return tema;
}
