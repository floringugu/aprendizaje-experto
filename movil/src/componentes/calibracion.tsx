// Los componentes de las pantallas de calibración (CALI-4 a CALI-6 y CALI-11): la silueta, la tarjeta de un ítem y la fila
// de la pantalla 2. Solo lo que pintan las maquetas, con datos de prueba; la lógica la ponen los tickets de las
// pantallas de verdad. El estado de una tarjeta se dice con su texto y con un glifo, nunca solo con el color.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SiluetaDeCalibracion } from '../../../src/dominio/cali/siluetas.ts';
import { TAMANO_DEL_CUERPO, TAMANO_PEQUENO } from '../tema/escala-de-texto.ts';
import { BORDE, RADIO_CONTROL } from '../tema/medidas.ts';
import { useTema } from '../tema/tema.tsx';
import { FUENTE } from '../tema/tipografia.ts';
import { Etiqueta, Subtitulo, Texto } from './controles.tsx';

const ALTO_DE_LA_SILUETA = 40;
const ALTO_TACTIL = 44;

/** Una silueta (CALI-4): el contorno discontinuo es la confianza media y el relleno, el acierto sin ayuda. */
export function Silueta({ silueta }: { readonly silueta: SiluetaDeCalibracion }) {
  const { colores } = useTema();
  const { dibujo } = silueta;
  return (
    <View style={{ gap: 8 }}>
      <Subtitulo>{silueta.titulo}</Subtitulo>
      {dibujo === undefined ? (
        <Texto>{silueta.texto}</Texto>
      ) : (
        <>
          <View
            accessibilityLabel={`Contorno, confianza media del ${dibujo.contorno} %. Relleno, acierto del ${dibujo.relleno} %.`}
            style={[estilos.pista, { backgroundColor: colores.pista, borderColor: colores.linea }]}
          >
            <View
              style={[
                estilos.relleno,
                { width: `${dibujo.relleno}%`, backgroundColor: colores.acierto, borderColor: colores.acierto },
              ]}
            />
            <View style={[estilos.contorno, { width: `${dibujo.contorno}%`, borderColor: colores.tinta }]} />
          </View>
          <Leyenda color="tinta" discontinuo texto={`Confianza media ${dibujo.contorno} %`} />
          <Leyenda color="acierto" texto={`Acierto ${dibujo.relleno} %, ${dibujo.frecuencia}`} />
          <Texto negrita>{dibujo.frase}</Texto>
        </>
      )}
    </View>
  );
}

function Leyenda({
  color,
  texto,
  discontinuo = false,
}: {
  readonly color: 'tinta' | 'acierto';
  readonly texto: string;
  readonly discontinuo?: boolean;
}) {
  const { colores } = useTema();
  return (
    <View style={estilos.leyenda}>
      <View
        style={[
          estilos.muestra,
          discontinuo
            ? { borderColor: colores[color], borderStyle: 'dashed', backgroundColor: 'transparent' }
            : { borderColor: colores[color], backgroundColor: colores[color] },
        ]}
      />
      <Text style={{ color: colores.tinta, fontFamily: FUENTE.normal, fontSize: TAMANO_PEQUENO }}>{texto}</Text>
    </View>
  );
}

export type EstadoDeLaTarjetaMaqueta = 'sigue_en_pie' | 'acertada' | 'fallada_en_la_prueba';

const TEXTO_DE_LA_TARJETA: Readonly<Record<EstadoDeLaTarjetaMaqueta, string>> = {
  sigue_en_pie: 'sigue en pie',
  acertada: 'acertada',
  fallada_en_la_prueba: 'fallada en la prueba',
};

