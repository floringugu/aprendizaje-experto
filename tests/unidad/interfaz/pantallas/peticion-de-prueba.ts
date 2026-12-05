// Una petición de pantalla con la aplicación de verdad, en memoria y con un móvil ya emparejado. No es un
// fichero de tests: vitest solo recoge los *.test.ts.
import { crearAplicacion } from '../../../../src/aplicacion/comun/aplicacion.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import type { ModeloDePantalla } from '../../../../src/aplicacion/pant/pantallas.ts';
import type { PeticionDePantalla } from '../../../../src/interfaz/render/pantalla-web.ts';
import { dependenciasDePrueba } from '../../aplicacion/comun/dependencias-de-prueba.ts';
import { ficherosEnMemoria } from '../../aplicacion/comun/ficheros-en-memoria.ts';

/** Lo que recibe una pantalla del servidor: `parametros` es la consulta de un `GET` o el cuerpo de un `POST`. */
export function peticionEmparejada(parametros = ''): PeticionDePantalla {
  const { ficheros } = ficherosEnMemoria();
  const aplicacion = crearAplicacion(dependenciasDePrueba(ficheros, () => ({})));
  const clave = aplicacion.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
  const emparejado = aplicacion.emparejar({ clave });
  if (!emparejado.ok) {
    throw new Error('No se pudo emparejar el móvil de prueba');
  }
  return { aplicacion, dispositivo: emparejado.valor.dispositivo, parametros: new URLSearchParams(parametros) };
}

/** Una petición de un dispositivo que no está emparejado: la aplicación la rechaza. */
export function peticionSinEmparejar(): PeticionDePantalla {
  return { ...peticionEmparejada(), dispositivo: 'desconocido' };
}

/** La misma petición, con una aplicación cuyo `abrirPantalla` devuelve siempre `modelo`, sea de la pantalla que sea. */
export function conModelo(peticion: PeticionDePantalla, modelo: ModeloDePantalla): PeticionDePantalla {
  return { ...peticion, aplicacion: { ...peticion.aplicacion, abrirPantalla: () => aceptar(modelo) } };
}
