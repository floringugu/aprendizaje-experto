import { homedir } from 'node:os';
import path from 'node:path';
import type { Dependencias } from '../aplicacion/comun/dependencias.ts';
import { crearFicherosEnDisco } from '../infraestructura/comun/ficheros-en-disco.ts';
import { crearLectorDeParametros } from '../infraestructura/comun/parametros-en-disco.ts';
import { crearRelojDelSistema } from '../infraestructura/comun/reloj-del-sistema.ts';
import { crearClaudeCodeEnPc } from '../infraestructura/mate/claude-code-en-pc.ts';
import { crearLibreOfficeEnPc } from '../infraestructura/mate/libreoffice-en-pc.ts';
import { crearTemporizadorDelSistema } from '../infraestructura/mate/temporizador-del-sistema.ts';
import { crearWebConFetch } from '../infraestructura/mate/web-con-fetch.ts';
import { crearOptimizadorFsrs, crearSorteoAlAzar } from '../infraestructura/plan/ajuste-de-parametros.ts';
import { crearPlanificadorFsrs } from '../infraestructura/plan/planificador-fsrs.ts';
import { crearIaDeExamenesEnPc } from '../infraestructura/tare/ia-de-examenes-en-pc.ts';

// Composición común de los adaptadores del PC que comparten el servidor web (`servidor.ts`) y el servicio del móvil
// (`servicio-movil.ts`): disco local, parámetros, reloj, FSRS y Claude Code.

const RAIZ = path.resolve(import.meta.dirname, '..', '..');

/** `DATOS`, o `$XDG_DATA_HOME/aprendizaje-experto`, o `~/.local/share/aprendizaje-experto`. */
export function carpetaDeDatos(entorno: NodeJS.ProcessEnv): string {
  const datosDelUsuario = entorno['DATOS'];
  if (datosDelUsuario !== undefined && datosDelUsuario !== '') {
    return path.resolve(datosDelUsuario);
  }
  const base = entorno['XDG_DATA_HOME'] ?? path.join(homedir(), '.local', 'share');
  return path.join(base, 'aprendizaje-experto');
}

export async function componerDependenciasEnPc(opciones: {
  readonly carpeta: string;
  readonly direccion: string;
  readonly raiz?: string;
}): Promise<Dependencias> {
  const raiz = opciones.raiz ?? RAIZ;
  const ficheros = crearFicherosEnDisco(opciones.carpeta);
  const opcionesDeClaudeCode = { rutaPeticion: path.join(raiz, 'config', 'peticion-ia.md') };
  const claudeCode = crearClaudeCodeEnPc(opcionesDeClaudeCode);
  const iaDeExamenes = crearIaDeExamenesEnPc(opcionesDeClaudeCode);
  // Sin esta llamada `haySesion()` vale `false` hasta que la persona abra Ajustes (decisión de `pant-adaptadores`).
  await claudeCode.estado();
  return {
    reloj: crearRelojDelSistema(),
    leerParametros: crearLectorDeParametros(path.join(raiz, 'config', 'parametros')),
    direccion: opciones.direccion,
    planificadorFsrs: crearPlanificadorFsrs(),
    sorteo: crearSorteoAlAzar(),
    optimizadorFsrs: crearOptimizadorFsrs(),
    ficheros,
    leerIa: () => (claudeCode.haySesion() ? claudeCode.redactor : undefined),
    leerIaDeExamenes: () => (claudeCode.haySesion() ? iaDeExamenes : undefined),
    libreOffice: crearLibreOfficeEnPc(),
    web: crearWebConFetch(),
    claudeCode,
    temporizador: crearTemporizadorDelSistema(),
  };
}
