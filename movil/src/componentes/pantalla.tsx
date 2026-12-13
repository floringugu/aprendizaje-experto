// La base de toda pantalla: fondo de papel, columna del ancho de un móvil centrada (en el PC se ve igual que en el
// teléfono, DESIGN.md, «Maquetación») y el título `h1`.
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FUENTE } from '../tema/tipografia.ts';
import { ANCHO_DE_COLUMNA, escalaDeTexto, margen } from '../tema/medidas.ts';
import { useTema } from '../tema/tema.tsx';

interface PropiedadesDePantalla {
  readonly titulo: string;
  readonly children?: ReactNode;
}

export function Pantalla({ titulo, children }: PropiedadesDePantalla) {
  const { colores } = useTema();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return (
    <View style={[estilos.fondo, { backgroundColor: colores.papel }]}>
      <ScrollView
        contentContainerStyle={[
          estilos.columna,
          { paddingHorizontal: margen(Math.min(width, ANCHO_DE_COLUMNA)), paddingTop: top + 24 },
        ]}
      >
        <Text
          accessibilityRole="header"
          style={{
            color: colores.tinta,
            fontFamily: FUENTE.muyNegrita,
            fontSize: escalaDeTexto(width).h1,
            letterSpacing: -0.64,
            lineHeight: escalaDeTexto(width).h1 * 1.15,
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
  columna: { alignSelf: 'center', width: '100%', maxWidth: ANCHO_DE_COLUMNA, gap: 16, paddingBottom: 24 },
});
