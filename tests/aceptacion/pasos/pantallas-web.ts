import assert from 'node:assert/strict';
import { Then, When } from '@cucumber/cucumber';
import type { PracticaPedida } from '../../../src/aplicacion/pant/la-web.ts';
import { progresoCompleto } from '../soporte/acciones.ts';
import { presente, rechazadoCon } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';
import {
  CAUSA_OTRO_DISPOSITIVO,
  CAUSA_PRACTICA_EN_LA_APP,
  aPantalla,
  abrirPantalla,
  dominioDe,
  progresoDelPc,
} from '../soporte/pantalla-abierta.ts';

// Pasos de PANT-1 (la web solo se abre en el propio PC y no deja practicar), por los casos de uso de `Aplicacion`.

/** Cómo escribe el feature cada cosa que la web del PC no ofrece (PANT-1.3). */
const PRACTICAS: Readonly<Record<string, PracticaPedida>> = {
  'una sesión de práctica': 'sesion_de_practica',
  'los repasos del día': 'repasos_del_dia',
  'una prueba de retención': 'prueba_de_retencion',
  'el diagnóstico': 'diagnostico',
  'el bucle semanal': 'bucle_semanal',
  'un intento de exploración': 'exploracion',
  'una tarea de práctica o el examen final': 'tarea_o_examen_final',
  'empezar, cancelar o hacer el experimento de releer': 'experimento_de_releer',
};

When('la persona abre la pantalla {texto} en el propio PC', (nombre: string) => {
  abrirPantalla(mundo(), { nombre });
});

// El propio PC entra sin clave: la aplicación no ofrece ninguna forma de emparejar ni de mostrar un QR.
Then('no se le pide ninguna clave ni se le enseña ningún QR', () => {
  const casos = Object.keys(mundo().listo());
  ['abrirEmparejamiento', 'emparejar'].forEach((caso) => {
    assert.ok(!casos.includes(caso), `La aplicación todavía ofrece «${caso}»`);
  });
});

When('un dispositivo que no es el propio PC pide la pantalla {texto}', (nombre: string) => {
  const actual = mundo();
  const pantalla = aPantalla(nombre);
  actual.pantallas.pantalla = actual
    .listo()
    .abrirPantalla({ desde: 'otro_dispositivo', pantalla, dominio: dominioDe(actual, pantalla) });
});

Then('el servidor no se la muestra', () => {
  rechazadoCon(mundo().pantallas.pantalla, CAUSA_OTRO_DISPOSITIVO);
});

Then('la respuesta no contiene ningún dato del progreso', () => {
  const actual = mundo();
  const respuesta = JSON.stringify(actual.pantallas.pantalla);
  const progreso = progresoCompleto(actual);
  const datos = [actual.dominio, progreso.fase, ...progreso.objetivos.map((objetivo) => objetivo.objetivo)];
  datos.forEach((dato) => {
    assert.ok(!respuesta.includes(dato), `La respuesta lleva «${dato}»: ${respuesta}`);
  });
});

When('la persona pide en la web del PC {texto}', (practica: string) => {
  const actual = mundo();
  const app = actual.listo();
  actual.pantallas.progresoAntes = progresoDelPc(actual);
  actual.pantallas.rechazo = app.pedirPracticaEnLaWeb({
    practica: presente(PRACTICAS[practica], `ninguna práctica llamada «${practica}»`),
    dominio: actual.dominio,
  });
});

Then('la web no se la ofrece', () => {
  rechazadoCon(mundo().pantallas.rechazo, CAUSA_PRACTICA_EN_LA_APP);
});

Then('el progreso no cambia', () => {
  const actual = mundo();
  assert.equal(progresoDelPc(actual), actual.pantallas.progresoAntes);
});
