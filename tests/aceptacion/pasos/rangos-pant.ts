import assert from 'node:assert/strict';
import { Before, Given, Then, When } from '@cucumber/cucumber';
import { TEXTO_DEL_AVISO } from '../../../src/aplicacion/pant/aviso.ts';
import { umbrales, opcion, aModo } from '../soporte/acciones-de-temas.ts';
import { distancia, contraste } from '../soporte/color.ts';
import { VISIONES } from '../soporte/comprobacion-de-tema.ts';
import { presente } from '../soporte/comprobar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { abrirPantalla, hoyAbierto, movilEmparejado, progresoAbierto } from '../soporte/pantalla-abierta.ts';
import {
  COLORES_DE_FASE,
  COLORES_DE_RANGO,
  LO_QUE_NO_ENSENAN,
  SIN_RANGO,
  caminoAbierto,
  colorDe,
  colorDelTema,
  dejarElObjetivoEn,
  filaDe,
  ponerElDominioEnFase,
  textoDeLaTarjeta,
} from '../soporte/rangos-pant.ts';
import { ITEMS_POR_OBJETIVO, alcanzarElNivelExperto } from '../soporte/rangos.ts';
import type { ColorDeRango } from '../../../src/aplicacion/pant/pantallas.ts';

// Pasos de los rangos en las pantallas (PANT-10 a PANT-13): Hoy pinta cada dominio con su fase, «Progreso» enseña el camino
// y la lista de objetivos, la tarjeta explica los rangos y los temas llevan los colores de los rangos y de las fases. Lo que
// se comprueba es lo que dicen los casos de uso (`abrirPantalla` y `tarjetaDeRangos`), no el HTML. Los pasos de la
// instalación nueva y del aviso son los de pantallas-aviso.ts, y los de abrir una pantalla, los de pantallas.ts. Cada paso que
// busca un objetivo en «Progreso» lo hace con `filaDe`, el único sitio que lo busca por su id.

// --- Cómo está el dominio y el objetivo ----------------------------------------------------------------

Given(
  /^que el dominio «([^»]*)» está en la fase «([^»]*)» y la persona (no ha alcanzado|ha alcanzado) el nivel experto$/u,
  (dominio: string, fase: string, nivel: string) => {
    const actual = mundo();
    assert.equal(dominio, actual.dominio, 'El escenario habla de otro dominio');
    ponerElDominioEnFase(actual, fase);
    if (nivel === 'ha alcanzado') {
      actual.preparar(() => {
        alcanzarElNivelExperto(actual);
      });
    }
  },
);

Given('que el dominio {texto} está en la fase {texto}', (dominio: string, fase: string) => {
  const actual = mundo();
  assert.equal(dominio, actual.dominio, 'El escenario habla de otro dominio');
  ponerElDominioEnFase(actual, fase);
});

Given(/^que (O\d+) está (sin practicar y abierto|cerrado|en «[^»]+»)$/u, (objetivo: string, estado: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  actual.preparar(() => {
    dejarElObjetivoEn(actual, { objetivo, estado: estado.replace(/^en «(.+)»$/u, '$1') });
  });
});

// --- Hoy (PANT-10) ---------------------------------------------------------------------------------------

function dominioDeHoy(nombre: string) {
  return presente(
    hoyAbierto(mundo()).dominios.find(({ dominio }) => dominio === nombre),
    `el dominio «${nombre}» en Hoy`,
  );
}

Then('Hoy enseña el dominio {texto} con el nombre {texto} escrito', (dominio: string, nombre: string) => {
  assert.equal(presente(dominioDeHoy(dominio).rango, `el rango del dominio «${dominio}» en Hoy`).nombre, nombre);
});

Then('con el color de la fase {texto}', (fase: string) => {
  const tema = presente(hoyAbierto(mundo()).tema, 'el tema de Hoy');
  const dominio = presente(hoyAbierto(mundo()).dominios[0], 'un dominio en Hoy');
  const color = presente(dominio.rango, 'el rango del dominio en Hoy').color;
  assert.equal(color, colorDe(fase));
  colorDelTema(tema, color, 'claro');
});

Then('Hoy enseña el dominio {texto} en gris', (dominio: string) => {
  assert.equal(presente(dominioDeHoy(dominio).rango, `el rango del dominio «${dominio}» en Hoy`).color, SIN_RANGO);
});

Then('sin ningún nombre de rango', () => {
  const rango = presente(hoyAbierto(mundo()).dominios[0]?.rango, 'el rango del dominio en Hoy');
  assert.equal(rango.nombre, undefined);
});

When('toca el dominio {texto}', (nombre: string) => {
  const actual = mundo();
  const dominio = dominioDeHoy(nombre);
  const destino = presente(
    'alTocar' in dominio ? dominio.alTocar : undefined,
    `lo que abre el dominio «${nombre}» al tocarlo`,
  );
  abrirPantalla(actual, { nombre: 'Progreso', dominio: destino.dominio });
});

Then('ve la pantalla {texto} del dominio {texto}', (pantalla: string, dominio: string) => {
  assert.equal(pantalla, 'Progreso');
  assert.equal(progresoAbierto(mundo()).dominio, dominio);
});

