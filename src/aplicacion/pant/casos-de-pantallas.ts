import type { Entorno } from '../comun/estado.ts';
import { aceptar, rechazarPorCausa } from '../comun/resultado.ts';
import { dispositivoEmparejado } from './emparejamiento.ts';
import type { CasosDePantallas } from './pantallas.ts';
import { leerPreferencias } from './preferencias.ts';

/** Los casos de las pantallas (PANT-1.2): sin dispositivo emparejado no se ve nada. */
export const crearCasosDePantallas: (entorno: Entorno) => CasosDePantallas = (entorno) => {
  const { ficheros } = entorno.dependencias;

  return {
    abrirPantalla: ({ dispositivo, pantalla }) => {
      if (!dispositivoEmparejado(ficheros, dispositivo)) {
        return rechazarPorCausa('sin_emparejar', 'Este dispositivo no está emparejado: abre el QR en el PC');
      }
      // Los datos de `hoy` y `practica` son de otro ticket: de momento solo dicen qué pantalla es.
      return pantalla === 'ajustes'
        ? aceptar({ pantalla, preferencias: leerPreferencias(ficheros) })
        : aceptar({ pantalla });
    },
  };
};
