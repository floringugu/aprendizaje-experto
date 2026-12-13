// El diseño raíz: la fuente, el tema y la zona segura. Las pantallas cuelgan de `(pestanas)`.
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FUENTES_DE_INTER } from '../src/tema/tipografia.ts';
import { ProveedorDeTema, useTema } from '../src/tema/tema.tsx';

function PilaDePantallas() {
  const { modo } = useTema();
  return (
    <>
      <StatusBar style={modo === 'oscuro' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function DisenoRaiz() {
  const [fuentesListas] = useFonts(FUENTES_DE_INTER);
  if (!fuentesListas) return null;
  return (
    <SafeAreaProvider>
      <ProveedorDeTema>
        <PilaDePantallas />
      </ProveedorDeTema>
    </SafeAreaProvider>
  );
}