When('la persona abre la pantalla {texto} del dominio {texto}', (pantalla: string, dominio: string) => {
  abrirPantalla(mundo(), { nombre: pantalla, dominio });
});

// --- «Progreso» (PANT-11) --------------------------------------------------------------------------------

Then('ve un camino con tres paradas: {textos}, en ese orden', (nombres: string[]) => {
  assert.deepEqual(caminoAbierto(mundo()), nombres);
});

const PARADAS: Readonly<Record<string, { color: ColorDeRango; candado: boolean }>> = {
  'en gris, sin candado': { color: SIN_RANGO, candado: false },
  'en gris, con un candado': { color: SIN_RANGO, candado: true },
};

Then(/^la parada de (O\d+) va (.+)$/u, (objetivo: string, parada: string) => {
  const fila = filaDe(mundo(), objetivo);
  const esperada = PARADAS[parada] ?? {
    color: colorDe(/^del color de (.+)$/u.exec(parada)?.[1] ?? parada),
    candado: false,
  };
  assert.deepEqual({ color: fila.color, candado: fila.candado }, esperada);
});

Then('la lista dice {texto} en la fila de {objetivo}', (texto: string, objetivo: string) => {
  assert.equal(filaDe(mundo(), objetivo).rango, texto);
});

// PANT-11.4 mide el acierto de O1 con el paso compartido de «el acierto sin ayuda … es del …», que responde los ítems que haya: el
// dominio de prueba nace sin ítems (pantallas.feature no dice «cada objetivo tiene 20 ítems»), y sin ellos no hay ningún intento y
// la fila sigue «Sin practicar». Los 20 que lleva el feature de MAST (dominio.feature) hacen que el 45 % y el 70 % sean 9 y 14.
Before({ tags: '@PANT-11.4' }, function () {
  mundo().contenido().asegurarItemsPorObjetivo(ITEMS_POR_OBJETIVO);
});

Then('la fila de {objetivo} enseña una barra llena hasta el {fraccion}', (objetivo: string, acierto: number) => {
  const barra = presente(filaDe(mundo(), objetivo).barra, `la barra de la fila de ${objetivo}`);
  assert.ok(
    Math.abs(barra.acierto - acierto) < 1e-9,
    `La barra llega al ${String(barra.acierto)}, no al ${String(acierto)}`,
  );
});

Then('con la marca del umbral en el {fraccion}', (umbral: number) => {
  const barra = presente(filaDe(mundo(), mundo().objetivoEnCurso).barra, 'la barra de la fila');
  assert.ok(
    Math.abs(barra.umbral - umbral) < 1e-9,
    `La marca está en el ${String(barra.umbral)}, no en el ${String(umbral)}`,
  );
});

Then('con el texto {texto}', (texto: string) => {
  assert.equal(presente(filaDe(mundo(), mundo().objetivoEnCurso).barra, 'la barra de la fila').texto, texto);
});

Then('la fila de {objetivo} dice {texto} y {texto}', (objetivo: string, rango: string, prueba: string) => {
  const fila = filaDe(mundo(), objetivo);
  assert.equal(fila.rango, rango);
  assert.equal(`Próxima prueba: ${presente(fila.proximaPrueba, 'la fecha de la próxima prueba')}`, prueba);
});

Then('la fila de {objetivo} no enseña ninguna barra ni ninguna fecha de prueba', (objetivo: string) => {
  const fila = filaDe(mundo(), objetivo);
  assert.deepEqual({ barra: fila.barra, prueba: fila.proximaPrueba }, { barra: undefined, prueba: undefined });
});

// --- Ni Hoy ni «Progreso» clasifican (PANT-11.7) -------------------------------------------------------

/** Todas las claves de un modelo, a cualquier profundidad. */
function clavesDe(valor: unknown): string[] {
  if (typeof valor !== 'object' || valor === null) {
    return [];
  }
  return Object.entries(valor).flatMap(([clave, dentro]) => [clave, ...clavesDe(dentro)]);
}

function pantallaAbierta(): unknown {
  return aceptado(presente(mundo().pantallas.pantalla, 'ninguna pantalla abierta'));
}

Then('no ve ninguna clasificación, ninguna comparación con otras personas ni ninguna comunidad', () => {
  assert.deepEqual(
    clavesDe(pantallaAbierta()).filter((clave) => /clasific|ranking|comparaci|comunidad/iu.test(clave)),
    [],
  );
});

Then('no ve ninguna racha ni ningún punto', () => {
  assert.deepEqual(
    clavesDe(pantallaAbierta()).filter((clave) => LO_QUE_NO_ENSENAN.test(clave)),
    [],
  );
});

// --- La tarjeta de los rangos (PANT-12) --------------------------------------------------------------

