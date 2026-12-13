// Las maquetas de Material: pedir el borrador de un PDF desde el móvil (MOVI-9), el borrador que espera al PC y el que
// vuelve, y la revisión de lo que vuelve (MOVI-10): piezas por objetivo con sus marcas, «Ver fuente», aprobar, corregir y
// descartar con «Deshacer», la decisión que espera al PC y la pieza que ya se revisó en el PC.
import { Text, View } from 'react-native';
import { Bloque } from '../componentes/bloque.tsx';
import {
  BarraDeAviso,
  Boton,
  Campo,
  Etiqueta,
  Fila,
  Marca,
  Segmentado,
  Subtitulo,
  Texto,
} from '../componentes/controles.tsx';
import { Marco } from '../componentes/marco.tsx';
import { TAMANO_DEL_CUERPO } from '../tema/escala-de-texto.ts';
import { useTema } from '../tema/tema.tsx';
import { FUENTE } from '../tema/tipografia.ts';

export function Material() {
  return (
    <Marco titulo="Material" pestana="Material">
      <Bloque color="bloqueCielo">
        <Subtitulo>Pedir un borrador</Subtitulo>
        <Texto>Elige un PDF del móvil y el PC redactará las piezas.</Texto>
        <Boton texto="Pedir el borrador de un PDF" />
      </Bloque>
      <Bloque color="bloqueMenta">
        <Marca texto="Para revisar" color="superficie" />
        <Subtitulo>Mitocondria y respiración</Subtitulo>
        <Texto>8 piezas esperan tu revisión.</Texto>
        <Boton texto="Revisar el borrador" secundario />
      </Bloque>
      <Bloque>
        <Etiqueta>Publicado</Etiqueta>
        <Texto>Biología celular · 42 piezas</Texto>
        <Texto>Reglas de inferencia · 31 piezas</Texto>
      </Bloque>
    </Marco>
  );
}

export function PedirBorrador() {
  return (
    <Marco titulo="Pedir un borrador" pestana="Material">
      <Bloque>
        <Etiqueta>1 · El PDF</Etiqueta>
        <Campo etiqueta="Archivo" valor="citologia-tema-4.pdf · 2,4 MB" />
        <Boton texto="Elegir otro PDF" secundario />
      </Bloque>
      <Bloque>
        <Etiqueta>2 · El dominio</Etiqueta>
        <Segmentado opciones={['Biología', 'Lógica', 'Derecho']} elegida="Biología" />
      </Bloque>
      <Bloque>
        <Etiqueta>3 · Las páginas</Etiqueta>
        <Campo etiqueta="Desde" valor="12" />
        <Campo etiqueta="Hasta" valor="27" />
      </Bloque>
      <Boton texto="Pedir el borrador" />
    </Marco>
  );
}

export function PedirBorradorConError() {
  return (
    <Marco titulo="Pedir un borrador" pestana="Material">
      <Bloque>
        <Etiqueta>1 · El PDF</Etiqueta>
        <Campo etiqueta="Archivo" valor="citologia-tema-4.pdf · 2,4 MB" />
      </Bloque>
      <Bloque>
        <Etiqueta>3 · Las páginas</Etiqueta>
        <Campo etiqueta="Desde" valor="30" />
        <Campo etiqueta="Hasta" valor="27" error="La página final no puede ser menor que la inicial." />
      </Bloque>
      <Boton texto="Pedir el borrador" desactivado />
    </Marco>
  );
}

export function BorradorEspera() {
  return (
    <Marco titulo="Material" pestana="Material">
      <Bloque color="bloqueLimon">
        <Marca texto="Espera al PC" color="superficie" />
        <Subtitulo>citologia-tema-4.pdf</Subtitulo>
        <Texto>Páginas 12 a 27 · Biología. Subido en 3 trozos. El PC lo redactará cuando esté encendido.</Texto>
      </Bloque>
      <Bloque>
        <Etiqueta>Subida</Etiqueta>
        <Texto>3 de 3 trozos en la nube.</Texto>
      </Bloque>
    </Marco>
  );
}

export function BorradorSubiendo() {
  return (
    <Marco titulo="Material" pestana="Material">
      <Bloque color="bloqueCielo">
        <Marca texto="Subiendo" color="superficie" />
        <Subtitulo>citologia-tema-4.pdf</Subtitulo>
        <Texto>Trozo 2 de 3. Si pierdes la conexión, sigue al volver.</Texto>
      </Bloque>
    </Marco>
  );
}

export function BorradorVuelve() {
  return (
    <Marco titulo="Material" pestana="Material">
      <Bloque color="bloqueMenta">
        <Marca texto="Borrador listo" color="superficie" />
        <Subtitulo>citologia-tema-4.pdf</Subtitulo>
        <Texto>El PC redactó 14 piezas en 4 objetivos. Aún no son material: apruébalas para publicarlas.</Texto>
        <Boton texto="Revisar el borrador" />
      </Bloque>
      <Bloque color="bloqueLimon">
        <Marca texto="Aviso" color="superficie" />
        <Texto>Las páginas 19 y 20 no tenían texto y no se han podido usar.</Texto>
      </Bloque>
    </Marco>
  );
}

const CITA_COMPROBADA = { texto: 'Cita comprobada', color: 'bloqueMenta' } as const;
const CITA_NO_ENCONTRADA = { texto: 'Cita no encontrada', color: 'bloqueMelocoton' } as const;
const SIN_DUPLICADO = { texto: 'Sin duplicado', color: 'bloqueMenta' } as const;

