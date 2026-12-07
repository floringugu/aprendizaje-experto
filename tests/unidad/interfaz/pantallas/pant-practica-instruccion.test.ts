import { describe, expect, it } from 'vitest';
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo, problema } from '../../aplicacion/comun/revision-fabricas.ts';
import { DOMINIO_DE_PRUEBA, PARAMETROS_DE_PRUEBA, emparejarOtroMovil } from './peticion-de-prueba.ts';
import {
  cerrarElDiagnostico,
  cuerpoDe,
  enviar,
  estudiarLaInstruccion,
  INSTRUCCION_ESTUDIADA,
  RUTA_DE_LA_PRACTICA,
} from './practica-de-prueba.ts';

// La acción que da por estudiada la instrucción del objetivo (AYUD-6.7, ticket ayud-instruccion-estudiada): el
// formulario de «Seguir con la práctica» la envía y la pantalla vuelve a la práctica, que ya no la repite.

const ITEMS = [{ ...problema('I1'), diagnostico: true }, { ...problema('I2'), diagnostico: true }, problema('I3')];
const ENTRADA_DE_LA_INSTRUCCION = `action="${INSTRUCCION_ESTUDIADA}"`;

/** Un dominio cuyo objetivo O1 tiene instrucción, con la práctica recién empezada: el primer paso es la instrucción. */
function peticionEmpezada(): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, { objetivos: [objetivo('O1', [])], items: ITEMS }), DOMINIO_DE_PRUEBA);
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => PARAMETROS_DE_PRUEBA));
  const base = { aplicacion, dispositivo: emparejarOtroMovil(aplicacion), parametros: new URLSearchParams() };
  cerrarElDiagnostico(base, 'b');
  enviar(base, '/practica/empezar', { dominio: DOMINIO_DE_PRUEBA });
  return base;
}

describe('la acción de estudiar la instrucción de la Sesión de práctica', () => {
  it('@AYUD-6.7 con la instrucción en pantalla, la estudia y vuelve a la práctica', () => {
    const base = peticionEmpezada();
    expect(cuerpoDe(base)).toContain(ENTRADA_DE_LA_INSTRUCCION);

    expect(estudiarLaInstruccion(base)).toBe(RUTA_DE_LA_PRACTICA);

    expect(cuerpoDe(base)).not.toContain(ENTRADA_DE_LA_INSTRUCCION);
  });

  it('@AYUD-6.7 al volver a abrir la práctica, la instrucción estudiada no sale otra vez', () => {
    const base = peticionEmpezada();
    estudiarLaInstruccion(base);

    expect(cuerpoDe(base)).not.toContain(ENTRADA_DE_LA_INSTRUCCION);
    expect(cuerpoDe(base)).not.toContain(ENTRADA_DE_LA_INSTRUCCION);
  });

  it('@AYUD-6.7 con otro objetivo no estudia la instrucción en pantalla y vuelve a la práctica', () => {
    const base = peticionEmpezada();

    expect(estudiarLaInstruccion(base, 'O9')).toBe(RUTA_DE_LA_PRACTICA);

    expect(cuerpoDe(base)).toContain(ENTRADA_DE_LA_INSTRUCCION);
  });

  it('@AYUD-6.7 sin dominio vuelve a Hoy', () => {
    const base = peticionEmpezada();

    expect(enviar(base, INSTRUCCION_ESTUDIADA, { objetivo: 'O1' })).toBe('/');
  });
});
