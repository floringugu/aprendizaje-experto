// Las maquetas de la sesión de práctica: cada modalidad que pinta la web (pregunta cerrada y pregunta abierta), la
// confianza, las bandas de acierto y de fallo y los estados de la corrección de una abierta (espera al PC, llega más tarde,
// la IA no pudo). La sesión no lleva barra de pestañas (DESIGN.md, «Barra de pestañas»).
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Bloque } from '../componentes/bloque.tsx';
import {
  Boton,
  BotonDeIcono,
  Campo,
  Etiqueta,
  Fila,
  Marca,
  Opcion,
  Subtitulo,
  Texto,
} from '../componentes/controles.tsx';
import { Marco } from '../componentes/marco.tsx';
import { TAMANO_DEL_CUERPO } from '../tema/escala-de-texto.ts';
import { BORDE, RADIO_BLOQUE } from '../tema/medidas.ts';
import { useTema } from '../tema/tema.tsx';
import { FUENTE } from '../tema/tipografia.ts';

const ENUNCIADO_CERRADA = '¿Qué opción cumple la regla R1?';
const ENUNCIADO_ABIERTA = 'Explica con tus palabras por qué la mitocondria tiene doble membrana.';
const RESPUESTA_ABIERTA =
  'Porque la interna forma las crestas y concentra la cadena respiratoria; la externa la separa del citosol.';

function Cabecera({ progreso }: { readonly progreso: string }) {
  return (
    <Fila>
      <BotonDeIcono nombre="Terminar la sesión" glifo="×" />
      <Etiqueta>{progreso}</Etiqueta>
    </Fila>
  );
}

function Opciones({ elegida, correcta }: { readonly elegida?: string; readonly correcta?: string }) {
  const textos = [
    'a) Si llueve, el suelo se moja',
    'b) El suelo está mojado, luego llueve',
    'c) No llueve, luego no se moja',
  ];
  return (
    <View style={{ gap: 8 }}>
      {textos.map((texto) => {
        const letra = texto.slice(0, 1);
        const estado =
          correcta === undefined
            ? letra === elegida
              ? 'elegida'
              : 'libre'
            : letra === correcta
              ? 'correcta'
              : letra === elegida
                ? 'incorrecta'
                : 'libre';
        return <Opcion key={letra} texto={texto} estado={estado} />;
      })}
    </View>
  );
}

export function PracticaCerrada() {
  return (
    <Marco titulo="Sesión de práctica">
      <Cabecera progreso="Pregunta 3 de 12" />
      <Etiqueta>Pregunta · opción múltiple</Etiqueta>
      <Subtitulo>{ENUNCIADO_CERRADA}</Subtitulo>
      <Opciones elegida="a" />
      <Boton texto="Enviar la respuesta" />
    </Marco>
  );
}

export function PracticaAbierta() {
  return (
    <Marco titulo="Sesión de práctica">
      <Cabecera progreso="Pregunta 5 de 12" />
      <Etiqueta>Pregunta · abierta</Etiqueta>
      <Subtitulo>{ENUNCIADO_ABIERTA}</Subtitulo>
      <Campo etiqueta="Tu respuesta" valor={RESPUESTA_ABIERTA} />
      <Boton texto="Enviar la respuesta" />
      <Texto suave>La IA del PC la corregirá. No cuenta como intento hasta entonces.</Texto>
    </Marco>
  );
}

/** El deslizador de confianza: vacío («Sin declarar») hasta que se toca la pista. */
function Deslizador({ valor }: { readonly valor?: number }) {
  const { colores } = useTema();
  return (
    <View style={{ gap: 8 }}>
      <Text
        style={{ color: colores.tinta, fontFamily: FUENTE.muyNegrita, fontSize: 28, fontVariant: ['tabular-nums'] }}
      >
        {valor === undefined ? 'Sin declarar' : `${valor} %`}
      </Text>
      <View style={[estilos.pista, { backgroundColor: colores.pista, borderColor: colores.pistaBorde }]}>
        {valor === undefined ? null : (
          <View
            style={[
              estilos.pulgar,
              { left: `${valor}%`, backgroundColor: colores.pistaBorde, borderColor: colores.pista },
            ]}
          />
        )}
      </View>
      <Fila>
        <View style={{ flex: 1 }}>
          <Texto suave>0 %</Texto>
        </View>
        <Texto suave>100 %</Texto>
      </Fila>
    </View>
  );
}

export function PracticaConfianza() {
  return (
    <Marco titulo="Sesión de práctica">
      <Cabecera progreso="Pregunta 3 de 12" />
      <Etiqueta>¿Qué confianza tienes?</Etiqueta>
      <Subtitulo>{ENUNCIADO_CERRADA}</Subtitulo>
      <Deslizador />
      <Boton texto="Comprobar la respuesta" desactivado />
    </Marco>
  );
}

export function PracticaConfianzaElegida() {
  return (
    <Marco titulo="Sesión de práctica">
      <Cabecera progreso="Pregunta 3 de 12" />
      <Etiqueta>¿Qué confianza tienes?</Etiqueta>
      <Subtitulo>{ENUNCIADO_CERRADA}</Subtitulo>
      <Deslizador valor={70} />
      <Boton texto="Comprobar la respuesta" />
    </Marco>
  );
}

