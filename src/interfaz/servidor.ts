import { homedir, networkInterfaces } from 'node:os';
import path from 'node:path';
import { abrirAplicacion } from '../aplicacion/comun/aplicacion.ts';
import type { Dependencias } from '../aplicacion/comun/dependencias.ts';
import { crearLectorDeParametros } from '../infraestructura/comun/parametros-en-disco.ts';
import { crearFicherosEnDisco } from '../infraestructura/comun/ficheros-en-disco.ts';
import { crearRelojDelSistema } from '../infraestructura/comun/reloj-del-sistema.ts';
import { crearClaudeCodeEnPc } from '../infraestructura/mate/claude-code-en-pc.ts';
import { crearLibreOfficeEnPc } from '../infraestructura/mate/libreoffice-en-pc.ts';
import { crearTemporizadorDelSistema } from '../infraestructura/mate/temporizador-del-sistema.ts';
import { crearWebConFetch } from '../infraestructura/mate/web-con-fetch.ts';
import { crearOptimizadorFsrs, crearSorteoAlAzar } from '../infraestructura/plan/ajuste-de-parametros.ts';
import { crearPlanificadorFsrs } from '../infraestructura/plan/planificador-fsrs.ts';
import { crearIaDeExamenesEnPc } from '../infraestructura/tare/ia-de-examenes-en-pc.ts';
import { direccionParaElMovil, nombresDelServidor, origenIndicado } from './filtro.ts';
import { paginaDeEmparejamiento } from './paginas.ts';
import { qrEnSvg } from './qr.ts';
import { cargarPantallas } from './registro-de-pantallas.ts';
import { iniciarServidor } from './servidor-http.ts';

// La raíz de composición (PANT, «El servidor»): lee `DATOS`, `PUERTO`, `DIRECCION` y `ORIGEN`, compone las `Dependencias` con los
// adaptadores, abre la aplicación y arranca `node:http`. No lleva lógica: lo que la lleva está en los módulos que
// llama y se prueba allí. Se arranca con `npm run servidor`.

const PUERTO_POR_DEFECTO = '3000';
const DESCRIPCION_DEL_QR = 'Código QR para emparejar el móvil';

const RAIZ = path.resolve(import.meta.dirname, '..', '..');

/** `DATOS`, o `$XDG_DATA_HOME/aprendizaje-experto`, o `~/.local/share/aprendizaje-experto`. */
function carpetaDeDatos(entorno: NodeJS.ProcessEnv): string {
  const datosDelUsuario = entorno['DATOS'];
  if (datosDelUsuario !== undefined && datosDelUsuario !== '') {
    return path.resolve(datosDelUsuario);
  }
  const base = entorno['XDG_DATA_HOME'] ?? path.join(homedir(), '.local', 'share');
  return path.join(base, 'aprendizaje-experto');
}

const puerto = Number(process.env['PUERTO'] ?? PUERTO_POR_DEFECTO);
const { nombre, propios } = nombresDelServidor(process.env['DIRECCION'], networkInterfaces());
// `ORIGEN` mal escrito no arranca: sin él el dueño creería tener la redirección y `Secure` que no hay.
const origenLeido = origenIndicado(process.env['ORIGEN']);
if (!origenLeido.ok) {
  process.stderr.write(`No arranco: ${origenLeido.motivo}\n`);
  process.exit(1);
}
const origen = origenLeido.valor;
const carpeta = carpetaDeDatos(process.env);
const ficheros = crearFicherosEnDisco(carpeta);
const opcionesDeClaudeCode = { rutaPeticion: path.join(RAIZ, 'config', 'peticion-ia.md') };
const claudeCode = crearClaudeCodeEnPc(opcionesDeClaudeCode);
const iaDeExamenes = crearIaDeExamenesEnPc(opcionesDeClaudeCode);
// Sin esta llamada `haySesion()` vale `false` hasta que la persona abra Ajustes (decisión de `pant-adaptadores`).
await claudeCode.estado();

const dependencias: Dependencias = {
  reloj: crearRelojDelSistema(),
  leerParametros: crearLectorDeParametros(path.join(RAIZ, 'config', 'parametros')),
  direccion: direccionParaElMovil(origen, nombre, puerto),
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

const aplicacion = abrirAplicacion(dependencias);
if (aplicacion.ok) {
  const enMarcha = await iniciarServidor({
    aplicacion: aplicacion.valor,
    ficheros,
    puerto,
    nombresPropios: propios,
    origen,
    carpetas: {
      publica: path.join(import.meta.dirname, 'publico'),
      cliente: path.join(import.meta.dirname, 'cliente'),
    },
    dibujarQr: (texto) => qrEnSvg(texto, DESCRIPCION_DEL_QR),
    pantallas: await cargarPantallas(path.join(import.meta.dirname, 'pantallas')),
    paginaDeEmparejamiento,
  });
  process.stdout.write(`Empareja el móvil desde el PC: http://localhost:${String(enMarcha.puerto)}/emparejar\n`);
} else {
  process.stderr.write(`No arranco: revisa ${path.join(carpeta, 'progreso.json')}. ${aplicacion.motivo}\n`);
  process.exitCode = 1;
}
