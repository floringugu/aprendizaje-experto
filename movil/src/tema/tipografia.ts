// Inter, la fuente de la web. En el móvil cada peso es su propio fichero (`@expo-google-fonts/inter`), no la variable
// `InterVariable.woff2`, y sin las variantes `cv11` ni `ss03`. Los pesos de la web que caen entre dos (650, 750) usan el
// más cercano que hay; solo se cargan los que usa la app.
import { Inter_400Regular, Inter_700Bold, Inter_800ExtraBold } from '@expo-google-fonts/inter';

/** Los ficheros que carga `useFonts` en el diseño raíz. */
export const FUENTES_DE_INTER = { Inter_400Regular, Inter_700Bold, Inter_800ExtraBold };

export const FUENTE = {
  normal: 'Inter_400Regular',
  negrita: 'Inter_700Bold',
  muyNegrita: 'Inter_800ExtraBold',
} as const satisfies Record<string, keyof typeof FUENTES_DE_INTER>;
