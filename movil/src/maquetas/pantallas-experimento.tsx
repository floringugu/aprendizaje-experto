// Las maquetas del experimento de releer frente a recuperar (CALI-7 a CALI-13), todo desde «Ajustes»: la oferta, elegir el
// objetivo, el aviso de que faltan ítems, el estudio de las dos mitades, la espera y la prueba, la cancelación y el resultado
// con sus dos pilas. Datos de prueba con la forma de los de verdad (`PilaDelResultado`). Los textos son plantillas rellenas
// con los datos: hablan de los ítems, no de la persona, y ninguno defiende un método (CALI-11, CALI-13).
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { PilaDelResultado } from '../../../src/aplicacion/cali/experimento.ts';
import { Bloque } from '../componentes/bloque.tsx';
import { PilaDeFichas } from '../componentes/calibracion.tsx';
import { Boton, BotonDeIcono, Etiqueta, Fila, Marca, Opcion, Subtitulo, Texto } from '../componentes/controles.tsx';
import { Marco } from '../componentes/marco.tsx';
import { TAMANO_DEL_CUERPO } from '../tema/escala-de-texto.ts';
import { useTema } from '../tema/tema.tsx';
import { FUENTE } from '../tema/tipografia.ts';

const ENUNCIADO = '¿Qué opción cumple la regla R1?';
const OPCIONES = [
  'a) Si llueve, el suelo se moja',
  'b) El suelo está mojado, luego llueve',
  'c) No llueve, luego no se moja',
];

function Cabecera({ progreso }: { readonly progreso: string }) {
  return (
    <Fila>
      <BotonDeIcono nombre="Terminar la sesión" glifo="×" />
      <Etiqueta>{progreso}</Etiqueta>
    </Fila>
  );
}

function BloqueDeOferta({ children }: { readonly children?: ReactNode }) {
  return (
    <Bloque>
      <Subtitulo>Experimento: releer frente a recuperar</Subtitulo>
      <Texto>Se estudian 10 ítems releyendo y 10 recuperando, y a los 7 días se hace una prueba de los 20.</Texto>
      {children}
    </Bloque>
  );
}

/** «Ajustes» ofrece el experimento y dice en qué consiste (CALI-7.2). */
export function AjustesExperimento() {
  return (
    <Marco titulo="Ajustes" pestana="Ajustes">
      <BloqueDeOferta>
        <Boton texto="Empezar el experimento" secundario />
      </BloqueDeOferta>
    </Marco>
  );
}

/** Elegir el objetivo: solo los que no están dominados; los ítems y las mitades los reparte la aplicación (CALI-8.1, CALI-8.5). */
export function ExperimentoElegirObjetivo() {
  return (
    <Marco titulo="Experimento" pestana="Ajustes">
      <Etiqueta>Paso 1 de 1 · Objetivo</Etiqueta>
      <Subtitulo>¿En qué objetivo?</Subtitulo>
      <Opcion texto="Derivadas · 23 ítems sin practicar" estado="elegida" />
      <Opcion texto="Integrales · 31 ítems sin practicar" />
      <Texto suave>Solo salen los objetivos que aún no están dominados.</Texto>
      <Texto suave>La aplicación elige los 20 ítems y reparte al azar 10 para releer y 10 para recuperar.</Texto>
      <Boton texto="Empezar el experimento" />
      <Boton texto="Ahora no" secundario />
    </Marco>
  );
}

/** Sin ítems suficientes el experimento no empieza (CALI-8.3). */
export function ExperimentoSinItems() {
  return (
    <Marco titulo="Experimento" pestana="Ajustes">
      <Etiqueta>Paso 1 de 1 · Objetivo</Etiqueta>
      <Opcion texto="Derivadas · 19 ítems sin practicar" estado="elegida" />
      <Opcion texto="Integrales · 31 ítems sin practicar" />
      <Bloque color="bloqueMelocoton">
        <Marca texto="No empieza" color="superficie" />
        <Texto>Derivadas tiene 19 ítems sin practicar y el experimento necesita 20</Texto>
      </Bloque>
      <Boton texto="Empezar el experimento" desactivado />
    </Marco>
  );
}

