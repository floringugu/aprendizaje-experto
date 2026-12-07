import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  ahora,
  coloresGuardados,
  esperarRechazo,
  guardarTemaAceptado,
  opcion,
  personales,
  temaDeFabrica,
  temasDeLasPantallas,
  ultimoNombre,
  umbrales,
} from '../soporte/acciones-de-temas.ts';
import {
  borradorActual,
  cambiarBloque,
  cambiarCampo,
  empezarTema,
  esperarPantallasConSusColores,
  pedirGuardar,
  revisionActual,
} from '../soporte/acciones-del-editor.ts';
import { esColor } from '../soporte/color.ts';
import { COLORES_DE_FASE, COLORES_DE_RANGO, SIN_RANGO, colorDelTema } from '../soporte/rangos-pant.ts';
import { QUE_SE_DISTINGUEN, fallosDeDistancia } from '../soporte/comprobacion-de-tema.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { BLOQUES, TEMAS_BASE, aTemaBase, borradorDeFabrica, coloresDeFabrica } from '../soporte/temas-de-fabrica.ts';

// Pasos del editor de temas personales (PANT-5): partir de un tema base, cambiar tres cosas, la vista previa, guardar con un nombre
// y que los temas guardados se puedan elegir. El editor se prueba con `empezarTemaPersonal` y `revisarTemaPersonal`, y los colores
// que se ven con los modelos de las pantallas (`docs/areas/PANT.md`, «Cómo se prueban las pantallas»).

// --- Empezar un tema y cambiar un color -------------------------------------------------------------

When('(que )(la persona )empieza un/otro tema personal a partir de {texto}', (base: string) => {
  ahora(() => {
    empezarTema(base);
  });
});

When(
  '(que )(la persona )empieza un/otro tema personal a partir de {texto} y cambia el acento a {texto}',
  (base: string, color: string) => {
    ahora(() => {
      empezarTema(base);
      cambiarCampo('acento', color);
    });
  },
);

When(
  '(que )(la persona )empieza un/otro tema personal a partir de {texto} y cambia el bloque {texto} a {texto}',
  (base: string, bloque: string, color: string) => {
    ahora(() => {
      empezarTema(base);
      cambiarBloque(bloque, color);
    });
  },
);

When(
  '(que )(la persona )empieza un/otro tema personal a partir de {texto}, cambia el acento a {texto} y pide guardarlo como {texto}',
  (base: string, color: string, nombre: string) => {
    mundo().listo();
    empezarTema(base);
    cambiarCampo('acento', color);
    pedirGuardar(nombre);
  },
);

When('cambia el acento a {texto}', (color: string) => {
  mundo().listo();
  cambiarCampo('acento', color);
});

When('cambia el fondo a {texto}', (color: string) => {
  mundo().listo();
  cambiarCampo('fondo', color);
});

When('cambia el bloque {texto} a {texto}', (bloque: string, color: string) => {
  mundo().listo();
  cambiarBloque(bloque, color);
});

Given('que la persona tiene elegido el tema {texto}', (nombre: string) => {
  ahora(() => {
    aceptado(mundo().listo().elegirTema({ nombre }));
  });
});

// --- PANT-5.1 y PANT-5.2: lo que enseña el editor y lo que deja cambiar ----------------------------

Then('el editor muestra el fondo, el acento y los bloques de {texto}', (base: string) => {
  assert.deepEqual(borradorActual(), borradorDeFabrica(aTemaBase(base)));
});

Then('se puede partir de cualquiera de los cuatro temas base', () => {
  const app = mundo().listo();
  assert.deepEqual(TEMAS_BASE, ['Base', 'Mar', 'Arcilla', 'Prado']);
  TEMAS_BASE.forEach((base) => {
    assert.deepEqual(aceptado(app.empezarTemaPersonal({ base })).borrador, borradorDeFabrica(base));
  });
});

const CAMPOS_EDITABLES = ['acento', 'fondo', ...BLOQUES.map((bloque) => `bloque-${bloque}`)].sort();

Then('puede cambiar el fondo, el acento y los bloques', () => {
  const editor = mundo().temas.editor;
  assert.deepEqual([...(editor?.camposEditables ?? [])].sort(), CAMPOS_EDITABLES);
});

