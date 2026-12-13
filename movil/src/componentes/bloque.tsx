// La única caja del diseño (DESIGN.md, «Bloque»): fondo `superficie` o uno de los cuatro pastel, borde fino de `linea`,
// radio 22 y 18 de relleno.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NombreDeColor } from '../tema/paletas.ts';
import { BORDE, HUECO_EN_BLOQUE, RADIO_BLOQUE, RELLENO_DE_BLOQUE } from '../tema/medidas.ts';
import { useTema } from '../tema/tema.tsx';

type ColorDeBloque = Extract<
  NombreDeColor,
  'superficie' | 'bloqueMelocoton' | 'bloqueMenta' | 'bloqueCielo' | 'bloqueLimon'
>;

interface PropiedadesDelBloque {
  readonly color?: ColorDeBloque;
  readonly children: ReactNode;
}

export function Bloque({ color = 'superficie', children }: PropiedadesDelBloque) {
  const { colores } = useTema();
  return (
    <View style={[estilos.caja, { backgroundColor: colores[color], borderColor: colores.linea }]}>{children}</View>
  );
}

const estilos = StyleSheet.create({
  caja: { borderWidth: BORDE, borderRadius: RADIO_BLOQUE, padding: RELLENO_DE_BLOQUE, gap: HUECO_EN_BLOQUE },
});
