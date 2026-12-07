import { aceptar, rechazar } from '../../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../../aplicacion/comun/resultado.ts';
import type { ModeloDePractica } from '../../../aplicacion/pant/pantallas.ts';
import type { PeticionDePantalla, RecursoDePantalla } from '../../render/pantalla-web.ts';

// Lo que `pant-practica.ts` necesita para el estudio de la instrucción y del ejemplo y la autoexplicación (AYUD): volver a abrir el modelo, dar
// por estudiados la instrucción y el ejemplo, escribir la autoexplicación y servir el diagrama del paso en curso. Va aparte para no alargar la pantalla.

/**
 * Vuelve a abrir el modelo de la práctica, con la misma puerta que el `GET`: el dispositivo y el dominio se comprueban
 * igual.
 */
export function abrirLaPractica(
  { aplicacion, dispositivo }: Pick<PeticionDePantalla, 'aplicacion' | 'dispositivo'>,
  dominio: string,
): Resultado<ModeloDePractica> {
  const modelo = aplicacion.abrirPantalla({ dispositivo, pantalla: 'practica', dominio });
  if (!modelo.ok) {
    return modelo;
  }
  // `abrirPantalla` devuelve el modelo de cualquier pantalla: para `practica` siempre es el de la práctica, pero el tipo no lo sabe.
  if (modelo.valor.pantalla !== 'practica') {
    return rechazar('La aplicación no devolvió el modelo de la práctica.');
  }
  return aceptar(modelo.valor);
}

/**
 * `/practica/instruccion-estudiada`: solo con el modelo en el paso `instruccion` y el `objetivo` del formulario; un
 * formulario viejo no da por estudiada la de otro. Llama a `estudiarInstruccion`, que la saca de la cola; si rechaza, no
 * hay nada más que hacer (la página enseña lo mismo).
 */
export function estudiarLaInstruccion(peticion: PeticionDePantalla, dominio: string): void {
  const modelo = abrirLaPractica(peticion, dominio);
  if (modelo.ok && modelo.valor.paso.paso === 'instruccion') {
    const { objetivo } = modelo.valor.paso.instruccion;
    if (objetivo === peticion.parametros.get('objetivo')) {
      peticion.aplicacion.estudiarInstruccion({ dominio, objetivo });
    }
  }
}

/**
 * `/practica/ejemplo-estudiado`: solo con el modelo en el paso `ejemplo` y el ejemplo del formulario. Llama a
 * `estudiarEjemplo`, que lo saca de la cola; si rechaza, no hay nada más que hacer (la página enseña lo mismo).
 */
export function estudiarElEjemplo(peticion: PeticionDePantalla, dominio: string): void {
  const modelo = abrirLaPractica(peticion, dominio);
  if (
    modelo.ok &&
    modelo.valor.paso.paso === 'ejemplo' &&
    modelo.valor.paso.ejemplo.id === peticion.parametros.get('ejemplo')
  ) {
    const { id, objetivo } = modelo.valor.paso.ejemplo;
    peticion.aplicacion.estudiarEjemplo({ dominio, objetivo, ejemplo: id });
  }
}

/**
 * `/practica/autoexplicacion`: solo con el modelo en el paso `autoexplicacion` y el `objetivo` del formulario; un formulario
 * viejo no escribe la de otro. Llama a `escribirAutoexplicacion` con el `texto` tal cual, que la saca de la cola. Da `true`
 * si el texto se rechazó (en blanco): la pantalla vuelve con su aviso. Con cualquier otra cosa da `false`, y la página
 * enseña el paso que toque.
 */
export function escribirLaAutoexplicacion(peticion: PeticionDePantalla, dominio: string): boolean {
  const modelo = abrirLaPractica(peticion, dominio);
  if (!modelo.ok || modelo.valor.paso.paso !== 'autoexplicacion') {
    return false;
  }
  const { objetivo } = modelo.valor.paso.instruccion;
  if (objetivo !== peticion.parametros.get('objetivo')) {
    return false;
  }
  const texto = peticion.parametros.get('texto') ?? '';
  return !peticion.aplicacion.escribirAutoexplicacion({ dominio, objetivo, texto }).ok;
}

/**
 * `GET /practica/diagrama?dominio=&pieza=instruccion|ejemplo`: el SVG del diagrama del paso en curso, como `image/svg+xml`.
 * Solo si el paso es del tipo que dice `pieza` y trae diagrama; si no, rechaza y el servidor da 404. */
export const diagramaDelPaso: RecursoDePantalla = (peticion) => {
  const pieza = peticion.parametros.get('pieza');
  const modelo = abrirLaPractica(peticion, peticion.parametros.get('dominio') ?? '');
  if (!modelo.ok) {
    return modelo;
  }
  const { paso } = modelo.valor;
  const diagrama =
    (paso.paso === 'instruccion' || paso.paso === 'autoexplicacion') && pieza === 'instruccion'
      ? paso.instruccion.diagrama
      : paso.paso === 'ejemplo' && pieza === 'ejemplo'
        ? paso.ejemplo.diagrama
        : undefined;
  return diagrama === undefined
    ? rechazar('Este paso de la práctica no tiene diagrama.')
    : aceptar({ tipo: 'image/svg+xml', cuerpo: diagrama });
};