/** La mitad releída: el ítem con su respuesta y sin pedir nada; no es un intento (CALI-9.4, CALI-13.1). */
export function ExperimentoEstudioReleer() {
  return (
    <Marco titulo="Estudio del experimento">
      <Cabecera progreso="Pasada 1 de 2 · ítem 3 de 20" />
      <Marca texto="Releer" color="bloqueLimon" />
      <Subtitulo>{ENUNCIADO}</Subtitulo>
      <View style={{ gap: 8 }}>
        <Opcion texto={OPCIONES[0] ?? ''} estado="correcta" />
        <Opcion texto={OPCIONES[1] ?? ''} />
        <Opcion texto={OPCIONES[2] ?? ''} />
      </View>
      <Texto>Correcta: a. Porque a cumple la regla R1.</Texto>
      <Texto suave>
        Este ítem se lee con su respuesta: no hace falta responder ni declarar la confianza. No cuenta como intento.
      </Texto>
      <Boton texto="Pasar al siguiente ítem" desactivado />
      <Texto suave>Se puede pasar en 8 s: lo que tardó el ítem recuperado anterior.</Texto>
    </Marco>
  );
}

/** La mitad recuperada: se estudia como cualquier práctica, con su respuesta, su confianza y su feedback (CALI-9.3, CALI-13.4). */
export function ExperimentoEstudioRecuperar() {
  return (
    <Marco titulo="Estudio del experimento">
      <Cabecera progreso="Pasada 1 de 2 · ítem 4 de 20" />
      <Marca texto="Recuperar" color="bloqueCielo" />
      <Subtitulo>{ENUNCIADO}</Subtitulo>
      <View style={{ gap: 8 }}>
        <Opcion texto={OPCIONES[0] ?? ''} />
        <Opcion texto={OPCIONES[1] ?? ''} estado="elegida" />
        <Opcion texto={OPCIONES[2] ?? ''} />
      </View>
      <Boton texto="Enviar la respuesta" />
    </Marco>
  );
}

/** Con el experimento en curso y antes de la fecha: la fecha de la prueba y cancelar, sin empezar otro (CALI-7.3, CALI-10.3). */
export function ExperimentoEsperaLaPrueba() {
  return (
    <Marco titulo="Ajustes" pestana="Ajustes">
      <Bloque color="bloqueLimon">
        <Etiqueta>Experimento en curso · Derivadas</Etiqueta>
        <Subtitulo>Prueba disponible el 2026-03-09</Subtitulo>
        <Texto>El estudio de los 20 ítems terminó el 2026-03-02.</Texto>
        <Boton texto="Cancelar el experimento" secundario />
      </Bloque>
    </Marco>
  );
}

/** Desde la fecha, la prueba aparece lista para hacerse en «Ajustes» (CALI-10.4); en «Hoy» sale igual. */
export function ExperimentoPruebaLista() {
  return (
    <Marco titulo="Ajustes" pestana="Ajustes">
      <Bloque color="bloqueCielo">
        <Etiqueta>Experimento en curso · Derivadas</Etiqueta>
        <Subtitulo>Prueba de 20 ítems</Subtitulo>
        <Texto>Lista para hacerse. Si se hace más tarde del 2026-03-09, vale igual.</Texto>
        <Boton texto="Hacer la prueba" />
        <Boton texto="Cancelar el experimento" secundario />
      </Bloque>
    </Marco>
  );
}

/** La prueba a medias, tras dejarla: sin resultado hasta responder los 20 ítems (CALI-11.7). */
export function ExperimentoPruebaAMedias() {
  return (
    <Marco titulo="Ajustes" pestana="Ajustes">
      <Bloque color="bloqueCielo">
        <Etiqueta>Experimento en curso · Derivadas</Etiqueta>
        <Subtitulo>Prueba en curso: 19 de 20 ítems</Subtitulo>
        <Boton texto="Seguir con la prueba" />
        <Boton texto="Cancelar el experimento" secundario />
      </Bloque>
    </Marco>
  );
}

