// La fecha en español de las pantallas del examen final (TARE): la usan la vista «Nivel experto» (TARE-3.7) y las líneas de
// «Lo que le falta» (TARE-2.7). Vive en `aplicacion` porque esta capa no puede importar de `interfaz`.

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/** AAAA-MM-DD: cuatro cifras de año, dos de mes y dos de día. */
const FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/u;

/** Los días de un mes (`mes` de 1 a 12): el día 0 del mes siguiente es el último de este, y en UTC no hay horario de verano. */
function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/** «15 de enero de 2026» a partir de «2026-01-15» (AAAA-MM-DD, sin hora local: la fecha es la UTC que da el dominio). */
export function fechaEnEspanol(fecha: string): string {
  const partes = FECHA_ISO.exec(fecha);
  if (partes === null) {
    return fecha;
  }
  // El patrón tiene tres grupos, pero el tipo de TypeScript no lo sabe: los valores por defecto no se usan.
  const [, anio = '', mes = '', dia = ''] = partes;
  const nombreDelMes = MESES[Number(mes) - 1] as string | undefined;
  const numeroDeDia = Number(dia);
  // Un mes o un día que no existen (2026-13-01, 2026-02-30) no son una fecha: vuelve la cadena tal cual.
  if (nombreDelMes === undefined || numeroDeDia < 1 || numeroDeDia > diasDelMes(Number(anio), Number(mes))) {
    return fecha;
  }
  return `${String(numeroDeDia)} de ${nombreDelMes} de ${anio}`;
}
