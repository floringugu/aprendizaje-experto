---
fase: impl
area: ARNES
depende: [arnes-estado-diseno]
toca: [src/aplicacion/, tests/unidad/, docs/deuda-diseno.md, docs/areas/PANT.md]
estado: abierto
---
# Cada área guarda su estado en su módulo, y `estado.ts` solo los reúne

**Qué:** segunda mitad del paso 4d del rediseño del arnés (decisión Q25). Implementa la sección «## Diseño» de abajo, que escribió `arnes-estado-diseno`: `EstadoDominio` se reparte en cuatro partes, una por área, cada una en su módulo, y quienes lo usan pasan a la interfaz nueva. `EstadoPersona` no cambia por fuera. Solo refactoriza: no cambia el comportamiento. No paga D36 ni D37: cambia sus líneas en `docs/deuda-diseno.md`.

**Hecho cuando:** un área nueva añade su estado con un módulo `src/aplicacion/estado-<parte>.ts` y una línea en la lista ordenada de `src/aplicacion/estado-partes.ts`, sin tocar `estado.ts`; lo demás de «## Diseño» está aplicado; `make check` da verde sin cambiar ningún test de aceptación.

**Leer primero:** «## Diseño», abajo; `src/aplicacion/estado.ts:1-248`; D36 y D37 en `docs/deuda-diseno.md:49-50`; `docs/areas/PANT.md:36-38`.

## Por qué

- Las cifras están en el «Por qué» de `arnes-estado-diseno`: 6 de los 48 PR de producto tocaron estas líneas, y `estado.ts` se escapó del `toca` en 3 tickets.

## Diseño

Lo diseñó `arnes-estado-diseno` el 28-11-2026 con el skill `codebase-design`, y lo probó en un prototipo desechable (ver «Comprobado», al final). Las líneas de `estado.ts` son las de `f1f8a9d`.

### La idea

`EstadoDominio` deja de ser una clase y pasa a ser un registro de partes, una por área: `estado.avance`, `estado.ayuda`, `estado.respuestas` y `estado.sesion`. Cada parte es una clase en su módulo, `src/aplicacion/estado-<parte>.ts`, que guarda lo de su área y solo lo cambia con sus métodos. Ninguna parte importa a otra, ni a `estado.ts` (la regla `sin-ciclos` de `.dependency-cruiser.cjs` cuenta también los `import type`). Lo que toca a varias partes lo hace el caso de uso que lo necesita, que es quien sabe en qué orden.

- **Quien llama sabe:** el nombre de la parte y los métodos de su clase. **Esconde:** cómo guarda cada parte sus datos, y cómo se crean y se reúnen las partes.

### `estado-partes.ts`: la lista ordenada (fichero nuevo)

```ts
// Las partes del estado de un dominio (`EstadoDominio`, en estado.ts), una por línea y en orden alfabético
// de su nombre, que es el que ven los casos de uso (`estado.avance`, `estado.respuestas`…). Cada línea trae
// la clase del módulo de un área. Un área nueva con estado propio escribe su `estado-<parte>.ts` y añade
// aquí su línea, y nada más: estado.ts no cambia.
export { AvanceDelDominio as avance } from './estado-avance.ts';
export { PasosRetirados as ayuda } from './estado-ayuda.ts';
export { RespuestasDelDominio as respuestas } from './estado-respuestas.ts';
export { SesionDelDominio as sesion } from './estado-sesion.ts';
```

La lista va en su propio fichero, y no en `estado.ts` como decía el ticket del diseño, porque una reexportación hace a la vez de `import` y de entrada. Así, un área nueva añade una línea en un fichero que no tiene nada más. En `estado.ts` serían dos líneas por área, el `import` y la entrada de un objeto, como `GruposDeCasos` en `aplicacion.ts`, y `arnes-area-juguete` admite una por fichero (`docs/tickets/arnes-area-juguete.md:12`).

### `estado.ts`