/** Cancelar hasta terminar la prueba: no queda ni prueba ni resultado y los ítems vuelven a la práctica (CALI-7.4, CALI-9.8). */
export function ExperimentoCancelar() {
  return (
    <Marco
      titulo="Ajustes"
      pestana="Ajustes"
      hoja={
        <>
          <Subtitulo>¿Cancelar el experimento?</Subtitulo>
          <Texto>
            No quedará ni prueba ni resultado. Los 20 ítems vuelven a la práctica normal, sin ningún intento.
          </Texto>
          <Texto suave>Las respuestas ya guardadas se conservan.</Texto>
          <Boton texto="Cancelar el experimento" />
          <Boton texto="Seguir con el experimento" secundario />
        </>
      }
    >
      <Bloque color="bloqueLimon">
        <Etiqueta>Experimento en curso · Derivadas</Etiqueta>
        <Subtitulo>Prueba disponible el 2026-03-09</Subtitulo>
      </Bloque>
    </Marco>
  );
}

/** La prueba: cada ítem una vez, sin decir de qué mitad es y sin su respuesta; la confianza va antes del feedback (CALI-10.6, CALI-10.7). */
export function ExperimentoPrueba() {
  return (
    <Marco titulo="Prueba del experimento">
      <Cabecera progreso="Prueba · ítem 7 de 20" />
      <Etiqueta>Pregunta · opción múltiple</Etiqueta>
      <Subtitulo>{ENUNCIADO}</Subtitulo>
      <View style={{ gap: 8 }}>
        <Opcion texto={OPCIONES[0] ?? ''} />
        <Opcion texto={OPCIONES[1] ?? ''} />
        <Opcion texto={OPCIONES[2] ?? ''} estado="elegida" />
      </View>
      <Boton texto="Enviar la respuesta" />
    </Marco>
  );
}

const items = (desde: number, aciertos: number): PilaDelResultado['tarjetas'] =>
  Array.from({ length: 10 }, (_, i) => ({
    item: `I${desde + i}`,
    estado: i < aciertos ? ('acertada' as const) : ('fallada_en_la_prueba' as const),
  }));

const PILAS: readonly PilaDelResultado[] = [
  {
    mitad: 'releida',
    titulo: 'releídas',
    aciertos: 4,
    total: 10,
    recuento: '4 de 10',
    confianzaMedia: 70,
    frase: 'La confianza supera al acierto en 30 puntos',
    tarjetas: items(1, 4),
  },
  {
    mitad: 'recuperada',
    titulo: 'recuperadas',
    aciertos: 8,
    total: 10,
    recuento: '8 de 10',
    confianzaMedia: 60,
    frase: 'El acierto supera a la confianza en 20 puntos',
    tarjetas: items(11, 8),
  },
];

function Pila({ pila }: { readonly pila: PilaDelResultado }) {
  const { colores } = useTema();
  return (
    <Bloque color="bloqueCielo">
      <Fila>
        <View style={{ flex: 1 }}>
          <Subtitulo>{pila.titulo}</Subtitulo>
        </View>
        <Text style={{ color: colores.tinta, fontFamily: FUENTE.muyNegrita, fontSize: TAMANO_DEL_CUERPO + 6 }}>
          {pila.recuento}
        </Text>
      </Fila>
      <Texto>{`Confianza media declarada en la prueba: ${pila.confianzaMedia} %`}</Texto>
      <Texto negrita>{pila.frase}</Texto>
      <PilaDeFichas
        titulo={pila.titulo}
        fichas={pila.tarjetas.map(({ item, estado }) => ({ item, acertada: estado === 'acertada' }))}
      />
    </Bloque>
  );
}

/** El resultado al responder el último ítem: dos pilas con su recuento, su confianza y los avisos que son datos (CALI-11). */
export function ExperimentoResultado() {
  return (
    <Marco titulo="Resultado del experimento" pestana="Ajustes">
      <Etiqueta>Experimento: releer frente a recuperar</Etiqueta>
      <Texto>Resultado de estos 20 ítems de Derivadas, en una sola prueba</Texto>
      {PILAS.map((pila) => (
        <Pila key={pila.mitad} pila={pila} />
      ))}
      <Bloque>
        <Texto>Tiempo de estudio: releídas, 7 min; recuperadas, 6 min</Texto>
        <Texto>Prueba a los 7 días del estudio</Texto>
        <Texto suave>Con 10 ítems por mitad, un acierto más cambia el resultado 10 puntos</Texto>
      </Bloque>
      <Texto suave>Este resultado se puede volver a ver en «Ajustes». No sale en la revisión semanal.</Texto>
      <Boton texto="Listo" />
    </Marco>
  );
}