function Pieza({
  enunciado,
  marcas,
}: {
  readonly enunciado: string;
  readonly marcas: readonly (typeof CITA_COMPROBADA | typeof CITA_NO_ENCONTRADA | typeof SIN_DUPLICADO)[];
}) {
  return (
    <Bloque>
      <Texto negrita>{enunciado}</Texto>
      <Fila>
        {marcas.map((marca) => (
          <Marca key={marca.texto} texto={marca.texto} color={marca.color} />
        ))}
      </Fila>
      <Fila>
        <View style={{ flex: 1 }}>
          <Boton texto="Aprobar" />
        </View>
        <View style={{ flex: 1 }}>
          <Boton texto="Corregir" secundario />
        </View>
      </Fila>
      <Fila>
        <View style={{ flex: 1 }}>
          <Boton texto="Ver fuente" secundario />
        </View>
        <View style={{ flex: 1 }}>
          <Boton texto="Descartar" secundario />
        </View>
      </Fila>
    </Bloque>
  );
}

export function Revision() {
  return (
    <Marco titulo="Revisión" pestana="Material">
      <Etiqueta>Objetivo 1 de 4 · La doble membrana</Etiqueta>
      <Pieza enunciado="¿Qué forma la membrana interna de la mitocondria?" marcas={[CITA_COMPROBADA, SIN_DUPLICADO]} />
      <Pieza enunciado="La membrana externa es permeable a iones pequeños." marcas={[CITA_NO_ENCONTRADA]} />
      <Etiqueta>Objetivo 2 de 4 · La cadena respiratoria</Etiqueta>
      <Pieza enunciado="¿Dónde se sintetiza la mayor parte del ATP?" marcas={[CITA_COMPROBADA]} />
    </Marco>
  );
}

function Fuente() {
  const { colores } = useTema();
  return (
    <>
      <Subtitulo>Fuente · página 14</Subtitulo>
      <Text style={{ color: colores.tinta, fontFamily: FUENTE.normal, fontSize: TAMANO_DEL_CUERPO, lineHeight: 24 }}>
        Las crestas son pliegues de{' '}
        <Text style={{ backgroundColor: colores.bloqueLimon, fontFamily: FUENTE.negrita }}>
          la membrana interna que aumentan su superficie
        </Text>{' '}
        y alojan los complejos de la cadena respiratoria.
      </Text>
      <Boton texto="Cerrar" secundario />
    </>
  );
}

export function RevisionVerFuente() {
  return (
    <Marco titulo="Revisión" pestana="Material" hoja={<Fuente />}>
      <Etiqueta>Objetivo 1 de 4 · La doble membrana</Etiqueta>
      <Pieza enunciado="¿Qué forma la membrana interna de la mitocondria?" marcas={[CITA_COMPROBADA]} />
    </Marco>
  );
}

export function RevisionCorregir() {
  return (
    <Marco
      titulo="Revisión"
      pestana="Material"
      hoja={
        <>
          <Subtitulo>Corregir la pieza</Subtitulo>
          <Campo etiqueta="Enunciado" valor="La membrana externa es permeable a iones pequeños." />
          <Campo etiqueta="Cita" valor="…porinas que permiten el paso de moléculas de hasta 5 kDa…" />
          <Texto suave>Al corregir la cita, el PC vuelve a calcular sus marcas.</Texto>
          <Boton texto="Guardar la corrección" />
          <Boton texto="Cancelar" secundario />
        </>
      }
    >
      <Etiqueta>Objetivo 1 de 4 · La doble membrana</Etiqueta>
      <Pieza enunciado="La membrana externa es permeable a iones pequeños." marcas={[CITA_NO_ENCONTRADA]} />
    </Marco>
  );
}

export function RevisionDescartada() {
  return (
    <Marco
      titulo="Revisión"
      pestana="Material"
      fijo={<BarraDeAviso texto="Pieza descartada" accion="Deshacer" />}
      huecoFijo={80}
    >
      <Etiqueta>Objetivo 1 de 4 · La doble membrana</Etiqueta>
      <Pieza enunciado="¿Qué forma la membrana interna de la mitocondria?" marcas={[CITA_COMPROBADA]} />
      <Etiqueta>Objetivo 2 de 4 · La cadena respiratoria</Etiqueta>
      <Pieza enunciado="¿Dónde se sintetiza la mayor parte del ATP?" marcas={[CITA_COMPROBADA]} />
    </Marco>
  );
}

export function RevisionEsperaAlPc() {
  return (
    <Marco titulo="Revisión" pestana="Material">
      <Etiqueta>Objetivo 1 de 4 · La doble membrana</Etiqueta>
      <Bloque color="bloqueLimon">
        <Texto negrita>¿Qué forma la membrana interna de la mitocondria?</Texto>
        <Marca texto="Aprobada, espera al PC" color="superficie" />
        <Texto>Se aplicará cuando el PC esté encendido.</Texto>
        <Boton texto="Deshacer" secundario />
      </Bloque>
      <Pieza enunciado="La membrana externa es permeable a iones pequeños." marcas={[CITA_NO_ENCONTRADA]} />
    </Marco>
  );
}

export function RevisionYaEnElPc() {
  return (
    <Marco titulo="Revisión" pestana="Material">
      <Etiqueta>Objetivo 1 de 4 · La doble membrana</Etiqueta>
      <Bloque color="bloqueMenta">
        <Texto negrita>¿Qué forma la membrana interna de la mitocondria?</Texto>
        <Marca texto="Ya revisada en el PC" color="superficie" />
        <Texto>Esta pieza se aprobó en el PC. No hay nada que hacer aquí.</Texto>
      </Bloque>
      <Pieza enunciado="La membrana externa es permeable a iones pequeños." marcas={[CITA_NO_ENCONTRADA]} />
    </Marco>
  );
}
