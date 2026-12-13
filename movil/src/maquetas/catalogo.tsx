// Cada pantalla y estado de las maquetas: su id (el de la ruta `/maquetas/<id>` y el del nombre de su captura), su título
// en el índice y la pantalla. `docs/areas/MOVI/maquetas/index.md` lleva la misma lista con sus capturas.
import type { ComponentType } from 'react';
import * as base from './pantallas-base.tsx';
import * as material from './pantallas-material.tsx';
import * as practica from './pantallas-practica.tsx';

export interface Maqueta {
  readonly id: string;
  readonly titulo: string;
  readonly Pantalla: ComponentType;
}

export const MAQUETAS: readonly Maqueta[] = [
  { id: 'hoy', titulo: 'Hoy', Pantalla: base.Hoy },
  { id: 'hoy-sin-conexion', titulo: 'Hoy: sin conexión', Pantalla: base.HoySinConexion },
  { id: 'practica-cerrada', titulo: 'Práctica: pregunta de opción múltiple', Pantalla: practica.PracticaCerrada },
  { id: 'practica-abierta', titulo: 'Práctica: pregunta abierta', Pantalla: practica.PracticaAbierta },
  { id: 'practica-confianza', titulo: 'Práctica: la confianza, sin declarar', Pantalla: practica.PracticaConfianza },
  {
    id: 'practica-confianza-elegida',
    titulo: 'Práctica: la confianza, elegida',
    Pantalla: practica.PracticaConfianzaElegida,
  },
  { id: 'practica-acierto', titulo: 'Práctica: banda de acierto', Pantalla: practica.PracticaAcierto },
  { id: 'practica-fallo', titulo: 'Práctica: banda de fallo', Pantalla: practica.PracticaFallo },
  {
    id: 'abierta-espera-al-pc',
    titulo: 'Pregunta abierta: la corrección espera al PC',
    Pantalla: practica.AbiertaEsperaAlPc,
  },
  {
    id: 'abierta-correccion-llega',
    titulo: 'Pregunta abierta: la corrección que llega más tarde',
    Pantalla: practica.AbiertaCorreccionLlega,
  },
  {
    id: 'abierta-fallo-de-la-ia',
    titulo: 'Pregunta abierta: la IA no pudo corregir',
    Pantalla: practica.AbiertaFalloDeLaIa,
  },
  { id: 'bucle', titulo: 'Bucle semanal', Pantalla: base.Bucle },
  { id: 'ajustes', titulo: 'Ajustes', Pantalla: base.Ajustes },
  { id: 'ajustes-avisos-encendidos', titulo: 'Ajustes: avisos encendidos', Pantalla: base.AjustesAvisosEncendidos },
  {
    id: 'ajustes-avisos-denegados',
    titulo: 'Ajustes: el sistema niega el permiso',
    Pantalla: base.AjustesAvisosDenegados,
  },
  { id: 'permiso-de-avisos', titulo: 'Permiso de los avisos (hoja)', Pantalla: base.PermisoDeAvisos },
  { id: 'sincronizar', titulo: 'Sincronizar: la última vez y qué pasó', Pantalla: base.SincronizarCorrecto },
  { id: 'sincronizar-sin-conexion', titulo: 'Sincronizar: sin conexión', Pantalla: base.SincronizarSinConexion },
  { id: 'sincronizar-con-fallo', titulo: 'Sincronizar: con fallo', Pantalla: base.SincronizarConFallo },
  { id: 'entrar', titulo: 'Entrar con la cuenta del dueño', Pantalla: base.Entrar },
  { id: 'entrar-con-error', titulo: 'Entrar: cuenta no admitida', Pantalla: base.EntrarConError },
  { id: 'material', titulo: 'Material', Pantalla: material.Material },
  { id: 'pedir-borrador', titulo: 'Pedir un borrador: PDF, dominio y páginas', Pantalla: material.PedirBorrador },
  {
    id: 'pedir-borrador-con-error',
    titulo: 'Pedir un borrador: páginas no válidas',
    Pantalla: material.PedirBorradorConError,
  },
  { id: 'borrador-subiendo', titulo: 'Borrador: subiendo el PDF', Pantalla: material.BorradorSubiendo },
  { id: 'borrador-espera', titulo: 'Borrador: espera al PC', Pantalla: material.BorradorEspera },
  { id: 'borrador-vuelve', titulo: 'Borrador: vuelve al móvil', Pantalla: material.BorradorVuelve },
  { id: 'revision', titulo: 'Revisión: piezas por objetivo con sus marcas', Pantalla: material.Revision },
  { id: 'revision-ver-fuente', titulo: 'Revisión: «Ver fuente» (hoja)', Pantalla: material.RevisionVerFuente },
  { id: 'revision-corregir', titulo: 'Revisión: corregir (hoja)', Pantalla: material.RevisionCorregir },
  { id: 'revision-descartada', titulo: 'Revisión: descartar con «Deshacer»', Pantalla: material.RevisionDescartada },
  { id: 'revision-espera-al-pc', titulo: 'Revisión: la decisión espera al PC', Pantalla: material.RevisionEsperaAlPc },
  {
    id: 'revision-ya-en-el-pc',
    titulo: 'Revisión: la pieza ya se revisó en el PC',
    Pantalla: material.RevisionYaEnElPc,
  },
];
