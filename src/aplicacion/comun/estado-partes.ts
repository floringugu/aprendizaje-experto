// Las partes del estado de un dominio (`EstadoDominio`, en estado.ts), una por línea y en orden alfabético
// de su nombre, que es el que ven los casos de uso (`estado.avance`, `estado.respuestas`…). Cada línea trae
// la clase del módulo de un área. Un área nueva con estado propio escribe su `estado-<parte>.ts` y añade
// aquí su línea, y nada más: estado.ts no cambia.
export { AbiertasDelDominio as abiertas } from '../recu/estado-abiertas.ts';
export { AutoexplicacionesDelDominio as autoexplicaciones } from '../ayud/estado-autoexplicaciones.ts';
export { AvanceDelDominio as avance } from '../mast/estado-avance.ts';
export { PasosRetirados as ayuda } from '../ayud/estado-ayuda.ts';
export { BucleDelDominio as bucle } from '../bucl/estado-bucle.ts';
export { ExamenDelDominio as examen } from '../tare/estado-examen.ts';
export { RepasosDelDominio as repasos } from '../plan/estado-repasos.ts';
export { RespuestasDelDominio as respuestas } from '../diag/estado-respuestas.ts';
export { SesionDelDominio as sesion } from '../recu/estado-sesion.ts';
export { TareasDelDominio as tareas } from '../tare/estado-tareas.ts';