/** Una tarjeta de la pantalla 2 (CALI-5): el ítem y su estado, con el color y el glifo del estado. Se puede abrir. */
export function Tarjeta({ item, estado }: { readonly item: string; readonly estado: EstadoDeLaTarjetaMaqueta }) {
  const { colores } = useTema();
  const enPie = estado !== 'fallada_en_la_prueba';
  return (
    <Pressable
      accessibilityLabel={`${item}, ${TEXTO_DE_LA_TARJETA[estado]}. Abrir la tarjeta.`}
      accessibilityRole="button"
      style={[
        estilos.tarjeta,
        { backgroundColor: enPie ? colores.bloqueMenta : colores.bloqueMelocoton, borderColor: colores.linea },
      ]}
    >
      <Text
        style={{
          width: 16,
          textAlign: 'center',
          color: colores.tinta,
          fontFamily: FUENTE.muyNegrita,
          fontSize: TAMANO_DEL_CUERPO,
        }}
      >
        {enPie ? '✓' : '×'}
      </Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colores.tinta, fontFamily: FUENTE.negrita, fontSize: TAMANO_PEQUENO }}>{item}</Text>
        <Text style={{ color: colores.tinta, fontFamily: FUENTE.normal, fontSize: 13 }}>
          {TEXTO_DE_LA_TARJETA[estado]}
        </Text>
      </View>
    </Pressable>
  );
}

/** Las tarjetas de la pantalla 2, de dos en dos. */
export function RejillaDeTarjetas({
  tarjetas,
}: {
  readonly tarjetas: readonly { readonly item: string; readonly estado: EstadoDeLaTarjetaMaqueta }[];
}) {
  return (
    <View style={estilos.rejilla}>
      {tarjetas.map((tarjeta) => (
        <View key={tarjeta.item} style={estilos.celda}>
          <Tarjeta item={tarjeta.item} estado={tarjeta.estado} />
        </View>
      ))}
    </View>
  );
}

/** Una tarjeta pequeña de una pila del resultado (CALI-11.1): el ítem y el glifo, de a cinco por fila. */
export function FichaDeItem({ item, acertada }: { readonly item: string; readonly acertada: boolean }) {
  const { colores } = useTema();
  return (
    <Pressable
      accessibilityLabel={`${item}, ${acertada ? 'acertada' : 'fallada en la prueba'}. Abrir la tarjeta.`}
      accessibilityRole="button"
      style={[
        estilos.ficha,
        { backgroundColor: acertada ? colores.bloqueMenta : colores.bloqueMelocoton, borderColor: colores.linea },
      ]}
    >
      <Text style={{ color: colores.tinta, fontFamily: FUENTE.muyNegrita, fontSize: TAMANO_PEQUENO }}>
        {acertada ? '✓' : '×'}
      </Text>
      <Text style={{ color: colores.tinta, fontFamily: FUENTE.normal, fontSize: 13 }}>{item}</Text>
    </Pressable>
  );
}

/** Una pila del resultado: sus fichas, de a cinco por fila, bajo su título. */
export function PilaDeFichas({
  titulo,
  fichas,
}: {
  readonly titulo: string;
  readonly fichas: readonly { readonly item: string; readonly acertada: boolean }[];
}) {
  return (
    <View style={{ gap: 8 }}>
      <Etiqueta>{`Tarjetas de ${titulo}`}</Etiqueta>
      <View style={estilos.fichas}>
        {fichas.map((ficha) => (
          <View key={ficha.item} style={estilos.celdaDeFicha}>
            <FichaDeItem item={ficha.item} acertada={ficha.acertada} />
          </View>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  pista: { height: ALTO_DE_LA_SILUETA, borderWidth: BORDE, borderRadius: RADIO_CONTROL, overflow: 'hidden' },
  relleno: { position: 'absolute', left: 0, top: 0, bottom: 0, borderWidth: BORDE },
  contorno: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: RADIO_CONTROL,
  },
  leyenda: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  muestra: { width: 22, height: 14, borderWidth: 2, borderRadius: 4 },
  tarjeta: {
    minHeight: ALTO_TACTIL + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: BORDE,
    borderRadius: RADIO_CONTROL,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  celda: { width: '48%', flexGrow: 1 },
  ficha: {
    minHeight: ALTO_TACTIL,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDE,
    borderRadius: RADIO_CONTROL,
  },
  fichas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  celdaDeFicha: { width: '18%', flexGrow: 1 },
});
