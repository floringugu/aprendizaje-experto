// Cómo sale de la aplicación un dato que las pantallas enseñan tal cual: el día.

/** El día de una fecha en AAAA-MM-DD, en UTC (`toISOString` siempre da UTC): se quita la hora, desde la «T». */
export function soloElDia(fecha: Date): string {
  return fecha.toISOString().replace(/T.*$/, '');
}
