import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

function nuevaApp() {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const app = crearAplicacion(dependenciasDePrueba(ficheros, () => ({})));
  return { app, contenidos };
}

function guardar(contenidos: Map<string, Uint8Array>, texto: string): void {
  contenidos.set('preferencias.json', new TextEncoder().encode(texto));
}

function guardado(contenidos: Map<string, Uint8Array>): unknown {
  const bytes = contenidos.get('preferencias.json');
  return bytes === undefined ? undefined : JSON.parse(new TextDecoder().decode(bytes));
}

describe('consultarPreferencias (@PANT-3.1)', () => {
  it('sin fichero vale el tema automático y la vibración encendida', () => {
    const { app } = nuevaApp();
    expect(app.consultarPreferencias()).toStrictEqual({ tema: 'automatico', vibracion: true });
  });

  it('con un tema no válido usa el automático y conserva la vibración válida', () => {
    const { app, contenidos } = nuevaApp();
    guardar(contenidos, '{ "tema": "rosa", "vibracion": false }');
    expect(app.consultarPreferencias()).toStrictEqual({ tema: 'automatico', vibracion: false });
  });

  it('con una vibración no válida usa la de por defecto y conserva el tema', () => {
    const { app, contenidos } = nuevaApp();
    guardar(contenidos, '{ "tema": "oscuro", "vibracion": "si" }');
    expect(app.consultarPreferencias()).toStrictEqual({ tema: 'oscuro', vibracion: true });
  });

  it('un campo ausente vale el de por defecto', () => {
    const { app, contenidos } = nuevaApp();
    guardar(contenidos, '{ "tema": "claro" }');
    expect(app.consultarPreferencias()).toStrictEqual({ tema: 'claro', vibracion: true });
  });

  it('un fichero que no es JSON o no es un objeto vale todo por defecto', () => {
    const { app, contenidos } = nuevaApp();
    for (const texto of ['esto no es JSON', 'null', '"claro"', '7']) {
      guardar(contenidos, texto);
      expect(app.consultarPreferencias()).toStrictEqual({ tema: 'automatico', vibracion: true });
    }
  });
});

describe('cambiarPreferencias (@PANT-3.2)', () => {
  it('un cambio parcial conserva el otro campo y lo escribe', () => {
    const { app, contenidos } = nuevaApp();
    app.cambiarPreferencias({ tema: 'oscuro' });
    const resultado = app.cambiarPreferencias({ vibracion: false });
    expect(resultado).toStrictEqual({ ok: true, valor: { tema: 'oscuro', vibracion: false } });
    expect(guardado(contenidos)).toStrictEqual({ tema: 'oscuro', vibracion: false });
    expect(app.consultarPreferencias()).toStrictEqual({ tema: 'oscuro', vibracion: false });
  });

  it('un tema no válido se rechaza con su campo y no escribe nada', () => {
    const { app, contenidos } = nuevaApp();
    const resultado = app.cambiarPreferencias({ tema: 'rosa' as never, vibracion: false });
    expect(resultado.ok).toBe(false);
    expect(resultado.ok ? undefined : resultado.campo).toBe('tema');
    expect(contenidos.has('preferencias.json')).toBe(false);
  });

  it('una vibración no válida se rechaza con su campo y no escribe nada', () => {
    const { app, contenidos } = nuevaApp();
    const resultado = app.cambiarPreferencias({ vibracion: 'si' as never });
    expect(resultado.ok).toBe(false);
    expect(resultado.ok ? undefined : resultado.campo).toBe('vibracion');
    expect(contenidos.has('preferencias.json')).toBe(false);
  });
});
