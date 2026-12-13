import assert from 'node:assert/strict';
import { Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import { INTENCION_DE_PRUEBA, cerrarBucleSemanal, responder } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { MS_POR_DIA, instanteUtc, soloFecha } from '../soporte/reloj.ts';
import { itemsDe } from '../soporte/sesion.ts';

// Pasos de MOVI-6, MOVI-7 y MOVI-8: los avisos locales del móvil (apagados al principio, el permiso del sistema,
// cada día con repasos a la hora elegida y el bucle semanal una sola vez).

const HORA_POR_DEFECTO = '08:00';
const HORA_DE_PREPARACION = '06:00:00';
const FECHA_DE_PREPARACION = '2026-02-01';
const REPASO_LEJANO = instanteUtc('2026-06-01', '07:00:00');
const siguienteItemDeRepaso = new WeakMap<Mundo, number>();

interface TramoDeRepasos {
  readonly cantidad: number;
  readonly fecha: string;
}

defineParameterType({
  name: 'hora_del_dia',
  regexp: /\d{2}:\d{2}/,
  transformer: (hora: string) => hora,
});

defineParameterType({
  name: 'tramo_de_repasos',
  regexp: /(\d+) (?:repasos programados )?para el (\d{4}-\d{2}-\d{2})/,
  transformer: (cantidad: string, fecha: string): TramoDeRepasos => ({ cantidad: Number(cantidad), fecha }),
});

function reservarItemDeRepaso(actual: Mundo): string {
  const siguiente = (siguienteItemDeRepaso.get(actual) ?? 0) + 1;
  siguienteItemDeRepaso.set(actual, siguiente);
  const id = `R${String(siguiente)}`;
  actual.contenido().asegurarItem(id, 'O1');
  return id;
}

function programarRepasosPara(actual: Mundo, tramos: readonly TramoDeRepasos[]): void {
  const asignaciones = tramos.map((tramo) => ({
    fecha: tramo.fecha,
    items: Array.from({ length: tramo.cantidad }, () => reservarItemDeRepaso(actual)),
  }));
  actual.preparar(() => {
    if (actual.reloj.ahora().getTime() < instanteUtc(FECHA_DE_PREPARACION, HORA_DE_PREPARACION).getTime()) {
      actual.reloj.fijar(instanteUtc(FECHA_DE_PREPARACION, HORA_DE_PREPARACION));
    }
    asignaciones.forEach((asignacion) => {
      actual.planificadorFsrs.proximoRepasoForzado = instanteUtc(asignacion.fecha, '07:00:00');
      asignacion.items.forEach((item) => {
        responder(actual, { item, correcta: true });
      });
    });
    actual.planificadorFsrs.proximoRepasoForzado = undefined;
  });
}

function diasEntre(desde: string, hasta: string): string[] {
  const dias: string[] = [];
  for (let ms = instanteUtc(desde).getTime(); ms <= instanteUtc(hasta).getTime(); ms += MS_POR_DIA) {
    dias.push(soloFecha(new Date(ms)));
  }
  return dias;
}

function aplicarInstanteActual(actual: Mundo): void {
  if (actual.movil.instanteActual !== undefined) {
    actual.reloj.fijar(actual.movil.instanteActual);
    actual.movil.instanteActual = undefined;
  }
}

// --- MOVI-6: apagados al principio, el permiso al encenderlos y la hora ---
Then('los avisos están/siguen apagados', async () => {
  const app = await mundo().listoAsincrono();
  assert.equal(app.consultarAjustesDeAvisos().encendidos, false, 'los avisos están encendidos');
});

Then('la app no ha pedido el permiso de avisos del sistema', () => {
  assert.equal(mundo().movil.notificaciones.permisosPedidos, 0, 'la app pidió el permiso de avisos');
});

Then('no hay ningún aviso programado', () => {
  assert.deepEqual(mundo().movil.notificaciones.programados, [], 'hay avisos programados');
});

When('enciende los avisos en {texto} y elige las {hora_del_dia}', async (pantalla: string, hora: string) => {
  assert.equal(pantalla, 'Ajustes');
  const app = await mundo().listoAsincrono();
  aceptado(await app.encenderAvisos({ hora }));
});

Then('la app pide el permiso de avisos del sistema', () => {
  assert.equal(mundo().movil.notificaciones.permisosPedidos, 1, 'la app no pidió el permiso de avisos');
});

Then('los avisos quedan encendidos a las {hora_del_dia} si el sistema da el permiso', async (hora: string) => {
  const ajustes = (await mundo().listoAsincrono()).consultarAjustesDeAvisos();
  assert.deepEqual({ encendidos: ajustes.encendidos, hora: ajustes.hora }, { encendidos: true, hora });
});

Given('que el sistema niega el permiso de avisos', () => {
  mundo().movil.notificaciones.permiso = 'negado';
});

When('la persona enciende los avisos en {texto}', async (pantalla: string) => {
  assert.equal(pantalla, 'Ajustes');
  const app = await mundo().listoAsincrono();
  await app.encenderAvisos({ hora: HORA_POR_DEFECTO });
});

Then('{texto} dice que el sistema no ha dado el permiso', async (pantalla: string) => {
  assert.equal(pantalla, 'Ajustes');
  const aviso = (await mundo().listoAsincrono()).consultarAjustesDeAvisos().avisoDelPermiso;
  assert.ok(aviso !== undefined && aviso.length > 0, 'Ajustes no indica que falta el permiso del sistema');
});

Given('que los avisos están encendidos a las {hora_del_dia} y hay un aviso de repasos programado', (hora: string) => {
  const actual = mundo();
  const hoy = soloFecha(actual.reloj.ahora());
  programarRepasosPara(actual, [{ cantidad: 1, fecha: hoy }]);
  actual.prepararAsincrono(async () => {
    const app = actual.aplicacion();
    aceptado(await app.encenderAvisos({ hora }));
    app.recalcularAvisos();
    assert.ok(actual.movil.notificaciones.programados.length > 0, 'no quedó ningún aviso programado');
  });
});

When('la persona apaga los avisos', async () => {
  const app = await mundo().listoAsincrono();
  aceptado(app.apagarAvisos());
});

// --- Antecedentes y preparación de MOVI-7 y MOVI-8 ---
Given('que los avisos están encendidos a las {hora_del_dia}', (hora: string) => {
  const actual = mundo();
  actual.prepararAsincrono(async () => {
    aceptado(await actual.aplicacion().encenderAvisos({ hora }));
  });
});

Given('que el número de días con avisos programados configurado es de {int}', (dias: number) => {
  mundo().establecerParametro('dias_con_avisos_programados', dias);
});

Given('que es el {instante}', (instante: Date) => {
  mundo().movil.instanteActual = instante;
});

Given('que hay {tramo_de_repasos}', (tramo: TramoDeRepasos) => {
  programarRepasosPara(mundo(), [tramo]);
});

Given('que hay {tramo_de_repasos} y {tramo_de_repasos}', (primero: TramoDeRepasos, segundo: TramoDeRepasos) => {
  programarRepasosPara(mundo(), [primero, segundo]);
});

Given(
  'que hay {tramo_de_repasos} y ninguno para el {fecha} ni el {fecha}',
  (tramo: TramoDeRepasos, sinUno: string, sinDos: string) => {
    assert.notEqual(tramo.fecha, sinUno);
    assert.notEqual(tramo.fecha, sinDos);
    programarRepasosPara(mundo(), [tramo]);
  },
);

Given('que hay repasos programados cada día desde el {fecha} hasta el {fecha}', (desde: string, hasta: string) => {
  programarRepasosPara(
    mundo(),
    diasEntre(desde, hasta).map((fecha) => ({ cantidad: 1, fecha })),
  );
});

Given('que hay {tramo_de_repasos} y hay un aviso programado para hoy', (tramo: TramoDeRepasos) => {
  const actual = mundo();
  programarRepasosPara(actual, [tramo]);
  actual.preparar(() => {
    aplicarInstanteActual(actual);
    actual.aplicacion().recalcularAvisos();
    assert.equal(actual.movil.notificaciones.del(tramo.fecha, 'repasos').length, 1, 'falta el aviso inicial de hoy');
  });
});

Given('que la persona lleva {int} días seguidos practicando', (dias: number) => {
  const actual = mundo();
  const items = Array.from({ length: dias }, () => reservarItemDeRepaso(actual));
  actual.preparar(() => {
    const referencia = actual.movil.instanteActual ?? actual.reloj.ahora();
    actual.planificadorFsrs.proximoRepasoForzado = REPASO_LEJANO;
    items.forEach((item, posicion) => {
      actual.reloj.fijar(new Date(referencia.getTime() - (dias - posicion) * MS_POR_DIA));
      responder(actual, { item, correcta: true });
    });
    actual.planificadorFsrs.proximoRepasoForzado = undefined;
  });
});

// --- Acciones y comprobaciones de MOVI-7 ---
When('la app recalcula los avisos', async () => {
  const app = await mundo().listoAsincrono();
  app.recalcularAvisos();
});

When('la persona hace los {int} repasos', async (cantidad: number) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  const sesion = aceptado(app.iniciarSesion({ dominio: actual.dominio, tipo: 'repaso' }));
  const presentados = itemsDe(sesion);
  assert.equal(presentados.length, cantidad, 'los repasos de la sesión de hoy');
  presentados.forEach((item) => {
    responder(actual, { item: item.id, correcta: true, contexto: 'repaso' });
  });
  aceptado(app.terminarSesion({ dominio: actual.dominio }));
});

