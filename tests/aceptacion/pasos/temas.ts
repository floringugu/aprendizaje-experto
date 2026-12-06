import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  aModo,
  ahora,
  ajustes,
  coloresEsperados,
  numeroDeTemas,
  opcion,
  selector,
  temasDeLasPantallas,
} from '../soporte/acciones-de-temas.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { NOMBRES_DE_COLOR } from '../soporte/temas-de-fabrica.ts';

// Pasos de los temas (PANT-4): el selector de tema, aparte del modo, y los colores de las pantallas. Los colores salen del
// modelo de cada pantalla como datos (docs/areas/PANT.md, «Cómo se prueban las pantallas»); la referencia con la que se
// comparan son los temas de fábrica de `docs/areas/PANT/maquetas/tokens.css`, no nada de `src/`.

// --- Los parámetros de los temas ------------------------------------------------------------------

/** Un paso «que X configurado es …»: comprueba que el feature y `config/parametros/` dicen lo mismo y lo deja fijado. */
function fijarParametro(parametro: string, valor: number): void {
  const actual = mundo();
  assert.equal(actual.parametros[parametro]?.valor, valor, `El parámetro ${parametro} no vale ${String(valor)}`);
  actual.establecerParametro(parametro, valor);
}

Given('que el contraste mínimo del texto configurado es {decimal}:1', (valor: number) => {
  fijarParametro('contraste_minimo_texto', valor);
});

Given('que el contraste mínimo del foco y de los bordes de los controles configurado es {int}:1', (valor: number) => {
  fijarParametro('contraste_minimo_foco_y_bordes', valor);
});

Given('que la distancia mínima de color por daltonismo configurada es {int}', (valor: number) => {
  fijarParametro('distancia_minima_daltonismo', valor);
});

Given('que el tamaño máximo del fichero de tema configurado es {int} bytes', (valor: number) => {
  fijarParametro('tamano_maximo_fichero_tema_bytes', valor);
  assert.equal(numeroDeTemas('tamano_maximo_fichero_tema_bytes'), valor);
});

Given('que el número máximo de temas personales configurado es {int}', (valor: number) => {
  fijarParametro('maximo_temas_personales', valor);
});

// --- PANT-4: el selector de tema y los colores de las pantallas -------------------------------------

Then('el selector de tema ofrece {textos}', (nombres: string[]) => {
  const deFabrica = selector().opciones.filter((opcionDeTema) => !opcionDeTema.personal);
  assert.deepEqual(
    deFabrica.map((opcionDeTema) => opcionDeTema.nombre),
    nombres,
  );
});

Then(/^el modo \(automático, claro u oscuro\) se elige en otro selector$/u, () => {
  const modos = ['automático', 'claro', 'oscuro'];
  const nombres = selector().opciones.map((opcionDeTema) => opcionDeTema.nombre);
  assert.ok(!modos.some((modo) => nombres.includes(modo)), `El selector de tema ofrece un modo: ${nombres.join(', ')}`);
  assert.ok(['automatico', 'claro', 'oscuro'].includes(ajustes().preferencias.tema), 'Ajustes no tiene el modo aparte');
});

Then('el tema elegido es {texto}', (nombre: string) => {
  assert.equal(selector().elegido, nombre);
});

Then('el tema elegido sigue siendo {texto}', (nombre: string) => {
  assert.equal(selector().elegido, nombre);
});

function usanLosColoresDe(nombre: string): void {
  const esperados = coloresEsperados(nombre);
  temasDeLasPantallas().forEach((tema) => {
    assert.equal(tema.nombre, nombre);
    assert.deepEqual(tema.colores, esperados);
  });
}

Then('las pantallas usan los colores de {texto}', usanLosColoresDe);

Then('todas las pantallas usan los colores de {texto}', usanLosColoresDe);

Then('la fuente, los tamaños y las formas son los mismos que con {texto}', (nombre: string) => {
  const referencia = Object.keys(opcion(nombre)).filter((clave) => !clave.startsWith('pue'));
  temasDeLasPantallas().forEach((tema) => {
    assert.deepEqual(Object.keys(tema).sort(), ['base', 'colores', 'nombre', 'personal']);
    assert.deepEqual(Object.keys(tema.colores).sort(), [...NOMBRES_DE_COLOR].sort());
    assert.deepEqual(Object.keys(tema).sort(), referencia.sort());
  });
});

When('(que )(la persona )elige el tema {texto}', (nombre: string) => {
  ahora(() => {
    aceptado(mundo().listo().elegirTema({ nombre }));
  });
});

Given('que la persona elige el tema {texto} y fija el modo {texto}', (nombre: string, modo: string) => {
  ahora(() => {
    const app = mundo().listo();
    aceptado(app.elegirTema({ nombre }));
    aceptado(app.cambiarPreferencias({ tema: aModo(modo) }));
  });
});

When('(que )(la persona )fija el modo {texto}', (modo: string) => {
  ahora(() => {
    aceptado(
      mundo()
        .listo()
        .cambiarPreferencias({ tema: aModo(modo) }),
    );
  });
});

Then('el modo sigue siendo {texto}', (modo: string) => {
  assert.equal(ajustes().preferencias.tema, aModo(modo));
});

Then('el modo es {texto}', (modo: string) => {
  assert.equal(ajustes().preferencias.tema, aModo(modo));
});