Pierde los `import` que solo usan las partes (`:1-3`, `:5` y `:11`), los tipos de `:13-84` y la clase de `:86-228`, y gana esto:

```ts
import * as PARTES from './estado-partes.ts';

type Partes = typeof PARTES;

/**
 * Lo que la aplicación sabe de una persona en un dominio: una parte por área, con el nombre de su línea en
 * `estado-partes.ts` (`estado.avance`, `estado.respuestas`…). Cada parte guarda lo de su área y solo lo
 * cambia con sus métodos, así que la forma en que se guarda no sale de su módulo. Ninguna parte conoce a
 * otra: lo que toca a varias lo hace el caso de uso que lo necesita, que es quien sabe en qué orden
 * (`registrarIntentoYReevaluar`, `terminarDiagnostico`).
 */
export type EstadoDominio = { readonly [Nombre in keyof Partes]: InstanceType<Partes[Nombre]> };

/** El estado de un dominio que la persona acaba de abrir: cada parte, recién creada. */
function estadoNuevo(): EstadoDominio {
  const partes = Object.entries(PARTES).map(([nombre, Parte]) => [nombre, new Parte()]);
  return Object.fromEntries(partes) as EstadoDominio;
}
```

- El `as` es el único del diseño, porque `Object.fromEntries` pierde los nombres. El constructor de una parte no recibe nada; si lo recibiera, `new Parte()` no compilaría.
- `EstadoPersona` (`:230-248`) no cambia por fuera: `estadoDe` crea con `estadoNuevo()` en vez de `new EstadoDominio()`. Su campo `dominios` y sus dos métodos no son de ningún área. No hay partes de la persona: el estado por persona de un área futura (por ejemplo, las preferencias de PANT) vive en el cierre de su `crearCasosDe<Grupo>`, como el hueco de deshacer de `crearRevisionDelMaterial`. La lista de partes de la persona se crea cuando un segundo grupo tenga que leer ese estado.
- `Entorno`, `Situacion`, `recorridoDeRuta` (que pasa a `estado.avance.recorrerRuta`), `enDominio`, `diagnosticoPendiente` (que pasa a `estado.avance.fase`) y los dos motivos se quedan.

### Las partes

Las firmas y los comentarios de interfaz. Los cuerpos y los tipos que no se repiten aquí son los de `estado.ts`, en las líneas de la tabla de abajo.