Then(
  'hay un aviso programado para el {fecha} a las {hora_del_dia} con el texto {texto}',
  (fecha: string, hora: string, texto: string) => {
    const cuando = `${fecha}T${hora}`;
    const aviso = presente(
      mundo().movil.notificaciones.programados.find((candidato) => candidato.cuando === cuando),
      `el aviso de ${cuando}`,
    );
    assert.equal(aviso.texto, texto);
  },
);

Then('hay un aviso programado para el {fecha} a las {hora_del_dia}', (fecha: string, hora: string) => {
  const cuando = `${fecha}T${hora}`;
  assert.ok(
    mundo().movil.notificaciones.programados.some((candidato) => candidato.cuando === cuando),
    `no hay aviso programado en ${cuando}`,
  );
});

function comprobarSinAvisoDeRepasos(fecha: string): void {
  assert.deepEqual(mundo().movil.notificaciones.del(fecha, 'repasos'), [], `hay aviso de repasos el ${fecha}`);
}

Then('no hay aviso para el {fecha}', comprobarSinAvisoDeRepasos);

Then('no hay aviso para el {fecha} ni para el {fecha}', (primera: string, segunda: string) => {
  comprobarSinAvisoDeRepasos(primera);
  comprobarSinAvisoDeRepasos(segunda);
});

