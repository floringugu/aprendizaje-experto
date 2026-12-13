// La base de toda pantalla: fondo de papel, columna del ancho de un móvil centrada (en el PC se ve igual que en el
// teléfono, DESIGN.md, «Maquetación») y el título `h1`.
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FUENTE } from '../tema/tipografia.ts';
import { ANCHO_DE_COLUMNA, HUECO_ENTRE_BLOQUES, RESPIRO_DE_PANTALLA, margen } from '../tema/medidas.ts';
import { INTERLINEADO_DEL_TITULO, tamanoDelTitulo, TRACKING_DEL_TITULO } from '../tema/escala-de-texto.ts';
import { useTema } from '../tema/tema.tsx';

interface PropiedadesDePantalla {
  readonly titulo: string;
  readonly children?: ReactNode;
}

export function Pantalla({ titulo, children }: PropiedadesDePantalla) {
  const { colores } = useTema();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const tamano = tamanoDelTitulo(width);
  return (
    <View style={[estilos.fondo, { backgroundColor: colores.papel }]}>
      <ScrollView
        contentContainerStyle={[
          estilos.columna,
          { paddingHorizontal: margen(width), paddingTop: top + RESPIRO_DE_PANTALLA },
        ]}
      >
        <Text
          accessibilityRole="header"
          style={{
            color: colores.tinta,
            fontFamily: FUENTE.muyNegrita,
            fontSize: tamano,
            letterSpacing: tamano * TRACKING_DEL_TITULO,
            lineHeight: tamano * INTERLINEADO_DEL_TITULO,
          }}
        >
          {titulo}
        </Text>
        {children}
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1 },
  columna: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: ANCHO_DE_COLUMNA,
    gap: HUECO_ENTRE_BLOQUES,
    paddingBottom: RESPIRO_DE_PANTALLA,
  },
});
