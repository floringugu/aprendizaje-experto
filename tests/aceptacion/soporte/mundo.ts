import { Before, BeforeStep, setWorldConstructor } from '@cucumber/cucumber';
import { abrirAplicacion, abrirAplicacionDelMovil, crearAplicacion } from '../../../src/aplicacion/comun/aplicacion.ts';
import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import type { DependenciasDelMovil } from '../../../src/aplicacion/movil/movil.ts';
import type { Aplicacion } from '../../../src/aplicacion/comun/aplicacion.ts';
import type { Dependencias } from '../../../src/aplicacion/comun/dependencias.ts';
import type { ParametrosJson } from '../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';
import type { Feedback, ItemPresentado, Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import { leerParametros } from '../../../scripts/arnes/comun/parametros.ts';
import { BorradorContenido } from './contenido.ts';
import { EscenarioAyuda } from './escenario-ayuda.ts';
import { EscenarioBucle } from './escenario-bucle.ts';
import { EscenarioDiagnostico } from './escenario-diagnostico.ts';
import { EscenarioInstrumentacion } from './escenario-instrumentacion.ts';
import { EscenarioIntercalado } from './escenario-intercalado.ts';
import { EscenarioMaestria } from './escenario-maestria.ts';
import { EscenarioMaterial } from './escenario-material.ts';
import { EscenarioMovil, PERSONA_DEL_PC, PERSONA_PREPARADORA } from './escenario-movil.ts';
import type { QuienEsQuien } from './escenario-movil.ts';
import { EscenarioNombresEIconos } from './escenario-nombres-iconos.ts';
import { DIRECCION_DE_PRUEBA, EscenarioPantallas } from './escenario-pantallas.ts';
import { EscenarioPlanificador } from './escenario-planificador.ts';
import { EscenarioRecuperacion } from './escenario-recuperacion.ts';
import { EscenarioTareas } from './escenario-tareas.ts';
import { EscenarioTemas } from './escenario-temas.ts';
import { Externos } from './externos.ts';
import { OptimizadorFsrsDePrueba, PlanificadorFsrsDePrueba, SorteoDePrueba } from './planificador.ts';
import { RelojDePrueba, instanteUtc } from './reloj.ts';

const DOMINIO_POR_DEFECTO = 'ficticio';
const INICIO_POR_DEFECTO = instanteUtc('2026-01-01', '09:00:00');
const CONFIANZA_POR_DEFECTO = 50;

/** Reúne `config/parametros/` tal como está en el repositorio (los pasos cambian los valores en memoria). */
function leerParametrosDelRepositorio(): ParametrosJson {
  return leerParametros(process.cwd()) as ParametrosJson;
}

/** Una acción de la preparación: las asíncronas esperan a lo externo (añadir material, MATE). */
type Preparacion =
  | { readonly asincrona: false; readonly accion: () => void }
  | { readonly asincrona: true; readonly accion: () => Promise<void> };

/** Devuelve el valor de un resultado aceptado; si la aplicación lo rechazó, falla el paso. */
export function aceptado<T>(resultado: Resultado<T>): T {
  if (!resultado.ok) {
    throw new Error(`La aplicación rechazó la petición: ${resultado.motivo}`);
  }
  return resultado.valor;
}

/**
 * Estado de un escenario. Los pasos «Dado» no llaman a la aplicación al momento, sino que dejan la
 * preparación en cola (`preparar`): así el contenido y la configuración están completos antes de
 * que la persona haga nada, igual que en un dominio real. Los pasos «Cuando» y «Entonces» piden la
 * aplicación con `listo()`, que ejecuta antes la preparación pendiente.
 */
export class Mundo {
  readonly reloj = new RelojDePrueba(INICIO_POR_DEFECTO);
  readonly planificadorFsrs = new PlanificadorFsrsDePrueba();
  readonly sorteo = new SorteoDePrueba();
  readonly optimizadorFsrs = new OptimizadorFsrsDePrueba();
  readonly contenidos = new Map<string, BorradorContenido>();
  dominio = DOMINIO_POR_DEFECTO;
  parametros: ParametrosJson = leerParametrosDelRepositorio();
  /** Confianza que declaran los pasos cuando el escenario no dice otra cosa. */
  confianza = CONFIANZA_POR_DEFECTO;
  /** Último intento de cada ítem en este escenario: `true` si lo acertó. */
  readonly intentos = new Map<string, boolean>();
  /** Objetivo del que habla el paso anterior, para los pasos que dicen «de ellos» u «otra para». */
  objetivoEnCurso = 'O1';
  /** Tipo del paso que se está ejecutando: «Context» (Dado), «Action» (Cuando) u «Outcome» (Entonces). */
  tipoPasoActual = 'Unknown';
  /** Lo que devolvió la última petición rechazable, para los pasos «Entonces» de rechazo. */
  ultimoResultado: Resultado<unknown> | undefined;
  /**
   * Casi todos los escenarios parten de una persona que ya hizo el diagnóstico (sin marcar ningún
   * ítem, así que empieza como novato). Los escenarios del diagnóstico lo ponen a `false`.
   */
  diagnosticoPrevio = true;
  // Lo último que vio la persona al responder, en los campos que comparten los pasos de varias áreas.
  sesion: Sesion | undefined;
  feedback: Feedback | undefined;
  /** Último ítem que se le presentó a la persona habitual, con lo que podía hacer con él. */
  presentado: ItemPresentado | undefined;
  private readonly diagnosticosHechos = new Set<string>();
  private readonly aplicaciones: Aplicacion[] = [];
  /** Los dobles de lo externo de MATE. El contenido aprobado es el que preparan los pasos. */
  readonly externos = new Externos(
    this.reloj,
    (dominio) => this.contenidoAprobadoDelPc(dominio),
    () => this.dominiosDelPc(),
  );
  // El estado propio de cada área, uno por línea y en orden alfabético. Un área nueva añade su fichero
  // `escenario-<área>.ts` y su línea aquí; lo que comparten los pasos de varias áreas queda arriba.
  readonly ayuda = new EscenarioAyuda();
  readonly bucle = new EscenarioBucle();
  readonly diagnostico = new EscenarioDiagnostico();
  readonly instrumentacion = new EscenarioInstrumentacion();
  readonly intercalado = new EscenarioIntercalado();
  readonly maestria = new EscenarioMaestria();
  readonly material = new EscenarioMaterial(DOMINIO_POR_DEFECTO);
  readonly movil = new EscenarioMovil(
    this.reloj,
    (dominio) => this.contenidoAprobadoDelPc(dominio),
    () => this.dominiosDelPc(),
  );
  readonly nombresEIconos = new EscenarioNombresEIconos();
  readonly pantallas = new EscenarioPantallas();
  readonly planificador = new EscenarioPlanificador();
  readonly recuperacion = new EscenarioRecuperacion();
  readonly tareas = new EscenarioTareas();
  readonly temas = new EscenarioTemas();
  private pendientes: Preparacion[] = [];
  private preparando = false;

  constructor() {
    this.contenidos.set(DOMINIO_POR_DEFECTO, new BorradorContenido(DOMINIO_POR_DEFECTO));
  }

  private contenidoAprobadoDelPc(dominio: string): ContenidoDominio | undefined {
    return this.contenidos.get(dominio)?.toContenido();
  }

  private dominiosDelPc(): readonly string[] {
    return [...this.contenidos.keys()];
  }

  /** Contenido del dominio actual (o del indicado); se crea con los objetivos por defecto. */
  contenido(dominio = this.dominio): BorradorContenido {
    const existente = this.contenidos.get(dominio);
    if (existente !== undefined) {
      return existente;
    }
    const nuevo = new BorradorContenido(dominio);
    this.contenidos.set(dominio, nuevo);
    return nuevo;
  }

  establecerParametro(nombre: string, valor: unknown): void {
    this.parametros = { ...this.parametros, [nombre]: { ...this.parametros[nombre], valor } };
  }

  /** Aplicación de una persona (la 0 es la habitual; los escenarios de calibración usan dos). */
  aplicacion(persona = 0): Aplicacion {
    const existente = this.aplicaciones[persona];
    if (existente !== undefined) {
      return existente;
    }
    // Solo la persona 0 guarda su progreso (PANT-2): las demás no deben pisarse en los mismos ficheros.
    const nueva = this.movil.activo
      ? this.aplicacionDeMovil(persona)
      : this.pantallas.persistente && persona === 0
        ? aceptado(abrirAplicacion(this.dependencias()))
        : crearAplicacion(this.dependencias());
    this.aplicaciones[persona] = nueva;
    if (this.movil.activo && persona === 0 && this.diagnosticoPrevio) {
      this.terminarDiagnosticoSinItems(0);
    }
    return nueva;
  }

  /**
   * En un escenario @MOVI: la persona 0 es el móvil (y lo que vio la app del móvil es lo que mira `pantallas.app`), la 1 el PC y
   * la 3 el preparador, que practica aparte para dejar una copia del progreso en la nube.
   */
  private aplicacionDeMovil(persona: number): Aplicacion {
    if (persona === PERSONA_DEL_PC) {
      return crearAplicacion(this.dependenciasDe('pc'));
    }
    if (persona === PERSONA_PREPARADORA) {
      return aceptado(abrirAplicacion(this.dependenciasDe('preparador')));
    }
    const app = this.abrirLaApp();
    this.pantallas.app = app;
    return app;
  }

  /** Cierra el móvil y lo abre otra vez sobre su almacenamiento (MOVI-4.2): lo que no guardó, se pierde. */
  reabrirElMovil(): Aplicacion {
    this.listo();
    this.aplicaciones[0] = this.aplicacionDeMovil(0);
    return this.aplicaciones[0];
  }

  /** Reinicia el servidor: la persona 0 vuelve a abrirse sobre los mismos ficheros, reloj y planificador. */
  reiniciarServidor(): void {
    this.listo();
    this.aplicaciones[0] = aceptado(abrirAplicacion(this.dependencias()));
  }

  /**
   * La app del móvil, abierta sobre los ficheros de siempre (el doble de ficheros hace de almacenamiento del móvil): llamarla
   * otra vez es cerrar la app y abrirla de nuevo (PANT-2.2, PANT-2.3). No toca la cola de preparación: el que la llama la
   * ejecuta antes con `listo()`.
   */
  abrirLaApp(): Aplicacion {
    return aceptado(abrirAplicacionDelMovil(this.dependenciasDelMovil(this.externosDeLaApp())));
  }

  /** Los ficheros de la app que se abre sin más: los del móvil en un escenario @MOVI y, si no, los de siempre. */
  private externosDeLaApp(): Externos {
    return this.movil.activo ? this.movil.externosDe('movil') : this.externos;
  }

  private dependencias(): Dependencias {
    return this.dependenciasCon(this.externosDeLaApp());
  }

  /** Lo que recibe la app del PC y la del preparador: sus ficheros, sin nube ni avisos. */
  dependenciasDe(quien: Exclude<QuienEsQuien, 'movil'>): Dependencias {
    return this.dependenciasCon(quien === 'pc' ? this.externos : this.movil.externosDe(quien));
  }

  /** Lo que recibe la app del móvil: sus ficheros, la nube con su conexión propia y los avisos del sistema (MOVI). */
  private dependenciasDelMovil(externos: Externos): DependenciasDelMovil {
    return {
      ...this.dependenciasCon(externos),
      nube: this.movil.nubeDelMovil,
      notificaciones: this.movil.notificaciones,
    };
  }

  /** Lo externo que se le da a la aplicación. El contenido aprobado lo lee de `externos.ficheros`. */
  private dependenciasCon(externos: Externos): Dependencias {
    return {
      reloj: this.reloj,
      leerParametros: () => this.parametros,
      direccion: DIRECCION_DE_PRUEBA,
      planificadorFsrs: this.planificadorFsrs,
      sorteo: this.sorteo,
      optimizadorFsrs: this.optimizadorFsrs,
      ficheros: externos.ficheros,
      leerIa: () => externos.leerIa(),
      leerIaDeExamenes: () => externos.leerIaDeExamenes(),
      libreOffice: externos.libreOffice,
      web: externos.web,
      claudeCode: externos.claudeCode,
      temporizador: externos.temporizador,
    };
  }

  preparar(accion: () => void): void {
    this.pendientes.push({ asincrona: false, accion });
  }

  /** Como `preparar`, para lo que espera a lo externo. Solo la ejecuta `listoAsincrono`. */
  prepararAsincrono(accion: () => Promise<void>): void {
    this.pendientes.push({ asincrona: true, accion });
  }

  /**
   * Como `preparar`, pero pone la acción al principio de la cola. Es para un «Dado» que cuenta algo que
   * pasó antes que lo de los «Dado» anteriores: así el reloj de prueba solo avanza y nunca retrocede.
   */
  prepararAntes(accion: () => void): void {
    this.pendientes.unshift({ asincrona: false, accion });
  }

  /**
   * Descarta lo que haya en la cola de preparación. Es para el «Dado» que deja a la persona en el diagnóstico: lo que pusieron
   * los Antecedentes (la fase «novato», por ejemplo) la sacaría de él.
   */
  descartarPreparacion(): void {
    this.pendientes = [];
  }

  /** La persona abre el dominio y termina el diagnóstico sin marcar ningún ítem (una sola vez). */
  terminarDiagnosticoSinItems(persona = 0, dominio = this.dominio): void {
    const clave = `${String(persona)}:${dominio}`;
    if (this.diagnosticosHechos.has(clave)) {
      return;
    }
    this.diagnosticosHechos.add(clave);
    const app = this.aplicacion(persona);
    aceptado(app.abrirDominio({ dominio }));
    this.diagnostico.resultado = aceptado(app.terminarDiagnostico({ dominio }));
  }

  /** Ejecuta la preparación pendiente, en orden, y devuelve la aplicación de la persona habitual. */
  listo(): Aplicacion {
    const cola = this.tomarCola();
    if (cola !== undefined) {
      try {
        cola.forEach((preparacion) => {
          if (preparacion.asincrona) {
            throw new Error('Hay preparación asíncrona pendiente: el paso debe usar listoAsincrono()');
          }
          preparacion.accion();
        });
        this.aplicarElInstanteDeclarado();
      } finally {
        this.preparando = false;
      }
    }
    return this.aplicacion();
  }

  /** El «ahora» del escenario: el que declaró «Dado que es el …» si aún no se ha aplicado, o el del reloj. */
  ahoraDeclarado(): Date {
    return this.movil.instanteActual ?? this.reloj.ahora();
  }

  /** Fija el reloj en el «ahora» que declaró el escenario con «Dado que es el …» y lo olvida. */
  aplicarElInstanteDeclarado(): void {
    if (this.movil.instanteActual !== undefined) {
      this.reloj.fijar(this.movil.instanteActual);
      this.movil.instanteActual = undefined;
    }
  }

  /** Ejecuta solo la preparación pendiente, sin abrir la app del móvil si ningún paso la ha pedido aún. */
  async prepararPendientes(): Promise<void> {
    const cola = this.tomarCola();
    if (cola !== undefined) {
      try {
        for (const preparacion of cola) {
          await preparacion.accion();
        }
        this.aplicarElInstanteDeclarado();
      } finally {
        this.preparando = false;
      }
    }
  }

  /** Como `listo`, esperando a cada acción asíncrona antes de pasar a la siguiente. */
  async listoAsincrono(): Promise<Aplicacion> {
    await this.prepararPendientes();
    return this.aplicacion();
  }

  /**
   * Empieza a preparar: hace el diagnóstico previo y vacía la cola. `undefined` si ya se está preparando
   * (una acción de la cola que pide la aplicación no vuelve a ejecutar la cola).
   */
  private tomarCola(): Preparacion[] | undefined {
    if (this.preparando) {
      return undefined;
    }
    this.preparando = true;
    if (this.diagnosticoPrevio && !this.movil.activo) {
      this.terminarDiagnosticoSinItems();
    }
    const cola = this.pendientes;
    this.pendientes = [];
    return cola;
  }
}

setWorldConstructor(Mundo);

// Los pasos son funciones flecha (sin `this`, porque el lint limita los parámetros y `this` cuenta
// como uno): el mundo del escenario en curso se obtiene con `mundo()`.
let mundoEnCurso: Mundo | undefined;

function recordarMundo(nuevo: Mundo): void {
  mundoEnCurso = nuevo;
}

Before(function (this: Mundo) {
  recordarMundo(this);
});

// Cucumber no distingue «Cuando» de «Entonces» al buscar la definición de un paso. Los pocos pasos
// que se escriben igual como acción y como comprobación miran este tipo para saber cuál toca.
BeforeStep(function (this: Mundo, { pickleStep }) {
  this.tipoPasoActual = pickleStep.type ?? 'Unknown';
});

export function mundo(): Mundo {
  if (mundoEnCurso === undefined) {
    throw new Error('No hay ningún escenario en ejecución');
  }
  return mundoEnCurso;
}
