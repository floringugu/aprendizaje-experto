// Vitest lo carga antes de cada fichero de tests (setupFiles en vitest.config.ts): al acabar el fichero,
// borra los directorios temporales que crearon sus tests con temporal.ts. Va en afterAll y no en afterEach
// porque hay ficheros que los crean al cargar el módulo o en beforeAll y los usan en varios tests.
import { afterAll } from 'vitest';
import { borrarDirectoriosTemporales } from './temporal.ts';

afterAll(borrarDirectoriosTemporales);
