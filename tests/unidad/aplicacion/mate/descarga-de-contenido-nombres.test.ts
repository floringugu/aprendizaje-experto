import { describe, expect, it } from 'vitest';
import type { ContenidoDominio } from '../../../../src/aplicacion/comun/contenido.ts';
import { EstadoPersona, type Entorno } from '../../../../src/aplicacion/comun/estado.ts';
import { descargarParaLeer } from '../../../../src/aplicacion/mate/descarga-de-contenido.ts';
import { AHORA, dependenciasDePrueba } from '../comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { escribirMesa, mesaDe, objetivo } from '../comun/revision-fabricas.ts';

// El nombre y el icono de cada objetivo del documento para leer (PANT-14.1); el resto de la descarga está en
// `descarga-de-contenido.test.ts`.

const DOMINIO = 'ficticio';

/** El documento para leer de un dominio con ese contenido aprobado y la persona ya después del diagnóstico. */
function documentoDe(aprobado: Partial<ContenidoDominio>) {
  const { ficheros } = ficherosEnMemoria();
  escribirMesa(ficheros, mesaDe({}, aprobado), DOMINIO);
  const entorno: Entorno = { dependencias: dependenciasDePrueba(ficheros, () => ({})), persona: new EstadoPersona() };
  entorno.persona.estadoDe(DOMINIO).avance.cambiarFase(AHORA, 'novato');
  const resultado = descargarParaLeer(entorno, { dominio: DOMINIO });
  if (!resultado.ok) {
    throw new Error(`Rechazado: ${resultado.motivo}`);
  }
  return resultado.valor;
}

describe('descargarParaLeer: el nombre y el icono de cada objetivo (PANT-14.1)', () => {
  it('@PANT-14.1 cada objetivo lleva el nombre y el icono con que se enseña, que son los del contenido aprobado', () => {
    const aprobado = { objetivos: [{ ...objetivo('O1'), nombre: 'Fracciones', icono: 'limites' }] };
    expect(documentoDe(aprobado).objetivos[0]).toMatchObject({ nombre: 'Fracciones', icono: 'limites' });
  });

  it('@PANT-14.1 sin nombre ni icono, el respaldo: la instrucción con «tema-general»', () => {
    expect(documentoDe({ objetivos: [objetivo('O1')] }).objetivos[0]).toMatchObject({
      nombre: 'Instrucción de O1',
      icono: 'tema-general',
    });
  });

  it('@PANT-14.1 el nombre aprobado manda sobre el de respaldo en un objetivo y no en otro', () => {
    const aprobado = { objetivos: [{ ...objetivo('O1'), nombre: 'Fracciones', icono: 'limites' }, objetivo('O2')] };
    expect(documentoDe(aprobado).objetivos.map(({ nombre }) => nombre)).toStrictEqual([
      'Fracciones',
      'Instrucción de O2',
    ]);
  });
});
