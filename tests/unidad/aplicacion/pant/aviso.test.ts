import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { Ficheros } from '../../../../src/aplicacion/comun/puertos.ts';
import { TEXTO_DEL_AVISO, tomarElAviso } from '../../../../src/aplicacion/pant/aviso.ts';
import type { ModeloDePantalla } from '../../../../src/aplicacion/pant/pantallas.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

type Pantalla = 'hoy' | 'ajustes';

/** Una aplicación sobre unos ficheros dados; sirve también para «reiniciar» el servidor sobre los mismos. */
function aplicacionSobre(ficheros: Ficheros) {
  return crearAplicacion(dependenciasDePrueba(ficheros, () => ({})));
}

function appEmparejada() {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const app = aplicacionSobre(ficheros);
  const emparejado = app.emparejar({ clave: app.abrirEmparejamiento().texto.split('clave=')[1] ?? '' });
  return { app, ficheros, contenidos, dispositivo: emparejado.ok ? emparejado.valor.dispositivo : '' };
}

function guardar(contenidos: Map<string, Uint8Array>, texto: string): void {
  contenidos.set('preferencias.json', new TextEncoder().encode(texto));
}

function guardadoEnPreferencias(contenidos: Map<string, Uint8Array>): Record<string, unknown> {
  const bytes = contenidos.get('preferencias.json');
  return bytes === undefined ? {} : (JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>);
}

/** El modelo de Hoy o de Ajustes (no llevan dominio); falla el test si no se abre. */
function abrir(app: ReturnType<typeof aplicacionSobre>, dispositivo: string, pantalla: Pantalla): ModeloDePantalla {
  const resultado = app.abrirPantalla({ dispositivo, pantalla });
  if (!resultado.ok) {
    throw new Error(`No se abrió ${pantalla}: ${resultado.motivo}`);
  }
  return resultado.valor;
}

function avisoDeHoy(modelo: ModeloDePantalla): string | undefined {
  return modelo.pantalla === 'hoy' ? modelo.aviso : undefined;
}

function textoDeAjustes(modelo: ModeloDePantalla): string | undefined {
  return modelo.pantalla === 'ajustes' ? modelo.queEsEstaAplicacion : undefined;
}

describe('tomarElAviso (@PANT-9.1, @PANT-9.3, @PANT-9.4)', () => {
  it('la primera vez devuelve el texto y lo guarda como visto', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    expect(tomarElAviso(ficheros)).toBe(TEXTO_DEL_AVISO);
    expect(guardadoEnPreferencias(contenidos)).toStrictEqual({ avisoVisto: true });
  });

  it('la segunda vez no devuelve nada', () => {
    const { ficheros } = ficherosEnMemoria();
    tomarElAviso(ficheros);
    expect(tomarElAviso(ficheros)).toBeUndefined();
  });

  it('con avisoVisto true no devuelve nada y no escribe', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardar(contenidos, '{"avisoVisto":true,"tema":"oscuro"}');
    const antes = contenidos.get('preferencias.json');
    expect(tomarElAviso(ficheros)).toBeUndefined();
    expect(contenidos.get('preferencias.json')).toBe(antes);
  });

  it('un fichero que no es JSON cuenta como no visto', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardar(contenidos, 'esto no es json');
    expect(tomarElAviso(ficheros)).toBe(TEXTO_DEL_AVISO);
  });

  it('un avisoVisto que no es true (texto «si») cuenta como no visto', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardar(contenidos, '{"avisoVisto":"si"}');
    expect(tomarElAviso(ficheros)).toBe(TEXTO_DEL_AVISO);
    expect(guardadoEnPreferencias(contenidos)['avisoVisto']).toBe(true);
  });

  it('conserva tema, vibración y los temas guardados al escribir', () => {
    const { ficheros, contenidos } = ficherosEnMemoria();
    guardar(contenidos, '{"tema":"oscuro","vibracion":false,"temas":{"mio":{"a":1}}}');
    tomarElAviso(ficheros);
    expect(guardadoEnPreferencias(contenidos)).toStrictEqual({
      tema: 'oscuro',
      vibracion: false,
      temas: { mio: { a: 1 } },
      avisoVisto: true,
    });
  });
});