```ts
// estado-avance.ts, de MAST. CambioDominado y CambioFase, como en estado.ts:45-57, sin exportar.
/**
 * La fase de la persona en el dominio y los objetivos que domina (MAST). No se guardan aparte: salen de
 * los cambios registrados, que son también lo que se exporta (INST). Así lo que ve la persona y lo que se
 * exporta no pueden contradecirse.
 */
export class AvanceDelDominio {
  private readonly historialDominado: CambioDominado[] = [];
  private readonly historialFase: CambioFase[] = [];
  /** Empieza en «diagnostico»: hasta terminarlo no se practica nada. */
  get fase(): Fase;
  get dominados(): ReadonlySet<string>;
  /** Cada cambio de dominio, en el orden en que pasó (objetivos_dominados.csv). */
  get cambiosDominado(): readonly CambioDominado[];
  /** Cada cambio de fase, en el orden en que pasó (cambios_fase.csv). */
  get cambiosFase(): readonly CambioFase[];
  /** Desde cuándo está dominado el objetivo; `undefined` si ahora no lo está. */
  dominadoDesde(objetivo: string): Date | undefined;
  /** Estado de cada objetivo en la ruta y cuál es el actual. Durante el diagnóstico, todos están cerrados. */
  recorrerRuta(objetivos: readonly string[]): RecorridoDeRuta;
  /** Registra el cambio solo si el objetivo pasa de verdad a estar dominado o deja de estarlo. */
  cambiarDominado(cambio: CambioDominado): void;
  /** Registra el cambio solo si la fase es otra. */
  cambiarFase(fecha: Date, nueva: Fase): void;
  private ultimoCambioDeCadaObjetivo(): Map<string, CambioDominado>;
}

// estado-ayuda.ts, de AYUD (los fija el diagnóstico, @DIAG-2.5).
/** Los pasos retirados de los ejemplos resueltos de cada objetivo (AYUD). */
export class PasosRetirados {
  private readonly porObjetivo = new Map<string, number>();
  /** Mientras dura el diagnóstico no se ha retirado ningún paso. */
  pasosRetiradosDe(objetivo: string): number;
  /** Fija los pasos retirados de cada objetivo del mapa; los demás objetivos no cambian. */
  fijar(pasos: ReadonlyMap<string, number>): void;
}

// estado-respuestas.ts, de DIAG, con los ítems en curso de MATE-7. NO_SON_INTENTOS_DEL_ITEM, RespuestaPendiente,
// IntentoNuevo e Intento, como en estado.ts:13-43; Intento se exporta, con el comentario
// «Un intento tal como se registra y se exporta (INST, respuestas.csv).».
/**
 * Lo que la persona responde en el dominio, de cada ítem: si lo tiene delante, la respuesta que espera la
 * confianza y los intentos registrados (DIAG; los ítems en curso, MATE-7). Un ítem pasa por las tres en
 * orden: `marcarEnCurso` al presentarlo, `guardarRespuesta` al responderlo y `registrarIntento` al
 * corregirlo, que lo saca de las dos primeras.
 */
export class RespuestasDelDominio {
  private readonly registrados: Intento[] = [];
  private readonly pendientes = new Map<string, RespuestaPendiente>();
  /** Los ítems en curso: presentados y sin intento registrado todavía. */
  private readonly itemsEnCurso = new Set<string>();
  /** Todos los intentos, en el orden en que se registraron: es lo que se exporta (INST). */
  get intentos(): readonly Intento[];
  /** (El comentario de estado.ts:134-140.) */
  ultimoIntentoDeCadaItem(contexto?: ContextoRespuesta): Map<string, boolean>;
  /** La persona tiene el ítem delante: queda en curso hasta que se registre su intento. */
  marcarEnCurso(item: string): void;
  /** (El comentario de estado.ts:176-179.) */
  enCurso(item: string): boolean;
  respuestaPendiente(item: string): RespuestaPendiente | undefined;
  /** Guarda la respuesta hasta que la persona declare su confianza; otra respuesta al mismo ítem la sustituye. */
  guardarRespuesta(item: string, respuesta: RespuestaPendiente): void;
  /** Registra el intento; su respuesta deja de estar pendiente, y el ítem, en curso. */
  registrarIntento(intento: Intento): void;
  /**
   * Olvida las respuestas pendientes y los ítems en curso, y conserva los intentos. Lo pide el cierre del
   * diagnóstico: una respuesta suya sin confianza ya no cuenta, y un ítem que presentó y la persona no
   * respondió tendría, si siguiera en curso, la fuente cerrada para siempre.
   */
  olvidarLoQueEstaEnCurso(): void;
}

// estado-sesion.ts, de RECU. SesionEnCurso, como en estado.ts:77-84.
/** La sesión en curso del dominio (RECU). No se guarda: un reinicio la pierde. */
export class SesionDelDominio {
  private sesion: SesionEnCurso | undefined = undefined;
  /** La última sesión que se inició, hasta que la persona la termina (@RECU-6.7). */
  get enCurso(): SesionEnCurso | undefined;
  /** Sustituye la sesión en curso: al iniciar otra, al responder y, con `undefined`, al terminarla. */
  cambiar(sesion: SesionEnCurso | undefined): void;
}
```

`respuestas` reúne tres cosas porque son el ciclo de un ítem (presentado, respondido, registrado), y registrar el intento lo saca de las dos primeras. Separadas, harían falta avisos entre partes. Es el único invariante entre partes que hay hoy, y queda dentro de una.