function comprobarTextoDelAvisoDelDia(fecha: string, texto: string): void {
  const avisos = mundo().movil.notificaciones.del(fecha, 'repasos');
  assert.equal(avisos.length, 1, `avisos de repasos del ${fecha}`);
  assert.equal(presente(avisos[0], `el aviso del ${fecha}`).texto, texto);
}

Then('el aviso del {fecha} dice {texto}', comprobarTextoDelAvisoDelDia);
Then('el texto del aviso del {fecha} es exactamente {texto}', comprobarTextoDelAvisoDelDia);

Then('hay avisos programados del {fecha} al {fecha}', (desde: string, hasta: string) => {
  const actual = mundo();
  diasEntre(desde, hasta).forEach((dia) => {
    assert.equal(actual.movil.notificaciones.del(dia, 'repasos').length, 1, `falta el aviso del ${dia}`);
  });
});

Then('no hay ningún aviso programado después del {fecha}', (hasta: string) => {
  const posteriores = mundo().movil.notificaciones.programados.filter((aviso) => aviso.cuando.slice(0, 10) > hasta);
  assert.deepEqual(posteriores, [], `hay avisos después del ${hasta}`);
});

// --- MOVI-8: el bucle semanal tiene su propio aviso, una sola vez ---
Given('que el último bucle semanal se ejecutó el {fecha} y hay un aviso del bucle para hoy', (fecha: string) => {
  const actual = mundo();
  actual.preparar(() => {
    const hoy = soloFecha(actual.movil.instanteActual ?? actual.reloj.ahora());
    actual.reloj.fijar(instanteUtc(fecha, '09:00:00'));
    cerrarBucleSemanal(actual, INTENCION_DE_PRUEBA);
    aplicarInstanteActual(actual);
    actual.aplicacion().recalcularAvisos();
    assert.equal(actual.movil.notificaciones.del(hoy, 'bucle').length, 1, 'falta el aviso inicial del bucle de hoy');
  });
});

When('la persona ejecuta el bucle semanal', async () => {
  const actual = mundo();
  await actual.listoAsincrono();
  cerrarBucleSemanal(actual, INTENCION_DE_PRUEBA);
});

Then('hay un solo aviso del bucle, el {fecha} a las {hora_del_dia}', (fecha: string, hora: string) => {
  const delBucle = mundo().movil.notificaciones.programados.filter((aviso) => aviso.de === 'bucle');
  assert.equal(delBucle.length, 1, 'cantidad de avisos del bucle');
  assert.equal(presente(delBucle[0], 'el aviso del bucle').cuando, `${fecha}T${hora}`);
});

Then('no hay aviso del bucle para el {fecha}', (fecha: string) => {
  assert.deepEqual(mundo().movil.notificaciones.del(fecha, 'bucle'), [], `hay aviso del bucle el ${fecha}`);
});

Then('hay un aviso del bucle para el {fecha} a las {hora_del_dia}', (fecha: string, hora: string) => {
  const delDia = mundo().movil.notificaciones.del(fecha, 'bucle');
  assert.equal(delDia.length, 1, `avisos del bucle del ${fecha}`);
  assert.equal(presente(delDia[0], `el aviso del bucle del ${fecha}`).cuando, `${fecha}T${hora}`);
});