describe('El aviso en Hoy (@PANT-9.1, @PANT-9.3, @PANT-9.4)', () => {
  it('sale la primera vez que se abre Hoy y no la segunda', () => {
    const { app, dispositivo } = appEmparejada();
    expect(avisoDeHoy(abrir(app, dispositivo, 'hoy'))).toBe(TEXTO_DEL_AVISO);
    expect(avisoDeHoy(abrir(app, dispositivo, 'hoy'))).toBeUndefined();
  });

  it('tras reiniciar la aplicación sobre los mismos ficheros no vuelve a salir', () => {
    const { app, ficheros, dispositivo } = appEmparejada();
    expect(avisoDeHoy(abrir(app, dispositivo, 'hoy'))).toBe(TEXTO_DEL_AVISO);
    const reiniciada = aplicacionSobre(ficheros);
    expect(avisoDeHoy(abrir(reiniciada, dispositivo, 'hoy'))).toBeUndefined();
  });

  it('el modelo sin aviso no lleva la clave aviso', () => {
    const { app, dispositivo } = appEmparejada();
    abrir(app, dispositivo, 'hoy');
    expect(Object.keys(abrir(app, dispositivo, 'hoy'))).not.toContain('aviso');
  });

  it('un dispositivo sin emparejar no gasta el aviso', () => {
    const { app, contenidos, dispositivo } = appEmparejada();
    const rechazo = app.abrirPantalla({ dispositivo: 'desconocido', pantalla: 'hoy' });
    expect(rechazo.ok).toBe(false);
    expect(contenidos.has('preferencias.json')).toBe(false);
    expect(avisoDeHoy(abrir(app, dispositivo, 'hoy'))).toBe(TEXTO_DEL_AVISO);
  });

  it('conserva el tema y la vibración guardados', () => {
    const { app, contenidos, dispositivo } = appEmparejada();
    guardar(contenidos, '{"tema":"oscuro","vibracion":false}');
    abrir(app, dispositivo, 'hoy');
    expect(guardadoEnPreferencias(contenidos)).toStrictEqual({
      tema: 'oscuro',
      vibracion: false,
      avisoVisto: true,
      tarjetaVista: true,
    });
  });
});

describe('El aviso en Ajustes y en práctica (@PANT-9.5, @PANT-9.6)', () => {
  it('Ajustes lleva el texto antes de ver el aviso y no lo gasta', () => {
    const { app, contenidos, dispositivo } = appEmparejada();
    expect(textoDeAjustes(abrir(app, dispositivo, 'ajustes'))).toBe(TEXTO_DEL_AVISO);
    expect(contenidos.has('preferencias.json')).toBe(false);
    expect(avisoDeHoy(abrir(app, dispositivo, 'hoy'))).toBe(TEXTO_DEL_AVISO);
  });

  it('Ajustes sigue llevando el texto después de ver el aviso', () => {
    const { app, dispositivo } = appEmparejada();
    abrir(app, dispositivo, 'hoy');
    expect(textoDeAjustes(abrir(app, dispositivo, 'ajustes'))).toBe(TEXTO_DEL_AVISO);
  });

  it('las preferencias de Ajustes no exponen avisoVisto', () => {
    const { app, dispositivo } = appEmparejada();
    abrir(app, dispositivo, 'hoy');
    const modelo = abrir(app, dispositivo, 'ajustes');
    expect(modelo.pantalla === 'ajustes' ? modelo.preferencias : undefined).toStrictEqual({
      tema: 'automatico',
      vibracion: true,
    });
    const consultadas = app.consultarPreferencias();
    expect(Object.keys(consultadas)).not.toContain('avisoVisto');
  });

  it('abrir práctica no gasta el aviso', () => {
    const { app, contenidos, dispositivo } = appEmparejada();
    app.abrirPantalla({ dispositivo, pantalla: 'practica', dominio: 'x' });
    expect(contenidos.has('preferencias.json')).toBe(false);
    expect(avisoDeHoy(abrir(app, dispositivo, 'hoy'))).toBe(TEXTO_DEL_AVISO);
  });
});
