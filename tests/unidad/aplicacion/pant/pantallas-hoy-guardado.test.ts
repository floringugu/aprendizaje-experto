import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { bytesDeLaMesa, escribirPar } from '../../../../src/aplicacion/mate/mesa-guardada.ts';
import { TEXTO_DEL_AVISO } from '../../../../src/aplicacion/pant/aviso.ts';
import { textoDeLaTarjeta } from '../../../../src/aplicacion/pant/tarjeta-de-rangos.ts';
import { dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { item, mesaDe, objetivo } from '../comun/revision-fabricas.ts';
import { TEMA_BASE } from './tema-de-prueba.ts';

// Hoy con los dominios que guarda la revisión del material (@PANT-1.3), de punta a punta por la aplicación.

const DOMINIO = 'ficticio';
const MESA = mesaDe({}, { objetivos: [objetivo('O3'), objetivo('O1'), objetivo('O2')], items: [item('H1')] });

describe('abrirPantalla de Hoy con los dominios que guarda la revisión (@PANT-1.3)', () => {
  it('un dominio guardado con `escribirPar` sale en Hoy, con el diagnóstico pendiente', () => {
    const { ficheros } = ficherosEnMemoria();
    const app = crearAplicacion(dependenciasDePrueba(ficheros, () => ({})));
    const clave = app.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
    const emparejado = app.emparejar({ clave });
    const dispositivo = emparejado.ok ? emparejado.valor.dispositivo : '';
    escribirPar(ficheros, DOMINIO, bytesDeLaMesa(MESA));
    expect(app.abrirPantalla({ dispositivo, pantalla: 'hoy' })).toStrictEqual({
      ok: true,
      valor: {
        pantalla: 'hoy',
        tema: TEMA_BASE,
        // Sin fase todavía: gris y sin nombre de rango (@PANT-10.2).
        dominios: [{ dominio: DOMINIO, estado: 'diagnostico_pendiente', rango: { color: 'sin-rango' } }],
        aviso: TEXTO_DEL_AVISO,
        // Las semanas de retención que trae `dependenciasDePrueba` (@PANT-12.5).
        tarjetaDeRangos: textoDeLaTarjeta([1, 4]),
      },
    });
  });
});
