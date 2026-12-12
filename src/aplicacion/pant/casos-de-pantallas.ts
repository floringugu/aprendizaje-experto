import type { Entorno } from '../comun/estado.ts';
import { dominioValido } from '../comun/dominio-valido.ts';
import type { Ficheros } from '../comun/puertos.ts';
import { aceptar, rechazar, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import { leerMesa } from '../mate/mesa-guardada.ts';
import { pendientesDelBorrador, type Pendiente } from '../mate/mesa.ts';
import { TEXTO_DEL_AVISO } from './aviso.ts';
import { dispositivoEmparejado } from './emparejamiento.ts';
import { diagramaDeLaPieza, fichasDelBorrador, type FichaDePieza } from './fichas-del-borrador.ts';
import { modeloDeHoy } from './pantalla-hoy.ts';
import { modeloDePractica } from './pantalla-practica.ts';
import { modeloDeProgreso } from './pantalla-progreso.ts';
import type { CasosDePantallas, ModeloDeProgreso, OrigenDeLaPeticion } from './pantallas.ts';
import { leerPreferencias } from './preferencias.ts';
import { selectorDeTema, temaElegido } from './selector-de-tema.ts';
import { tarjetaDeRangos } from './tarjeta-de-rangos.ts';
import { leerTemasGuardados } from './temas-guardados.ts';

/**
 * Las fichas del borrador de un dominio. Primero se valida el dominio, que va dentro de una ruta, y después se lee la
 * mesa con los mismos rechazos que la revisión de MATE (`leerMesa`).
 */
function fichasDeUnDominio(ficheros: Ficheros, dominio: string): Resultado<readonly FichaDePieza[]> {
  const valido = dominioValido(dominio);
  if (!valido.ok) {
    return valido;
  }
  const lectura = leerMesa(ficheros, valido.valor);
  return lectura.ok ? aceptar(fichasDelBorrador(lectura.valor.mesa.borrador)) : lectura;
}

/** El SVG del diagrama de una pieza del borrador; rechaza si la pieza no existe o si existe sin diagrama. */
function diagramaDeUnaPieza(ficheros: Ficheros, dominio: string, pieza: string): Resultado<string> {
  const valido = dominioValido(dominio);
  if (!valido.ok) {
    return valido;
  }
  const lectura = leerMesa(ficheros, valido.valor);
  if (!lectura.ok) {
    return lectura;
  }
  const { borrador } = lectura.valor.mesa;
  // Las fichas distinguen una pieza que no existe de una que existe sin diagrama: `diagramaDeLaPieza` da `undefined` en las dos.
  if (!fichasDelBorrador(borrador).some(({ id }) => id === pieza)) {
    return rechazarPorCausa(
      'pieza_no_encontrada',
      `No hay ninguna pieza pendiente «${pieza}» en el borrador de «${dominio}».`,
    );
  }
  const diagrama = diagramaDeLaPieza(borrador, pieza);
  return diagrama !== undefined
    ? aceptar(diagrama)
    : rechazarPorCausa('sin_diagrama', `La pieza «${pieza}» no trae diagrama.`);
}

/** La pieza pendiente con ese id (`pendientesDelBorrador`); mismos rechazos que `diagramaDeUnaPieza` menos `sin_diagrama`. */
function piezaDeUnDominio(ficheros: Ficheros, dominio: string, pieza: string): Resultado<Pendiente> {
  const valido = dominioValido(dominio);
  if (!valido.ok) {
    return valido;
  }
  const lectura = leerMesa(ficheros, valido.valor);
  if (!lectura.ok) {
    return lectura;
  }
  const encontrada = pendientesDelBorrador(lectura.valor.mesa.borrador).find(({ pieza: { id } }) => id === pieza);
  return encontrada === undefined
    ? rechazarPorCausa(
        'pieza_no_encontrada',
        `No hay ninguna pieza pendiente «${pieza}» en el borrador de «${dominio}».`,
      )
    : aceptar(encontrada);
}

/**
 * Si la petición puede ver las pantallas. Provisional (`pant-impl-sin-emparejamiento` lo quita): el propio PC entra sin
 * clave (PANT-1.1); lo demás sigue como hasta ahora, con un dispositivo emparejado. Un dispositivo que no es el propio PC
 * (`desde` `otro_dispositivo`) aún no tiene su rechazo propio (PANT-1.2): se rechaza como el que no está emparejado.
 */
function puedeVerLasPantallas(
  ficheros: Ficheros,
  peticion: { readonly desde?: OrigenDeLaPeticion | undefined; readonly dispositivo?: string | undefined },
): boolean {
  return peticion.desde === 'propio_pc' || dispositivoEmparejado(ficheros, peticion.dispositivo);
}

/** El rechazo de quien no tiene un dispositivo emparejado (PANT-1.2): la pantalla lo reconoce por su `causa`. */
function rechazoSinEmparejar() {
  return rechazarPorCausa('sin_emparejar', 'Este dispositivo no está emparejado: abre el QR en el PC');
}

/**
 * «Progreso» de un dominio (PANT-11): el dominio es obligatorio, como en la Sesión de práctica, y se valida con `dominioValido`
 * antes de leer nada, porque va dentro de una ruta.
 */
function progresoDeUnDominio(entorno: Entorno, dominio: string | undefined): Resultado<ModeloDeProgreso> {
  if (dominio === undefined) {
    return rechazar('Falta el dominio de «Progreso».');
  }
  const valido = dominioValido(dominio);
  return valido.ok ? modeloDeProgreso(entorno, valido.valor) : valido;
}

/** Los casos de las pantallas (PANT-1.2): sin dispositivo emparejado no se ve nada. */
export const crearCasosDePantallas: (entorno: Entorno) => CasosDePantallas = (entorno) => {
  const { ficheros } = entorno.dependencias;

  return {
    abrirPantalla: ({ desde, dispositivo, pantalla, dominio }) => {
      if (!puedeVerLasPantallas(ficheros, { desde, dispositivo })) {
        return rechazoSinEmparejar();
      }
      if (pantalla === 'hoy') {
        return aceptar(modeloDeHoy(entorno));
      }
      if (pantalla === 'ajustes') {
        const temas = leerTemasGuardados(ficheros);
        return aceptar({
          pantalla,
          preferencias: leerPreferencias(ficheros),
          tema: temaElegido(temas),
          selectorDeTema: selectorDeTema(temas),
          // Siempre el texto, y sin tocar el aviso de Hoy: abrir Ajustes primero no lo gasta (PANT-9.5, PANT-9.6).
          queEsEstaAplicacion: TEXTO_DEL_AVISO,
        });
      }
      // Las pantallas de un dominio, `progreso` y `practica`, sin él no tienen nada que enseñar.
      if (pantalla === 'progreso') {
        return progresoDeUnDominio(entorno, dominio);
      }
      // `practica` es de un dominio: sin él no hay nada que presentar.
      return dominio === undefined
        ? rechazar('Falta el dominio de la Sesión de práctica.')
        : modeloDePractica(entorno, dominio);
    },
    // El «?» de «Progreso» (PANT-12.6): el texto de ahora, haya visto ya la tarjeta la persona o no. No la da por vista.
    tarjetaDeRangos: (peticion) =>
      puedeVerLasPantallas(ficheros, peticion) ? aceptar(tarjetaDeRangos(entorno)) : rechazoSinEmparejar(),
    fichasDelBorrador: ({ dominio }) => fichasDeUnDominio(ficheros, dominio),
    diagramaDeLaPieza: ({ dominio, pieza }) => diagramaDeUnaPieza(ficheros, dominio, pieza),
    piezaDelBorrador: ({ dominio, pieza }) => piezaDeUnDominio(ficheros, dominio, pieza),
  };
};
