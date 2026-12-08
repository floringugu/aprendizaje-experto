// El motivo de un rechazo de `corregirPieza`, dicho con las palabras de la pantalla: la aplicación nombra la propiedad del
// formato del contenido («feedback», «antes_de», «correcta») y la persona ve las etiquetas del formulario («Explicación
// (feedback)», «Va antes de», «Respuesta correcta»). Los textos de la aplicación no se tocan: los comprueban sus tests.

/** La etiqueta del formulario de cada propiedad que un rechazo puede nombrar y que tiene un campo. */
const ETIQUETA_DE_LA_PROPIEDAD: Readonly<Record<string, string>> = {
  nombre: 'Nombre',
  icono: 'Icono',
  instruccion: 'Instrucción',
  enunciado: 'Enunciado',
  descripcion: 'Descripción',
  pasos: 'Pasos',
  opciones: 'Opciones',
  correcta: 'Respuesta correcta',
  aceptadas: 'Respuestas aceptadas',
  valor: 'Valor',
  unidades: 'Unidades',
  feedback: 'Explicación (feedback)',
  antes_de: 'Va antes de',
  documento: 'Documento',
  lugar: 'Lugar',
  fragmento: 'Fragmento citado',
  fuente: 'Cita',
};

/** Un valor 0 no lleva `tolerancia` y el formulario no tiene ese campo: lo único que la persona puede cambiar es el valor. */
const MOTIVO_DE_LA_TOLERANCIA =
  'No se guarda la corrección: un ítem con valor 0 no puede llevar tolerancia. Pon otro valor, o pide que se quite la tolerancia.';

/** El rechazo de «Va antes de» de la aplicación, con el id escrito entre comillas rectas al final. */
const ANTES_DE_INEXISTENTE = /^No se guarda la corrección: «antes_de» tiene que ser .* y "([^"]*)" no lo es\.$/u;

/**
 * El motivo del rechazo (`motivo`, de `corregirPieza`) para la persona: el de la tolerancia (`campo` `tolerancia`) dice qué
 * cambiar; el de «Va antes de» pide el id de otra tarea, con el id entre «»; y cualquier otro nombra la propiedad con la
 * etiqueta de su campo, si la tiene («falta o no es válido «feedback» en el ítem I7» pasa a «… «Explicación (feedback)»
 * en el ítem I7»). Un motivo sin propiedad conocida queda como está.
 */
export function motivoParaLaPersona(campo: string | undefined, motivo: string): string {
  if (campo === 'tolerancia') {
    return MOTIVO_DE_LA_TOLERANCIA;
  }
  const etiqueta = campo === undefined ? undefined : ETIQUETA_DE_LA_PROPIEDAD[campo];
  if (campo === undefined || etiqueta === undefined) {
    return motivo;
  }
  const antesDe = ANTES_DE_INEXISTENTE.exec(motivo)?.[1];
  if (antesDe !== undefined) {
    return `No se guarda la corrección: «${etiqueta}» tiene que ser el id de otra tarea y «${antesDe}» no lo es.`;
  }
  return motivo.replace(`«${campo}»`, `«${etiqueta}»`);
}