### Adónde va cada miembro de `EstadoDominio`

| Hoy, en `estado.ts` | Pasa a | Área |
| --- | --- | --- |
| `NO_SON_INTENTOS_DEL_ITEM` (`:13-18`), `RespuestaPendiente` (`:20-26`), `IntentoNuevo` (`:28-37`), `Intento` (`:39-43`) | `estado-respuestas.ts`; `Intento` se exporta, porque es el parámetro de `registrarIntento` | DIAG |
| `CambioDominado` (`:45-51`), `CambioFase` (`:53-57`) | `estado-avance.ts` | MAST |
| `RegistroDominio` (`:59-64`) y `registro` (`:148-150`) | desaparecen: `csv.ts` lee `respuestas.intentos`, `avance.cambiosDominado` y `avance.cambiosFase` | INST lee |
| `CierreDiagnostico` (`:66-75`) y `cerrarDiagnostico` (`:209-223`) | desaparecen: los sustituye `cerrarDiagnostico`, privada de `diagnostico.ts` (abajo) | DIAG |
| `SesionEnCurso` (`:77-84`) | `estado-sesion.ts` | RECU |
| `intentos` (`:93`) | `respuestas`: el campo privado `registrados` y el getter `intentos` | DIAG |
| `pendientes` (`:94`), `respuestaPendiente` (`:162-164`), `guardarRespuesta` (`:166-169`), `ultimoIntentoDeCadaItem` (`:134-146`) | `respuestas`, igual | DIAG |
| `itemsEnCurso` (`:95-96`), `marcarEnCurso` (`:171-174`), `enCurso` (`:176-182`) | `respuestas`, igual | MATE |
| `registrarIntento` (`:184-192`) | `respuestas.registrarIntento(intento: Intento)`: los pasos retirados los pone quien llama | DIAG |
| `cambiosDominado` (`:97`), `cambiosFase` (`:98`) | `avance`: los campos privados `historialDominado` e `historialFase`, y getters de solo lectura con el nombre de hoy | MAST |
| `fase` (`:102-105`), `dominados` (`:107-110`), `dominadoDesde` (`:112-116`), `recorrerRuta` (`:118-127`), `cambiarDominado` (`:194-199`), `cambiarFase` (`:201-207`), `ultimoCambioDeCadaObjetivo` (`:225-227`) | `avance`, igual | MAST |
| `pasosRetirados` (`:99`), `pasosRetiradosDe` (`:129-132`) | `ayuda`: el campo privado `porObjetivo`, `pasosRetiradosDe` igual y `fijar`, que sale de `:222` | AYUD |
| `sesion` (`:100`), `sesionEnCurso` (`:152-155`), `cambiarSesion` (`:157-160`) | `sesion`: el campo privado `sesion`, el getter `enCurso` y `cambiar` | RECU |

### Lo que toca a varias partes, en el caso de uso

```ts
// criterio-dominio.ts, en registrarIntentoYReevaluar, en vez de situacion.estado.registrarIntento(intento):
const { estado } = situacion;
estado.respuestas.registrarIntento({ ...intento, pasosRetirados: estado.ayuda.pasosRetiradosDe(intento.objetivo) });

// diagnostico.ts: terminarDiagnostico la llama en vez de situacion.estado.cerrarDiagnostico({ … }).
/**
 * Deja lo que decide el diagnóstico en el estado: olvida lo que estaba en curso (una respuesta sin
 * confianza ya no cuenta), registra la fase y los objetivos dominados con la fecha de hoy y fija los
 * pasos retirados de cada objetivo.
 */
function cerrarDiagnostico(situacion: Situacion, resultado: ResultadoDiagnostico, fecha: Date): void {
  const { estado } = situacion;
  estado.respuestas.olvidarLoQueEstaEnCurso();
  estado.avance.cambiarFase(fecha, resultado.fase);
  aciertoDeLosDominados(resultado).forEach((acierto, objetivo) => {
    estado.avance.cambiarDominado({ fecha, objetivo, dominado: true, acierto });
  });
  estado.ayuda.fijar(pasosRetiradosTrasDiagnostico(situacion.contenido, resultado));
}
```

