import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { BYTES_DE_LA_CLAVE_DE_EMPAREJAMIENTO, BYTES_DEL_TOKEN_DE_DISPOSITIVO } from '../../dominio/comun/unidades.ts';
import type { Entorno } from '../comun/estado.ts';
import { aceptar, rechazar } from '../comun/resultado.ts';
import { codificarJson } from '../mate/mesa-guardada.ts';
import {
  type CasosDeEmparejamiento,
  hashDelToken,
  leerHashesDeDispositivos,
  RUTA_DE_DISPOSITIVOS,
} from './emparejamiento.ts';

const VERSION_DE_DISPOSITIVOS = 1;

/** Un valor aleatorio de `bytes` bytes, en base64url: sirve en una URL sin escapar nada. */
function aleatorioEnBase64Url(bytes: number): string {
  return randomBytes(bytes).toString('base64url');
}

/**
 * Compara dos textos en tiempo constante (PANT-1.4): `timingSafeEqual` exige la misma longitud, y los dos
 * SHA-256 la tienen siempre, aunque los textos no.
 */
function sonIguales(uno: string, otro: string): boolean {
  const hashUno = createHash('sha256').update(uno).digest();
  const hashOtro = createHash('sha256').update(otro).digest();
  return timingSafeEqual(hashUno, hashOtro);
}

/** Los casos del emparejamiento de dispositivos con el servidor (PANT-1). */
export const crearCasosDeEmparejamiento: (entorno: Entorno) => CasosDeEmparejamiento = (entorno) => {
  // La única clave viva, o `undefined` si no se ha abierto ninguna o ya se gastó (PANT-1.5).
  let claveViva: string | undefined;
  const { ficheros, direccion } = entorno.dependencias;

  return {
    abrirEmparejamiento: () => {
      claveViva = aleatorioEnBase64Url(BYTES_DE_LA_CLAVE_DE_EMPAREJAMIENTO);
      return { texto: `${direccion}/entrar?clave=${claveViva}` };
    },
    emparejar: ({ clave }) => {
      if (claveViva === undefined || !sonIguales(clave, claveViva)) {
        return rechazar('Esta clave no vale: abre otro QR en el PC');
      }
      claveViva = undefined;
      const token = aleatorioEnBase64Url(BYTES_DEL_TOKEN_DE_DISPOSITIVO);
      // Solo el hash: quien lea el fichero no puede entrar con él (PANT-1.3).
      ficheros.escribir(
        RUTA_DE_DISPOSITIVOS,
        codificarJson({
          version: VERSION_DE_DISPOSITIVOS,
          dispositivos: [...leerHashesDeDispositivos(ficheros), hashDelToken(token)],
        }),
      );
      return aceptar({ dispositivo: token });
    },
  };
};
