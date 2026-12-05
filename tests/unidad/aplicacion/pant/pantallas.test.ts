import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

function appEmparejada() {
  const { ficheros, contenidos } = ficherosEnMemoria();
  const app = crearAplicacion(dependenciasDePrueba(ficheros, () => ({})));
  const clave = app.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
  const resultado = app.emparejar({ clave });
  const dispositivo = resultado.ok ? resultado.valor.dispositivo : '';
  return { app, contenidos, dispositivo };
}

describe('abrirPantalla (@PANT-1.2)', () => {
  it('sin dispositivo rechaza con la causa sin_emparejar y sin nada del progreso', () => {
    const { app } = appEmparejada();
    const resultado = app.abrirPantalla({ pantalla: 'hoy' });
    expect(resultado).toStrictEqual({
      ok: false,
      motivo: 'Este dispositivo no está emparejado: abre el QR en el PC',
      causa: 'sin_emparejar',
    });
    expect(JSON.stringify(resultado)).not.toContain('progreso');
  });

  it('con un dispositivo desconocido rechaza igual, para cada pantalla', () => {
    const { app } = appEmparejada();
    for (const pantalla of ['hoy', 'practica', 'ajustes'] as const) {
      const resultado = app.abrirPantalla({ dispositivo: 'desconocido', pantalla });
      expect(resultado.ok).toBe(false);
      expect(resultado.ok ? undefined : resultado.causa).toBe('sin_emparejar');
    }
  });

  it('con el dispositivo emparejado abre hoy y practica', () => {
    const { app, dispositivo } = appEmparejada();
    expect(app.abrirPantalla({ dispositivo, pantalla: 'hoy' })).toStrictEqual({
      ok: true,
      valor: { pantalla: 'hoy' },
    });
    expect(app.abrirPantalla({ dispositivo, pantalla: 'practica' })).toStrictEqual({
      ok: true,
      valor: { pantalla: 'practica' },
    });
  });
});

describe('Ajustes (@PANT-3.1, @PANT-3.2)', () => {
  it('sin preferencias guardadas muestra las de por defecto', () => {
    const { app, dispositivo } = appEmparejada();
    expect(app.abrirPantalla({ dispositivo, pantalla: 'ajustes' })).toStrictEqual({
      ok: true,
      valor: { pantalla: 'ajustes', preferencias: { tema: 'automatico', vibracion: true } },
    });
  });

  it('muestra las preferencias guardadas', () => {
    const { app, dispositivo } = appEmparejada();
    app.cambiarPreferencias({ tema: 'oscuro', vibracion: false });
    expect(app.abrirPantalla({ dispositivo, pantalla: 'ajustes' })).toStrictEqual({
      ok: true,
      valor: { pantalla: 'ajustes', preferencias: { tema: 'oscuro', vibracion: false } },
    });
  });
});
