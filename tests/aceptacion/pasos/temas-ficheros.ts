import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  aCampo,
  ajustes,
  coloresGuardados,
  conCambio,
  esperarRechazo,
  guardarTema,
  guardarTemaAceptado,
  opcion,
  personales,
  temaDeFabrica,
  ultimoNombre,
} from '../soporte/acciones-de-temas.ts';
import { esperarAvisoDeTexto } from '../soporte/avisos-de-tema.ts';
import { esColor } from '../soporte/color.ts';
import { presente } from '../soporte/comprobar.ts';
import {
  contenidoDe,
  ficheroDePersona,
  ficheroDeTema,
  ficheroNoValido,
  importar,
  lecturaAceptada,
  nombreDelFichero,
  objetoDeFichero,
} from '../soporte/ficheros-de-tema.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { BLOQUES, aTemaBase } from '../soporte/temas-de-fabrica.ts';

// Pasos de la exportación y la importación de temas (PANT-7). El fichero de entrada se escribe a mano (`soporte/ficheros-de-tema.ts`)
// y el de salida se lee como JSON: la comprobación no depende de cómo lo escriba `src/`.

const NOMBRE_DEL_FICHERO_SIN_NOMBRE = 'Importado';
const NOMBRE_NUEVO = 'Nombre cambiado antes de guardar';

// --- Los ficheros que tiene la persona --------------------------------------------------------------

interface DatosDelFichero {
  readonly nombre: string;
  readonly base: string;
  readonly acento?: string;
  readonly tamano?: number;
}

function tieneFichero({ nombre, base, acento, tamano }: DatosDelFichero): void {
  mundo().temas.fichero = ficheroDeTema(nombre, temaDeFabrica(aTemaBase(base), acento), tamano);
}

Given(
  'que (la persona )tiene un fichero de tema llamado {texto} que parte de {texto} con el acento {texto}',
  (nombre: string, base: string, acento: string) => {
    tieneFichero({ nombre, base, acento });
  },
);

Given(
  /^que (?:la persona )?tiene un fichero de tema (llamado .+), guardado en el disco como «([^»]*)»$/u,
  (descripcion: string, enElDisco: string) => {
    const [nombre = '', base = '', acento = ''] = [...descripcion.matchAll(/«([^»]*)»/gu)].map(
      (texto) => texto[1] ?? '',
    );
    assert.notEqual(enElDisco, nombre, 'El nombre del fichero en el disco ha de ser otro que el del tema');
    tieneFichero({ nombre, base, acento });
  },
);

Given(
  'que (la persona )tiene un fichero de tema que parte de {texto} con el bloque {texto} en {texto}',
  (base: string, bloque: string, color: string) => {
    const borrador = conCambio(temaDeFabrica(aTemaBase(base)), aCampo(`el bloque «${bloque}»`), color);
    mundo().temas.fichero = ficheroDeTema(NOMBRE_DEL_FICHERO_SIN_NOMBRE, borrador);
  },
);

Given('que (la persona )tiene un fichero de tema de {int} bytes', (bytes: number) => {
  tieneFichero({ nombre: 'Grande', base: 'Mar', tamano: bytes });
});

Given(
  'que (la persona )tiene un fichero de tema válido de {int} bytes que parte de {texto} con el acento {texto}',
  (bytes: number, base: string, acento: string) => {
    tieneFichero({ nombre: 'Justo', base, acento, tamano: bytes });
    assert.equal(ficheroDePersona().bytes.length, bytes);
  },
);

Given(
  'que (la persona )tiene un fichero de tema válido que parte de {texto} con el acento {texto}',
  (base: string, acento: string) => {
    tieneFichero({ nombre: NOMBRE_DEL_FICHERO_SIN_NOMBRE, base, acento });
  },
);

// --- Exportar e importar ----------------------------------------------------------------------------

When('lo exporta', () => {
  const app = mundo().listo();
  mundo().temas.exportado = aceptado(app.exportarTemaPersonal({ nombre: ultimoNombre() }));
});

When('lo importa', () => {
  importar();
});

/** Importa el fichero y lo guarda con el nombre que propone la aplicación, con el que pasa su borrador a `guardarTemaPersonal`. */
function importarYGuardar(): void {
  const { valor } = (importar(), lecturaAceptada());
  guardarTema({ nombre: valor.nombre, borrador: valor.borrador });
}

When('lo importa y lo guarda con el nombre que propone la aplicación', () => {
  importarYGuardar();
  assert.equal(mundo().temas.ultimo?.ok, true, 'La aplicación no guardó el tema importado');
});

When('lo importa y pide guardarlo con ese nombre', importarYGuardar);

When('lo exporta, importa ese fichero y cambia el nombre a {texto} antes de guardar', (nombre: string) => {
  const temas = mundo().temas;
  const app = mundo().listo();
  const original = ultimoNombre();
  const exportado = aceptado(app.exportarTemaPersonal({ nombre: original }));
  temas.fichero = {
    bytes: exportado.bytes,
    borrador: presente(temas.guardados.get(original), `«${original}» guardado`).borrador,
  };
  importar();
  guardarTema({ nombre, borrador: lecturaAceptada().valor.borrador });
  assert.equal(temas.ultimo?.ok, true, 'La aplicación no guardó el tema importado con otro nombre');
});

