// La barra de pestañas de abajo: Hoy · Material · Ajustes (DESIGN.md, «Barra de pestañas»). Los iconos de trazo los
// pone el ticket de las pantallas; aquí, el nombre.
import { Tabs } from 'expo-router';
import { TAMANO_PEQUENO } from '../../src/tema/escala-de-texto.ts';
import { ALTO_DE_PESTANAS, BORDE, RADIO_CONTROL } from '../../src/tema/medidas.ts';
import { useTema } from '../../src/tema/tema.tsx';
import { FUENTE } from '../../src/tema/tipografia.ts';

export default function PestanasDeAbajo() {
  const { colores } = useTema();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colores.pestanaActivaTinta,
        tabBarActiveBackgroundColor: colores.pestanaActiva,
        tabBarInactiveTintColor: colores.tintaSuave,
        tabBarLabelStyle: { fontFamily: FUENTE.negrita, fontSize: TAMANO_PEQUENO },
        tabBarItemStyle: { borderRadius: RADIO_CONTROL, margin: 6, justifyContent: 'center' },
        tabBarIconStyle: { display: 'none' },
        tabBarStyle: {
          backgroundColor: colores.superficie,
          borderTopColor: colores.linea,
          borderTopWidth: BORDE,
          height: ALTO_DE_PESTANAS,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoy' }} />
      <Tabs.Screen name="material" options={{ title: 'Material' }} />
      <Tabs.Screen name="ajustes" options={{ title: 'Ajustes' }} />
    </Tabs>
  );
}
