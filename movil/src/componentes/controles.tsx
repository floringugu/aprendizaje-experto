// Los controles de las maquetas (DESIGN.md, «Componentes»): botón, marca, etiqueta, fila, campo, interruptor, control
// segmentado, opción de respuesta y barra de aviso. Solo lo que pintan las maquetas; la lógica la ponen los tickets de
// las pantallas de verdad.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { INTERLINEADO_DEL_CUERPO, TAMANO_DEL_CUERPO, TAMANO_PEQUENO } from '../tema/escala-de-texto.ts';
import { BORDE, RADIO_CONTROL } from '../tema/medidas.ts';
import type { NombreDeColor } from '../tema/paletas.ts';
import { useTema } from '../tema/tema.tsx';
import { FUENTE } from '../tema/tipografia.ts';

const ALTO_DE_BOTON = 52;
const ALTO_TACTIL = 44;

export function Etiqueta({ children }: { readonly children: ReactNode }) {
  const { colores } = useTema();
  return (
    <Text style={{ color: colores.tintaSuave, fontFamily: FUENTE.negrita, fontSize: TAMANO_PEQUENO }}>{children}</Text>
  );
}

export function Subtitulo({ children }: { readonly children: ReactNode }) {
  const { colores } = useTema();
  return (
    <Text style={{ color: colores.tinta, fontFamily: FUENTE.muyNegrita, fontSize: 20, lineHeight: 26 }}>
      {children}
    </Text>
  );
}

interface PropiedadesDelTexto {
  readonly children: ReactNode;
  readonly suave?: boolean;
  readonly negrita?: boolean;
}

export function Texto({ children, suave = false, negrita = false }: PropiedadesDelTexto) {
  const { colores } = useTema();
  return (
    <Text
      style={{
        color: suave ? colores.tintaSuave : colores.tinta,
        fontFamily: negrita ? FUENTE.negrita : FUENTE.normal,
        fontSize: TAMANO_DEL_CUERPO,
        lineHeight: TAMANO_DEL_CUERPO * INTERLINEADO_DEL_CUERPO,
      }}
    >
      {children}
    </Text>
  );
}

interface PropiedadesDelBoton {
  readonly texto: string;
  readonly secundario?: boolean;
  readonly desactivado?: boolean;
}

/** Un par y nada más: el principal y el secundario. El desactivado lleva borde de rayas y `tintaSuave`. */
export function Boton({ texto, secundario = false, desactivado = false }: PropiedadesDelBoton) {
  const { colores } = useTema();
  const principal = !secundario && !desactivado;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: desactivado }}
      style={[
        estilos.boton,
        {
          backgroundColor: principal ? colores.boton : 'transparent',
          borderColor: principal ? colores.boton : desactivado ? colores.tintaSuave : colores.linea,
          borderStyle: desactivado ? 'dashed' : 'solid',
        },
      ]}
    >
      <Text
        style={{
          color: principal ? colores.botonTexto : desactivado ? colores.tintaSuave : colores.tinta,
          fontFamily: FUENTE.negrita,
          fontSize: TAMANO_DEL_CUERPO,
        }}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

/** El botón de icono: redondo, de 44 × 44, con nombre. El glifo es texto, hasta que los iconos de trazo lleguen. */
export function BotonDeIcono({ nombre, glifo }: { readonly nombre: string; readonly glifo: string }) {
  const { colores } = useTema();
  return (
    <Pressable
      accessibilityLabel={nombre}
      accessibilityRole="button"
      style={[estilos.redondo, { borderColor: colores.linea, backgroundColor: colores.superficie }]}
    >
      <Text style={{ color: colores.tinta, fontFamily: FUENTE.negrita, fontSize: 20 }}>{glifo}</Text>
    </Pressable>
  );
}

type ColorDeMarca = Extract<
  NombreDeColor,
  'bloqueMelocoton' | 'bloqueMenta' | 'bloqueCielo' | 'bloqueLimon' | 'superficie'
>;

/** La marca: una pastilla que dice un estado («Dominado», «Espera al PC»). */
export function Marca({ texto, color = 'bloqueCielo' }: { readonly texto: string; readonly color?: ColorDeMarca }) {
  const { colores } = useTema();
  return (
    <View style={[estilos.marca, { backgroundColor: colores[color], borderColor: colores.linea }]}>
      <Text style={{ color: colores.tinta, fontFamily: FUENTE.negrita, fontSize: 13 }}>{texto}</Text>
    </View>
  );
}

export function Fila({ children }: { readonly children: ReactNode }) {
  return <View style={estilos.fila}>{children}</View>;
}

/** Un campo de 52 de alto con su etiqueta siempre a la vista. */
export function Campo({
  etiqueta,
  valor,
  error,
}: {
  readonly etiqueta: string;
  readonly valor: string;
  readonly error?: string;
}) {
  const { colores } = useTema();
  return (
    <View style={{ gap: 6 }}>
      <Etiqueta>{etiqueta}</Etiqueta>
      <View
        style={[
          estilos.campo,
          { backgroundColor: colores.superficie, borderColor: error === undefined ? colores.linea : colores.error },
        ]}
      >
        <Text style={{ color: colores.tinta, fontFamily: FUENTE.normal, fontSize: TAMANO_DEL_CUERPO }}>{valor}</Text>
      </View>
      {error === undefined ? null : (
        <Text style={{ color: colores.error, fontFamily: FUENTE.negrita, fontSize: TAMANO_PEQUENO }}>{error}</Text>
      )}
    </View>
  );
}