Then(
  'no puede cambiar el acierto, el fallo, los colores de los rangos ni los de las fases, la fuente, los tamaños ni las formas',
  () => {
    const campos = mundo().temas.editor?.camposEditables ?? [];
    assert.ok(campos.length > 0, 'El editor no deja cambiar nada');
    assert.deepEqual(
      campos.filter((campo) => /acierto|fallo|rango|fase|fuente|tama|forma/u.test(campo)),
      [],
    );
    assert.deepEqual(Object.keys(borradorActual()).sort(), ['acento', 'base', 'bloques', 'fondo']);
    // Los colores de los rangos y de las fases son los del tema base, en claro y en oscuro, también el de su texto.
    const base = opcion(borradorActual().base);
    const vistaPrevia = revisionActual().vistaPrevia;
    for (const color of [...COLORES_DE_RANGO, SIN_RANGO, ...COLORES_DE_FASE]) {
      for (const nombre of [color, `${color}-tinta` as const]) {
        for (const modo of ['claro', 'oscuro'] as const) {
          assert.equal(
            colorDelTema(vistaPrevia, nombre, modo),
            colorDelTema(base, nombre, modo),
            `La vista previa cambia «${nombre}» en modo ${modo}`,
          );
        }
      }
    }
  },
);

Then('elige un solo color de cada uno, el del modo claro, y la aplicación calcula el del modo oscuro', () => {
  const borrador = borradorActual();
  const elegidos = [borrador.fondo, borrador.acento, ...BLOQUES.map((bloque) => borrador.bloques[bloque])];
  assert.ok(elegidos.every(esColor), `El editor no pide un solo color #rrggbb de cada uno: ${elegidos.join(', ')}`);
  const { papel, boton } = revisionActual().vistaPrevia.colores;
  assert.equal(papel.claro, borrador.fondo);
  assert.equal(boton.claro, borrador.acento);
  assert.ok(esColor(papel.oscuro) && papel.oscuro !== papel.claro, 'La aplicación no calcula el fondo del modo oscuro');
  assert.ok(
    esColor(boton.oscuro) && boton.oscuro !== boton.claro,
    'La aplicación no calcula el acento del modo oscuro',
  );
});

// --- PANT-5.3 y PANT-5.4: la vista previa y salir sin guardar ---------------------------------------

Then('la vista previa enseña el botón principal con ese acento sin que la persona guarde nada', () => {
  assert.equal(revisionActual().vistaPrevia.colores.boton.claro, borradorActual().acento);
  assert.equal(personales().length, mundo().temas.personalesAntes);
});

Then('la vista previa tiene un interruptor para verla en claro o en oscuro', () => {
  assert.deepEqual([...(mundo().temas.editor?.modosDeLaVistaPrevia ?? [])].sort(), ['claro', 'oscuro']);
});

When('sale del editor sin guardar', () => {
  mundo().listo();
  const temas = mundo().temas;
  temas.pidioConfirmar = temas.editor?.pideConfirmarAlSalir;
  temas.editor = undefined;
});

Then('la aplicación no pregunta si quiere descartar los cambios', () => {
  assert.equal(mundo().temas.pidioConfirmar, false);
});

Then('no hay ningún tema personal', () => {
  assert.deepEqual(
    personales().map((tema) => tema.nombre),
    [],
  );
});

// --- Los temas guardados que se dan por hechos ------------------------------------------------------

/** La persona ya guardó un tema personal que parte de uno de fábrica; la aplicación lo acepta. */
function tieneGuardado(nombre: string, base: string, acento?: string): void {
  ahora(() => {
    guardarTemaAceptado(nombre, temaDeFabrica(aTemaBase(base), acento));
  });
}

Given('que la persona tiene guardado el tema personal {texto}', (nombre: string) => {
  tieneGuardado(nombre, 'Mar');
});

Given(
  'que la persona tiene guardado el tema personal {texto}, que parte de {texto}',
  (nombre: string, base: string) => {
    tieneGuardado(nombre, base);
  },
);

Given(
  'que la persona tiene guardado el tema personal {texto}, que parte de {texto} con el acento {texto}',
  (nombre: string, base: string, acento: string) => {
    tieneGuardado(nombre, base, acento);
  },
);