/** Abre la aplicación (Hoy) y comprueba que la primera vez lleva el aviso y, justo detrás, la tarjeta. */
function abrirYVerLaTarjeta(): void {
  const actual = mundo();
  abrirPantalla(actual, { nombre: 'Hoy' });
  const hoy = hoyAbierto(actual);
  assert.equal(hoy.aviso, TEXTO_DEL_AVISO, 'La pantalla de entrada no lleva el aviso');
  assert.equal(
    hoy.tarjetaDeRangos,
    textoDeLaTarjeta(actual),
    'La pantalla de entrada no lleva la tarjeta de los rangos',
  );
  actual.pantallas.tarjeta = hoy.tarjetaDeRangos;
}

Given('que la persona abre la aplicación y ve la tarjeta de los rangos', () => {
  mundo().preparar(abrirYVerLaTarjeta);
});

Given('que la persona abrió la aplicación por primera vez y vio la tarjeta de los rangos', () => {
  mundo().preparar(abrirYVerLaTarjeta);
});

Given('que la persona ya vio la tarjeta de los rangos', () => {
  mundo().preparar(abrirYVerLaTarjeta);
});

Given('que la persona nunca ha visto la tarjeta de los rangos', () => {
  const actual = mundo();
  actual.preparar(() => {
    assert.equal(actual.externos.ficheros.leer('preferencias.json'), undefined, 'Ya hay preferencias guardadas');
  });
});

Then('justo después ve la tarjeta de los rangos', () => {
  const hoy = hoyAbierto(mundo());
  assert.notEqual(hoy.aviso, undefined, 'La tarjeta sale sin el aviso delante');
  assert.equal(hoy.tarjetaDeRangos, textoDeLaTarjeta(mundo()), 'Hoy no lleva la tarjeta de los rangos');
});

Then('no ve la tarjeta de los rangos', () => {
  assert.equal(hoyAbierto(mundo()).tarjetaDeRangos, undefined, 'Hoy volvió a enseñar la tarjeta de los rangos');
});

When('la persona, sin hacer nada con la tarjeta, abre la pantalla {texto}', (nombre: string) => {
  abrirPantalla(mundo(), { nombre });
});

function tocarElInterrogante(): void {
  const actual = mundo();
  const dispositivo = movilEmparejado(actual);
  actual.pantallas.tarjeta = aceptado(actual.listo().tarjetaDeRangos({ dispositivo }));
}

When('la persona ve la tarjeta de los rangos', tocarElInterrogante);
When(/^toca el «\?»$/u, tocarElInterrogante);

Then('la tarjeta dice {texto}', (texto: string) => {
  assert.equal(presente(mundo().pantallas.tarjeta, 'la tarjeta de los rangos'), texto);
});

Then('ve la tarjeta de los rangos con el mismo texto', () => {
  const actual = mundo();
  assert.equal(presente(actual.pantallas.tarjeta, 'la tarjeta de los rangos'), textoDeLaTarjeta(actual));
});

// --- Los colores de los rangos y de las fases (PANT-13) -------------------------------------------------

When('la aplicación pinta el tema {texto} en modo {texto}', (tema: string, modo: string) => {
  const actual = mundo();
  const elegido = aModo(modo);
  assert.ok(elegido !== 'automatico', 'Un tema se pinta en claro o en oscuro');
  actual.listo();
  actual.pantallas.temaPintado = opcion(tema);
  actual.pantallas.modoPintado = elegido;
});

function colores(grupo: readonly ColorDeRango[]): { color: ColorDeRango; hex: string }[] {
  const { temaPintado: tema, modoPintado: modo } = mundo().pantallas;
  return grupo.map((color) => ({
    color,
    hex: colorDelTema(presente(tema, 'ningún tema pintado'), color, presente(modo, 'ningún modo pintado')),
  }));
}

function sonDistinguibles(grupo: readonly ColorDeRango[]): void {
  const medidos = colores(grupo);
  medidos.forEach((uno, posicion) => {
    medidos.slice(posicion + 1).forEach((otro) => {
      VISIONES.forEach((vision) => {
        const medida = distancia(uno.hex, otro.hex, vision);
        assert.ok(
          medida >= umbrales().distancia,
          `«${uno.color}» y «${otro.color}» están a ${String(medida)} con visión «${vision}»`,
        );
      });
    });
  });
}

Then('el texto sobre cada color de rango y de fase llega al contraste mínimo', () => {
  const { temaPintado: tema, modoPintado: modo } = mundo().pantallas;
  [...COLORES_DE_RANGO, SIN_RANGO, ...COLORES_DE_FASE].forEach((color) => {
    const fondo = colorDelTema(presente(tema, 'ningún tema pintado'), color, presente(modo, 'ningún modo pintado'));
    const texto = colorDelTema(
      presente(tema, 'ningún tema pintado'),
      `${color}-tinta`,
      presente(modo, 'ningún modo pintado'),
    );
    assert.ok(contraste(texto, fondo) >= umbrales().texto, `El texto sobre «${color}» no llega al contraste mínimo`);
  });
});

Then(
  'los cuatro colores de rango y el gris de «sin rango» están separados entre sí por la distancia mínima de daltonismo',
  () => {
    sonDistinguibles([...COLORES_DE_RANGO, SIN_RANGO]);
  },
);

Then('los cuatro colores de fase están separados entre sí por la distancia mínima de daltonismo', () => {
  sonDistinguibles(COLORES_DE_FASE);
});