/** El interruptor: 60 × 36 dentro de una fila de 44. */
export function Interruptor({ encendido }: { readonly encendido: boolean }) {
  const { colores } = useTema();
  return (
    <View
      accessibilityRole="switch"
      accessibilityState={{ checked: encendido }}
      style={[
        estilos.interruptor,
        {
          backgroundColor: encendido ? colores.boton : colores.pista,
          borderColor: encendido ? colores.boton : colores.pistaBorde,
          alignItems: encendido ? 'flex-end' : 'flex-start',
        },
      ]}
    >
      <View style={[estilos.pulgar, { backgroundColor: encendido ? colores.botonTexto : colores.pistaBorde }]} />
    </View>
  );
}

export function FilaConInterruptor({ texto, encendido }: { readonly texto: string; readonly encendido: boolean }) {
  return (
    <View style={[estilos.fila, { justifyContent: 'space-between', minHeight: ALTO_TACTIL }]}>
      <View style={{ flex: 1 }}>
        <Texto>{texto}</Texto>
      </View>
      <Interruptor encendido={encendido} />
    </View>
  );
}

/** El control segmentado: segmentos de 44, el elegido con los colores del botón. */
export function Segmentado({ opciones, elegida }: { readonly opciones: readonly string[]; readonly elegida: string }) {
  const { colores } = useTema();
  return (
    <View style={estilos.fila}>
      {opciones.map((opcion) => {
        const activa = opcion === elegida;
        return (
          <View
            key={opcion}
            style={[
              estilos.segmento,
              {
                backgroundColor: activa ? colores.boton : 'transparent',
                borderColor: activa ? colores.boton : colores.linea,
              },
            ]}
          >
            <Text
              style={{
                color: activa ? colores.botonTexto : colores.tinta,
                fontFamily: FUENTE.negrita,
                fontSize: TAMANO_PEQUENO,
              }}
            >
              {opcion}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export type EstadoDeOpcion = 'libre' | 'elegida' | 'correcta' | 'incorrecta';

/** Una opción de respuesta; la correcta va en verde y la elegida que falló, en coral. */
export function Opcion({ texto, estado = 'libre' }: { readonly texto: string; readonly estado?: EstadoDeOpcion }) {
  const { colores } = useTema();
  const fondo =
    estado === 'correcta'
      ? colores.acierto
      : estado === 'incorrecta'
        ? colores.fallo
        : estado === 'elegida'
          ? colores.elegida
          : colores.superficie;
  const tinta =
    estado === 'correcta'
      ? colores.aciertoTinta
      : estado === 'incorrecta'
        ? colores.falloTinta
        : estado === 'elegida'
          ? colores.elegidaTinta
          : colores.tinta;
  return (
    <View style={[estilos.opcion, { backgroundColor: fondo, borderColor: colores.linea }]}>
      <View
        style={[
          estilos.marcaDeOpcion,
          { borderColor: tinta, backgroundColor: estado === 'libre' ? 'transparent' : tinta },
        ]}
      />
      <Text
        style={{
          flex: 1,
          color: tinta,
          fontFamily: estado === 'libre' ? FUENTE.normal : FUENTE.negrita,
          fontSize: TAMANO_DEL_CUERPO,
        }}
      >
        {texto}
      </Text>
    </View>
  );
}

/** El aviso oscuro de «Deshacer», fijo encima de la barra de pestañas. */
export function BarraDeAviso({ texto, accion }: { readonly texto: string; readonly accion: string }) {
  const { colores } = useTema();
  return (
    <View style={[estilos.aviso, { backgroundColor: colores.tinta }]}>
      <Text style={{ flex: 1, color: colores.papel, fontFamily: FUENTE.normal, fontSize: TAMANO_DEL_CUERPO }}>
        {texto}
      </Text>
      <Text style={{ color: colores.papel, fontFamily: FUENTE.muyNegrita, fontSize: TAMANO_DEL_CUERPO }}>{accion}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  boton: {
    minHeight: ALTO_DE_BOTON,
    borderRadius: RADIO_CONTROL,
    borderWidth: BORDE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  redondo: {
    width: ALTO_TACTIL,
    height: ALTO_TACTIL,
    borderRadius: ALTO_TACTIL / 2,
    borderWidth: BORDE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marca: { alignSelf: 'flex-start', borderWidth: BORDE, borderRadius: 13, paddingHorizontal: 10, paddingVertical: 3 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  campo: {
    height: 52,
    borderWidth: BORDE,
    borderRadius: RADIO_CONTROL,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  interruptor: { width: 60, height: 36, borderRadius: 18, borderWidth: BORDE, padding: 3, justifyContent: 'center' },
  pulgar: { width: 26, height: 26, borderRadius: 13 },
  segmento: {
    flex: 1,
    height: ALTO_TACTIL,
    borderWidth: BORDE,
    borderRadius: RADIO_CONTROL,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    borderWidth: BORDE,
    borderRadius: RADIO_CONTROL,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  marcaDeOpcion: { width: 20, height: 20, borderRadius: 10, borderWidth: BORDE },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: RADIO_CONTROL, padding: 14, margin: 12 },
});