When(/^importa un fichero (.+)$/u, (descripcion: string) => {
  const borrador = temaDeFabrica('Mar');
  mundo().temas.fichero = {
    bytes: ficheroNoValido(descripcion, objetoDeFichero(NOMBRE_DEL_FICHERO_SIN_NOMBRE, borrador)),
    borrador,
  };
  importar();
});

// --- PANT-7.1: lo que lleva el fichero exportado ----------------------------------------------------

function exportado(): Record<string, unknown> {
  return contenidoDe(presente(mundo().temas.exportado, 'el fichero que exportó la aplicación'));
}

Then(
  'recibe un fichero con el nombre {texto}, el tema base {texto}, el fondo, el acento {texto} y los bloques',
  (nombre: string, base: string, acento: string) => {
    const guardado = presente(mundo().temas.guardados.get(nombre), `el tema «${nombre}» guardado`).borrador;
    assert.deepEqual(exportado(), objetoDeFichero(nombre, guardado));
    assert.equal(guardado.base, base);
    assert.equal(guardado.acento, acento);
  },
);

Then('el nombre va como texto sin formato', () => {
  const nombre = exportado()['nombre'];
  assert.equal(typeof nombre, 'string');
  assert.equal(nombre, ultimoNombre());
});

Then('el fichero no lleva CSS, ni código, ni los ajustes, ni el progreso', () => {
  const contenido = exportado();
  assert.deepEqual(Object.keys(contenido).sort(), ['acento', 'base', 'bloques', 'fondo', 'nombre']);
  const bloques = contenido['bloques'] as Record<string, string>;
  assert.deepEqual(Object.keys(bloques).sort(), [...BLOQUES].sort());
  const colores = [contenido['fondo'], contenido['acento'], ...Object.values(bloques)] as string[];
  assert.ok(colores.every(esColor), `El fichero lleva algo que no es un color: ${colores.join(', ')}`);
});

// --- PANT-7.2 a PANT-7.4: lo que se importa y lo que no ---------------------------------------------

Then('hay un tema personal nuevo, {texto}, en el selector de tema', (nombre: string) => {
  assert.equal(personales().length, (mundo().temas.personalesAntes ?? 0) + 1);
  assert.equal(opcion(nombre).personal, true);
});

Then(
  'hay otro tema personal, {texto}, con los mismos colores que {texto}, en claro y en oscuro',
  (nombre: string, original: string) => {
    assert.equal(personales().length, (mundo().temas.personalesAntes ?? 0) + 1);
    assert.deepEqual(opcion(nombre).colores, coloresGuardados(original));
    assert.deepEqual(opcion(nombre).colores, opcion(original).colores);
  },
);

Then('no se importa ningún tema', () => {
  assert.equal(personales().length, mundo().temas.personalesAntes);
  assert.equal(mundo().temas.ultimo?.ok, false, 'La aplicación importó el tema');
});

Then('la persona ve que el fichero no es un tema válido', () => {
  esperarRechazo('fichero_no_valido');
});

Then('la persona ve que el fichero es demasiado grande', () => {
  esperarRechazo('fichero_demasiado_grande');
});

Then('los ajustes siguen igual', () => {
  assert.equal(JSON.stringify(ajustes()), mundo().temas.ajustesAntes);
});

// --- PANT-7.5 a PANT-7.7 y PANT-7.10: la lectura del fichero ----------------------------------------

Then('la aplicación avisa de que el texto sobre el bloque {texto} no llega al contraste mínimo', (bloque: string) => {
  const lectura = presente(mundo().temas.lectura, 'ninguna lectura de un fichero');
  assert.ok(!lectura.ok, 'La aplicación leyó un fichero que no pasa la comprobación');
  const { vistaPrevia } = aceptado(mundo().listo().revisarTemaPersonal(ficheroDePersona().borrador));
  esperarAvisoDeTexto({ avisos: lectura.avisos, colores: vistaPrevia.colores }, bloque);
});

Then('la aplicación no propone ningún color', () => {
  const lectura = presente(mundo().temas.lectura, 'ninguna lectura de un fichero');
  assert.deepEqual(Object.keys(lectura).sort(), ['avisos', 'causa', 'motivo', 'ok']);
});

Then('la aplicación propone el nombre {texto}', (nombre: string) => {
  assert.equal(lecturaAceptada().valor.nombre, nombre);
});

Then('la persona puede cambiarlo antes de guardar', () => {
  guardarTemaAceptado(NOMBRE_NUEVO, lecturaAceptada().valor.borrador);
  assert.equal(opcion(NOMBRE_NUEVO).personal, true);
});

Then('la aplicación enseña el nombre {texto} tal cual, como texto, sin negrita ni otro formato', (nombre: string) => {
  const propuesto: unknown = lecturaAceptada().valor.nombre;
  assert.equal(propuesto, nombre);
  assert.equal(typeof propuesto, 'string');
});

Then('la aplicación lo lee y propone su nombre para guardarlo', () => {
  assert.equal(lecturaAceptada().valor.nombre, nombreDelFichero());
});
