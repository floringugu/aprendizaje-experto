// Las maquetas del paso 2 del bucle semanal, la calibración (CALI-6): una pantalla por bucle, o las siluetas (CALI-4) o las
// tarjetas de la prueba de retención (CALI-5), con la tarjeta abierta. Datos de prueba con la forma de los de verdad
// (`SiluetaDeCalibracion` y `TarjetasDeRetencion`). Los textos son plantillas rellenas con los datos: hablan de los ítems,
// no de la persona, y ninguno dice cómo estudiar (CALI-6.2 a CALI-6.4).
import type { SiluetaDeCalibracion } from '../../../src/dominio/cali/siluetas.ts';
import type { TarjetasDeRetencion } from '../../../src/dominio/cali/tarjetas.ts';
import { Bloque } from '../componentes/bloque.tsx';
import { RejillaDeTarjetas, Silueta } from '../componentes/calibracion.tsx';
import { Boton, Etiqueta, Subtitulo, Texto } from '../componentes/controles.tsx';
import { Marco } from '../componentes/marco.tsx';

const SILUETAS: readonly SiluetaDeCalibracion[] = [
  {
    objetivo: 'Mitocondria',
    grupo: 'practicados',
    dibujo: {
      contorno: 80,
      relleno: 50,
      frecuencia: '5 de 10',
      forma: 'contorno_sobresale',
      frase: 'La confianza supera al acierto en 30 puntos',
    },
    titulo: 'Mitocondria, ítems practicados',
    texto: 'La confianza supera al acierto en 30 puntos',
  },
  {
    objetivo: 'Mitocondria',
    grupo: 'reservados',
    dibujo: {
      contorno: 50,
      relleno: 83,
      frecuencia: '5 de 6',
      forma: 'relleno_sobresale',
      frase: 'El acierto supera a la confianza en 33 puntos',
    },
    titulo: 'Mitocondria, casos nuevos',
    texto: 'El acierto supera a la confianza en 33 puntos',
  },
  {
    objetivo: 'Reglas',
    grupo: 'practicados',
    dibujo: {
      contorno: 60,
      relleno: 60,
      frecuencia: '6 de 10',
      forma: 'ajustada',
      frase: 'Confianza y acierto coinciden',
    },
    titulo: 'Reglas, ítems practicados',
    texto: 'Confianza y acierto coinciden',
  },
  {
    objetivo: 'Sociedades',
    grupo: 'practicados',
    titulo: 'Sociedades, ítems practicados',
    texto: 'Aún no hay datos suficientes: 4 de 5 ítems',
  },
];

const TARJETAS: TarjetasDeRetencion = {
  objetivo: 'Mitocondria',
  recuento: 'Siguen en pie 6 de 12',
  tarjetas: [
    { item: 'I1', estado: 'sigue_en_pie', confianza: 90 },
    { item: 'I2', estado: 'fallada_en_la_prueba', confianza: 85 },
    { item: 'I3', estado: 'sigue_en_pie', confianza: 80 },
    { item: 'I4', estado: 'sigue_en_pie', confianza: 95 },
    { item: 'I5', estado: 'fallada_en_la_prueba', confianza: 80 },
    { item: 'I6', estado: 'fallada_en_la_prueba', confianza: 90 },
    { item: 'I7', estado: 'sigue_en_pie', confianza: 85 },
    { item: 'I8', estado: 'fallada_en_la_prueba', confianza: 100 },
    { item: 'I9', estado: 'sigue_en_pie', confianza: 80 },
    { item: 'I10', estado: 'fallada_en_la_prueba', confianza: 90 },
    { item: 'I11', estado: 'sigue_en_pie', confianza: 95 },
    { item: 'I12', estado: 'fallada_en_la_prueba', confianza: 85 },
  ],
};

function PieDelPaso() {
  return (
    <>
      <Boton texto="Seguir con el paso 3" />
      <Boton texto="Dejar la revisión para más tarde" secundario />
    </>
  );
}

/** Pantalla 1: una silueta por objetivo y grupo de ítems, y el aviso cuando faltan ítems (CALI-4, CALI-4.5). */
export function CalibracionSiluetas() {
  return (
    <Marco titulo="Revisión semanal" pestana="Hoy">
      <Etiqueta>Paso 2 de 3 · Calibración</Etiqueta>
      <Texto>
        Contorno discontinuo: confianza media. Relleno: acierto sin ayuda. Cuenta el último intento de cada ítem.
      </Texto>
      {SILUETAS.map((silueta) => (
        <Bloque key={silueta.titulo} color={silueta.dibujo === undefined ? 'superficie' : 'bloqueCielo'}>
          <Silueta silueta={silueta} />
        </Bloque>
      ))}
      <PieDelPaso />
    </Marco>
  );
}

function PantallaDeTarjetas() {
  return (
    <>
      <Etiqueta>Paso 2 de 3 · Calibración</Etiqueta>
      <Bloque color="bloqueLimon">
        <Etiqueta>Prueba de retención de Mitocondria, semana 4</Etiqueta>
        <Subtitulo>{TARJETAS.recuento}</Subtitulo>
        <Texto>
          Estas tarjetas son los ítems que se daban por seguros (confianza de al menos el 80 %) antes de la prueba.
        </Texto>
      </Bloque>
      <RejillaDeTarjetas tarjetas={TARJETAS.tarjetas.map(({ item, estado }) => ({ item, estado }))} />
      <PieDelPaso />
    </>
  );
}

/** Pantalla 2: las tarjetas de la prueba de retención con su recuento (CALI-5). */
export function CalibracionTarjetas() {
  return (
    <Marco titulo="Revisión semanal" pestana="Hoy">
      <PantallaDeTarjetas />
    </Marco>
  );
}

/** La tarjeta abierta: el ítem, su respuesta correcta y la confianza declarada; no es un intento (CALI-5.6). */
export function CalibracionTarjetaAbierta() {
  return (
    <Marco
      titulo="Revisión semanal"
      pestana="Hoy"
      hoja={
        <>
          <Etiqueta>Tarjeta I8 · fallada en la prueba</Etiqueta>
          <Subtitulo>¿Dónde se concentra la cadena respiratoria?</Subtitulo>
          <Bloque color="bloqueMenta">
            <Etiqueta>Respuesta correcta</Etiqueta>
            <Texto>En la membrana interna, en las crestas.</Texto>
          </Bloque>
          <Texto>Confianza declarada en este ítem: 100 %</Texto>
          <Texto suave>Abrir una tarjeta no cuenta como intento.</Texto>
          <Boton texto="Cerrar la tarjeta" />
        </>
      }
    >
      <PantallaDeTarjetas />
    </Marco>
  );
}