### Cómo pasa cada importador de `estado.ts` a la interfaz nueva

Son 24 el 28-11-2026 (`git grep -l "estado\.ts'" -- src tests`): 21 de `src/aplicacion/` y 3 de `tests/unidad/`.

- **Sin cambios:** `aplicacion.ts`, los 10 `casos-de-*.ts` y `nivel-experto.ts`, que solo usan `Entorno` y `EstadoPersona`.
- **Solo `estado.X` → `estado.<parte>.X`:** `practica.ts` (`ayuda.pasosRetiradosDe`, `respuestas.ultimoIntentoDeCadaItem` dos veces, `avance.dominadoDesde`, `sesion.cambiar`), `progreso.ts` (`respuestas.ultimoIntentoDeCadaItem`, `ayuda.pasosRetiradosDe`, `avance.fase`, `avance.dominados`), `repasos.ts` (`avance.dominadoDesde`) y `revision-del-material.ts:198` (`estado?.respuestas.enCurso(…)`).
- **Además importan los tipos de una parte:** `respuestas.ts` (`IntentoNuevo` y `RespuestaPendiente`, de `./estado-respuestas.ts`; `respuestas.ultimoIntentoDeCadaItem`, `marcarEnCurso`, `guardarRespuesta` y `respuestaPendiente`; `sesion.enCurso` y `sesion.cambiar`) y `sesion-en-curso.ts` (`IntentoNuevo`, de `./estado-respuestas.ts`, y `SesionEnCurso`, de `./estado-sesion.ts`; `sesion.enCurso` y `sesion.cambiar(undefined)`).
- **`criterio-dominio.ts`:** `IntentoNuevo`, de `./estado-respuestas.ts`; `respuestas.ultimoIntentoDeCadaItem` (tres veces, una con `'intercalado'`), `avance.dominados`, `avance.cambiarDominado`, `avance.cambiarFase` y `avance.fase`; `registrarIntentoYReevaluar`, como arriba.
- **`diagnostico.ts`:** `respuestas.ultimoIntentoDeCadaItem('diagnostico')` dos veces, y la función `cerrarDiagnostico` de arriba.
- **`csv.ts`:** `filas: (estado: EstadoDominio) => readonly FilaCsv[]`, que leen `estado.respuestas.intentos`, `estado.avance.cambiosDominado` y `estado.avance.cambiosFase`; `exportarCsv` les pasa `estado`, y no `estado.registro`. El comentario de cabecera dice «del estado de un dominio» en vez de «del registro de un dominio».
- **`tests/unidad/reintento-numerico.test.ts`:** `estadoDe(DOMINIO).avance.cambiarFase(…)`.
- **`tests/unidad/sesion-en-curso.test.ts`:** `SesionEnCurso`, de `estado-sesion.ts`; el ayudante `registro(entorno)` pasa a `respuestas(entorno)`, que devuelve `estadoDe(DOMINIO).respuestas`, y sus `.intentos` no cambian.
- **`tests/unidad/ver-fuente.test.ts`:** `estado.marcarEnCurso` pasa a `estado.respuestas.marcarEnCurso`; el ayudante `intento(id)` (`:260`) devuelve un `Intento` con `pasosRetirados: 0`; el `describe('EstadoDominio: los ítems en curso')` (`:264-304`) prueba `new RespuestasDelDominio()`. Su último test (`:297`, que llama a `cerrarDiagnostico`) se parte en dos: uno de `olvidarLoQueEstaEnCurso` en la parte, y otro del caso de uso, que presenta un ítem del diagnóstico con `presentarItem`, termina el diagnóstico sin responderlo y ve que su fuente se abre. Hace falta el segundo porque, sin él, en el prototipo ningún test unitario ni de aceptación falla al quitar la llamada a `olvidarLoQueEstaEnCurso`.

