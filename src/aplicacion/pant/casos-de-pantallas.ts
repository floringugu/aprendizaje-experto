import type { Entorno } from '../comun/estado.ts';
import { aceptar, rechazar, rechazarPorCausa } from '../comun/resultado.ts';
import { dispositivoEmparejado } from './emparejamiento.ts';
import { modeloDeHoy } from './pantalla-hoy.ts';
import { modeloDePractica } from './pantalla-practica.ts';
import type { CasosDePantallas } from './pantallas.ts';
import { leerPreferencias } from './preferencias.ts';

/** Los casos de las pantallas (PANT-1.2): sin dispositivo emparejado no se ve nada. */
export const crearCasosDePantallas: (entorno: Entorno) => CasosDePantallas = (entorno) => {
  const { ficheros } = entorno.dependencias;

  return {
    abrirPantalla: ({ dispositivo, pantalla, dominio }) => {
      if (!dispositivoEmparejado(ficheros, dispositivo)) {
        return rechazarPorCausa('sin_emparejar', 'Este dispositivo no está emparejado: abre el QR en el PC');
      }
      if (pantalla === 'hoy') {
        return aceptar(modeloDeHoy(entorno));
      }
      if (pantalla === 'ajustes') {
        return aceptar({ pantalla, preferencias: leerPreferencias(ficheros) });
      }
      // `practica` es de un dominio: sin él no hay nada que presentar.
      return dominio === undefined
        ? rechazar('Falta el dominio de la Sesión de práctica.')
        : modeloDePractica(entorno, dominio);
    },
  };
};
