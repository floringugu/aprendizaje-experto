import type { Entorno } from '../comun/estado.ts';
import { sinImplementar } from '../comun/sin-implementar.ts';
import type { CasosDeTemas } from './temas.ts';

/** Los casos de los temas (PANT-4 a PANT-8), aún sin implementar. */
export const crearCasosDeTemas: (entorno: Entorno) => CasosDeTemas = () => ({
  elegirTema: sinImplementar,
  empezarTemaPersonal: sinImplementar,
  editarTemaPersonal: sinImplementar,
  revisarTemaPersonal: sinImplementar,
  guardarTemaPersonal: sinImplementar,
  renombrarTemaPersonal: sinImplementar,
  borrarTemaPersonal: sinImplementar,
  exportarTemaPersonal: sinImplementar,
  leerFicheroDeTema: sinImplementar,
});