### PANT-2 y la deuda

- `docs/areas/PANT.md:36` dice que `progreso.json` «es el `registro` de `EstadoDominio` tal cual», y `:38` pone en `EstadoPersona` un contador que suben `registrarIntento`, `cambiarDominado`, `cambiarFase` y `cerrarDiagnostico`. Con las partes, `registro` y `cerrarDiagnostico` desaparecen, y una parte no conoce `EstadoPersona`. Este ticket corrige esas dos líneas sin cambiar la decisión de PANT. En `:36`, lo que se guarda son `respuestas.intentos`, `avance.cambiosDominado` y `avance.cambiosFase`, y los pasos de `ayuda`: PANT le añadirá a `PasosRetirados` el getter que los lea todos. En `:38`, el contador de `EstadoPersona` es la suma de los cambios guardados que lleva cada parte que se guarda (un getter `cambios` en esas partes, que añade PANT), en vez de un número que suben los métodos. Los cambios que cuentan son los mismos: registrar un intento, cambiar el dominio y la fase, y fijar los pasos.
- Lo que sigue compartido: un área que reaccione a cada intento editará `registrarIntentoYReevaluar`. Es lo que hará PLAN: FSRS recibe cada primer intento (`features/planificador.feature:10-13`), y para eso necesita la configuración y un puerto, que una parte no tiene. Es un límite, no un mecanismo nuevo (plan §1, principio 7): se trata cuando PLAN lo pida.
- D36 y D37 no se pagan. En `docs/deuda-diseno.md:49-50`, `src/aplicacion/estado.ts:13-18,134-146` pasa a `src/aplicacion/estado-respuestas.ts`, y `estado.ts:80-83`, a `estado-sesion.ts`, con las líneas que queden.
- Las decisiones de MAST (`docs/areas/MAST.md:15-16`, `:39`) y RECU (`docs/areas/RECU.md:70`) nombran la clase de hoy. Son el archivo de áreas cerradas, y se quedan como están.

### Los diseños descartados

- **B, sin lista (el radicalmente distinto).** Cada área guarda su parte en su módulo, con una clave propia (`WeakMap<EstadoDominio, Parte>` o `parteDelEstado(estado, crear)`), y `EstadoDominio` queda como una clave vacía: un área nueva no edita ningún fichero existente. Se descarta porque nada puede recorrer las partes. PANT-2, que guarda `progreso.json`, e INST tendrían que importar cada parte a mano, y eso es otra vez una lista, en otro sitio. Además, es estado oculto a nivel de módulo, que el tipo `EstadoDominio` no enseña: un test no puede crear un estado limpio sin conocer cada clave, y quien recorre el código no ve qué guarda un dominio.
- **Ganchos en las partes** (`alRegistrarIntento?` o `alCerrarDiagnostico?`, que `estado.ts` llamaría en cada parte). Hoy solo los usarían las respuestas pendientes y los ítems en curso, que ya van juntos en `respuestas`, y a PLAN no le bastan, porque necesita la configuración.
- **La lista dentro de `estado.ts`,** en un objeto `PARTES_DEL_DOMINIO`: son dos líneas por área (ver «`estado-partes.ts`»).

### Comprobado

El 28-11-2026, en un prototipo desechable con este diseño (una copia de `f1f8a9d` fuera de git) pasaron `tsc`, `eslint`, `knip`, `depcruise` (sin ciclos), `jscpd`, los 1851 tests unitarios y los 250 escenarios de aceptación, sin tocar `tests/aceptacion/`. `knip` da por usadas las reexportaciones de `estado-partes.ts` a través del `import * as PARTES`, y sigue marcando una exportación sin uso puesta a propósito en una parte. Falta pasar `prettier` por los ficheros que cambian.