Given('que la persona guarda un tema personal {texto} que parte de {texto}', (nombre: string, base: string) => {
  tieneGuardado(nombre, base);
});

Given('que la persona guarda un tema personal {texto} y lo elige', (nombre: string) => {
  tieneGuardado(nombre, 'Mar');
  ahora(() => {
    aceptado(mundo().listo().elegirTema({ nombre }));
  });
});

Given('que la persona tiene guardado el tema personal {texto} y lo ha elegido', (nombre: string) => {
  tieneGuardado(nombre, 'Mar');
  ahora(() => {
    aceptado(mundo().listo().elegirTema({ nombre }));
  });
});

Given('que la persona tiene guardados los temas personales {textos}', (nombres: string[]) => {
  nombres.forEach((nombre) => {
    tieneGuardado(nombre, 'Mar');
  });
});

Given('que la persona tiene guardados {int} temas personales', (cuantos: number) => {
  Array.from({ length: cuantos }, (_, indice) => `Tema ${String(indice + 1)}`).forEach((nombre) => {
    tieneGuardado(nombre, 'Mar');
  });
});

// --- PANT-5.5 a PANT-5.7: guardar, elegir y recordar ------------------------------------------------

When('lo guarda como {texto}', (nombre: string) => {
  mundo().listo();
  pedirGuardar(nombre);
  assert.equal(mundo().temas.ultimo?.ok, true, `La aplicación no guardó el tema «${nombre}»`);
});

When('pide guardarlo como {texto}', (nombre: string) => {
  mundo().listo();
  pedirGuardar(nombre);
});

When('pide guardarlo sin escribir un nombre', () => {
  mundo().listo();
  pedirGuardar('');
});

When('lo elige', () => {
  mundo().listo();
  aceptado(mundo().listo().elegirTema({ nombre: ultimoNombre() }));
});

function apareceEnElSelector(nombre: string): void {
  assert.equal(opcion(nombre).personal, true, `«${nombre}» no es un tema personal`);
}

Then('{texto} aparece en el selector de tema', apareceEnElSelector);

Then('{texto} sigue en el selector de tema', apareceEnElSelector);

Then('la persona puede elegirlo', () => {
  const nombre = ultimoNombre();
  aceptado(mundo().listo().elegirTema({ nombre }));
  assert.equal(opcion(nombre).nombre, nombre);
});

Then('al elegirlo, las pantallas usan sus colores en el modo claro y en el oscuro', () => {
  esperarPantallasConSusColores(ultimoNombre());
});

Then('el nombre {texto} es el que escribió la persona', (nombre: string) => {
  assert.equal(ultimoNombre(), nombre);
  assert.equal(opcion(nombre).nombre, nombre);
});

Then('el color del acierto y el del fallo son los de {texto}, en claro y en oscuro', (base: string) => {
  const deFabrica = coloresDeFabrica(aTemaBase(base));
  temasDeLasPantallas().forEach((tema) => {
    assert.equal(tema.nombre, ultimoNombre());
    (['acierto', 'acierto-tinta', 'fallo', 'fallo-tinta'] as const).forEach((color) => {
      assert.deepEqual(tema.colores[color], deFabrica[color]);
    });
  });
});

Then(
  'el acierto, el fallo y la opción elegida se distinguen entre sí con visión normal, deuteranopia y protanopia',
  () => {
    const pares = QUE_SE_DISTINGUEN.filter(([, otro]) => otro !== 'superficie');
    assert.deepEqual(fallosDeDistancia(opcion(ultimoNombre()).colores, pares, umbrales().distancia), []);
  },
);

// --- PANT-5.8 y PANT-5.9: lo que no se guarda -------------------------------------------------------

Then('el tema no se guarda', () => {
  assert.equal(mundo().temas.ultimo?.ok, false, 'La aplicación guardó el tema');
  assert.equal(personales().length, mundo().temas.personalesAntes);
});

Then('la aplicación dice que el tema necesita un nombre', () => {
  esperarRechazo('sin_nombre');
});

Then('la aplicación dice que ya hay un tema con ese nombre', () => {
  esperarRechazo('nombre_repetido');
});

Then('{texto} conserva los colores que tenía', (nombre: string) => {
  assert.deepEqual(opcion(nombre).colores, coloresGuardados(nombre));
});