function Banda({ acierto, children }: { readonly acierto: boolean; readonly children: ReactNode }) {
  const { colores } = useTema();
  const fondo = acierto ? colores.acierto : colores.fallo;
  const tinta = acierto ? colores.aciertoTinta : colores.falloTinta;
  return (
    <View style={[estilos.banda, { backgroundColor: fondo, borderColor: colores.linea }]}>
      <Fila>
        <View style={[estilos.circulo, { backgroundColor: tinta }]}>
          <Text style={{ color: fondo, fontFamily: FUENTE.muyNegrita, fontSize: 18 }}>{acierto ? '✓' : '×'}</Text>
        </View>
        <Text style={{ color: tinta, fontFamily: FUENTE.muyNegrita, fontSize: TAMANO_DEL_CUERPO + 2 }}>
          {acierto ? 'Tu respuesta es correcta' : 'Tu respuesta es incorrecta'}
        </Text>
      </Fila>
      {children}
    </View>
  );
}

export function PracticaAcierto() {
  return (
    <Marco
      titulo="Sesión de práctica"
      huecoFijo={250}
      fijo={
        <Banda acierto>
          <Texto>I1: si el antecedente es cierto, el consecuente se sigue.</Texto>
          <Boton texto="Pasar al siguiente ítem" />
        </Banda>
      }
    >
      <Cabecera progreso="Pregunta 3 de 12" />
      <Subtitulo>{ENUNCIADO_CERRADA}</Subtitulo>
      <Opciones elegida="a" correcta="a" />
    </Marco>
  );
}

export function PracticaFallo() {
  return (
    <Marco
      titulo="Sesión de práctica"
      huecoFijo={290}
      fijo={
        <Banda acierto={false}>
          <Texto negrita>La correcta era: a) Si llueve, el suelo se moja</Texto>
          <Texto>I1: la regla va del antecedente al consecuente, no al revés.</Texto>
          <Boton texto="Pasar al siguiente ítem" />
          <Boton texto="Ver fuente" secundario />
        </Banda>
      }
    >
      <Cabecera progreso="Pregunta 3 de 12" />
      <Subtitulo>{ENUNCIADO_CERRADA}</Subtitulo>
      <Opciones elegida="b" correcta="a" />
    </Marco>
  );
}

export function AbiertaEsperaAlPc() {
  return (
    <Marco titulo="Sesión de práctica">
      <Cabecera progreso="Pregunta 5 de 12" />
      <Bloque color="bloqueLimon">
        <Marca texto="Espera al PC" color="superficie" />
        <Subtitulo>Tu respuesta está enviada</Subtitulo>
        <Texto>El PC está apagado. La corregirá cuando se encienda y te lo diremos aquí. Sigue con la sesión.</Texto>
      </Bloque>
      <Bloque>
        <Etiqueta>Tu respuesta</Etiqueta>
        <Texto>{RESPUESTA_ABIERTA}</Texto>
      </Bloque>
      <Boton texto="Pasar a la siguiente pregunta" />
    </Marco>
  );
}

export function AbiertaCorreccionLlega() {
  return (
    <Marco titulo="Hoy" pestana="Hoy" fijo={<AvisoDeCorreccion />} huecoFijo={90}>
      <Bloque color="bloqueMenta">
        <Marca texto="Corregida" color="superficie" />
        <Subtitulo>Ya está corregida una pregunta abierta</Subtitulo>
        <Texto>Mitocondria: «{ENUNCIADO_ABIERTA}»</Texto>
        <Texto negrita>Correcta, con una pega: te faltó la membrana externa.</Texto>
        <Boton texto="Ver la corrección" />
      </Bloque>
    </Marco>
  );
}

function AvisoDeCorreccion() {
  const { colores } = useTema();
  return (
    <View style={[estilos.aviso, { backgroundColor: colores.tinta }]}>
      <Text style={{ color: colores.papel, fontFamily: FUENTE.normal, fontSize: TAMANO_DEL_CUERPO }}>
        Llegó la corrección de una pregunta de ayer. Cuenta ya.
      </Text>
    </View>
  );
}

export function AbiertaFalloDeLaIa() {
  return (
    <Marco titulo="Sesión de práctica">
      <Cabecera progreso="Pregunta 5 de 12" />
      <Bloque color="bloqueMelocoton">
        <Subtitulo>La IA no pudo corregir</Subtitulo>
        <Texto>Esta pregunta queda sin intento. Volverá en esta misma sesión.</Texto>
      </Bloque>
      <Boton texto="Seguir con la sesión" />
    </Marco>
  );
}

const estilos = StyleSheet.create({
  pista: { height: 44, borderWidth: BORDE, borderRadius: 22, justifyContent: 'center' },
  pulgar: { position: 'absolute', width: 28, height: 28, borderRadius: 14, borderWidth: 4 },
  banda: {
    borderTopLeftRadius: RADIO_BLOQUE,
    borderTopRightRadius: RADIO_BLOQUE,
    borderWidth: BORDE,
    padding: 18,
    gap: 12,
  },
  circulo: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  aviso: { margin: 12, borderRadius: 14, padding: 14 },
});
