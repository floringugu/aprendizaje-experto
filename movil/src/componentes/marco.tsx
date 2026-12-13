// El marco de una maqueta: la pantalla con su título, la barra de pestañas de abajo (si lleva), algo fijo encima de ella
// (el aviso de «Deshacer», la banda de feedback) y la hoja que sube sobre un velo. La barra es una copia estática de la
// de `app/(pestanas)/_layout.tsx`: las maquetas viven fuera de las pestañas para entrar por su ruta.
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Pantalla } from './pantalla.tsx';
import { TAMANO_PEQUENO } from '../tema/escala-de-texto.ts';
import { ALTO_DE_PESTANAS, ANCHO_DE_COLUMNA, BORDE, RADIO_BLOQUE, RADIO_CONTROL } from '../tema/medidas.ts';
import { useTema } from '../tema/tema.tsx';
import { FUENTE } from '../tema/tipografia.ts';

export type NombreDePestana = 'Hoy' | 'Material' | 'Ajustes';
const PESTANAS: readonly NombreDePestana[] = ['Hoy', 'Material', 'Ajustes'];

function BarraDePestanas({ activa }: { readonly activa: NombreDePestana }) {
  const { colores } = useTema();
  return (
    <View style={[estilos.barra, { backgroundColor: colores.superficie, borderTopColor: colores.linea }]}>
      {PESTANAS.map((nombre) => (
        <View
          key={nombre}
          style={[estilos.pestana, { backgroundColor: nombre === activa ? colores.pestanaActiva : 'transparent' }]}
        >
          <Text
            style={{
              color: nombre === activa ? colores.pestanaActivaTinta : colores.tintaSuave,
              fontFamily: FUENTE.negrita,
              fontSize: TAMANO_PEQUENO,
            }}
          >
            {nombre}
          </Text>
        </View>
      ))}
    </View>
  );
}

interface PropiedadesDelMarco {
  readonly titulo: string;
  readonly pestana?: NombreDePestana;
  /** Lo fijo encima de la barra de pestañas, o al fondo si no hay barra. */
  readonly fijo?: ReactNode;
  /** El alto que la página deja libre bajo lo fijo, para que nada quede tapado. */
  readonly huecoFijo?: number;
  /** La hoja que sube sobre el velo. */
  readonly hoja?: ReactNode;
  readonly children?: ReactNode;
}

export function Marco({ titulo, pestana, fijo, huecoFijo = 140, hoja, children }: PropiedadesDelMarco) {
  const { colores } = useTema();
  const alto = (pestana === undefined ? 0 : ALTO_DE_PESTANAS) + (fijo === undefined ? 0 : huecoFijo);
  return (
    <View style={estilos.marco}>
      <Pantalla titulo={titulo}>
        {children}
        <View style={{ height: alto }} />
      </Pantalla>
      <View pointerEvents="box-none" style={estilos.abajo}>
        {fijo === undefined ? null : <View style={estilos.fijo}>{fijo}</View>}
        {pestana === undefined ? null : <BarraDePestanas activa={pestana} />}
      </View>
      {hoja === undefined ? null : (
        <View style={estilos.velo}>
          <View style={[estilos.hoja, { backgroundColor: colores.superficie, borderColor: colores.linea }]}>
            <View style={[estilos.asa, { backgroundColor: colores.linea }]} />
            {hoja}
          </View>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: { flex: 1 },
  abajo: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  fijo: { alignSelf: 'center', width: '100%', maxWidth: ANCHO_DE_COLUMNA },
  barra: { flexDirection: 'row', height: ALTO_DE_PESTANAS, borderTopWidth: BORDE },
  pestana: { flex: 1, margin: 6, borderRadius: RADIO_CONTROL, alignItems: 'center', justifyContent: 'center' },
  velo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  hoja: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: ANCHO_DE_COLUMNA,
    maxHeight: '85%',
    borderTopLeftRadius: RADIO_BLOQUE,
    borderTopRightRadius: RADIO_BLOQUE,
    borderWidth: BORDE,
    padding: 18,
    gap: 12,
  },
  asa: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3 },
});
