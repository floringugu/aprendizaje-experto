// Las maquetas de Hoy, el bucle semanal, Ajustes, el permiso de los avisos, sincronizar y entrar. Datos de prueba: nada de
// esto lee el material ni la nube.
import { View } from 'react-native';
import { Bloque } from '../componentes/bloque.tsx';
import {
  Boton,
  BarraDeAviso,
  Campo,
  Etiqueta,
  FilaConInterruptor,
  Marca,
  Segmentado,
  Subtitulo,
  Texto,
} from '../componentes/controles.tsx';
import { Marco } from '../componentes/marco.tsx';

const DOMINIOS = [
  { nombre: 'Biología celular', fase: 'Avanzado', repasos: 6, color: 'bloqueMenta' },
  { nombre: 'Reglas de inferencia', fase: 'Intermedio', repasos: 4, color: 'bloqueLimon' },
  { nombre: 'Derecho mercantil', fase: 'Novato', repasos: 2, color: 'bloqueMelocoton' },
] as const;

function Dominios() {
  return (
    <>
      {DOMINIOS.map((dominio) => (
        <Bloque key={dominio.nombre} color={dominio.color}>
          <Subtitulo>{dominio.nombre}</Subtitulo>
          <Marca texto={dominio.fase} color="superficie" />
          <Texto>{dominio.repasos} repasos para hoy</Texto>
        </Bloque>
      ))}
    </>
  );
}

export function Hoy() {
  return (
    <Marco titulo="Hoy" pestana="Hoy">
      <Bloque color="bloqueCielo">
        <Etiqueta>Para hoy</Etiqueta>
        <Subtitulo>12 repasos</Subtitulo>
        <Texto>Tres dominios. Tardarás unos 15 minutos.</Texto>
        <Boton texto="Empezar la práctica" />
      </Bloque>
      <Dominios />
      <Bloque>
        <Etiqueta>Sincronizado</Etiqueta>
        <Texto>Hoy a las 08:12. Todo está al día.</Texto>
      </Bloque>
    </Marco>
  );
}

export function HoySinConexion() {
  return (
    <Marco titulo="Hoy" pestana="Hoy">
      <Bloque color="bloqueLimon">
        <Marca texto="Sin conexión" color="superficie" />
        <Texto>Puedes practicar igual. La copia se subirá al volver la conexión.</Texto>
      </Bloque>
      <Bloque color="bloqueCielo">
        <Etiqueta>Para hoy</Etiqueta>
        <Subtitulo>12 repasos</Subtitulo>
        <Boton texto="Empezar la práctica" />
      </Bloque>
      <Dominios />
    </Marco>
  );
}

export function Bucle() {
  return (
    <Marco titulo="Revisión semanal" pestana="Hoy">
      <Etiqueta>Paso 1 de 3 · Cambios de rango</Etiqueta>
      <Bloque color="bloqueMenta">
        <Subtitulo>Subes de rango</Subtitulo>
        <Texto>Mitocondria y respiración · Plata a Oro</Texto>
        <Texto>Reglas R1 a R4 · Bronce a Plata</Texto>
      </Bloque>
      <Bloque color="bloqueMelocoton">
        <Subtitulo>Bajas de rango</Subtitulo>
        <Texto>Derecho mercantil, sociedades · Plata a Bronce</Texto>
      </Bloque>
      <Bloque>
        <Etiqueta>Lo que toca esta semana</Etiqueta>
        <Texto>Dos objetivos por reforzar y una pregunta abierta sin corregir.</Texto>
      </Bloque>
      <Boton texto="Seguir con el paso 2" />
      <Boton texto="Dejar la revisión para más tarde" secundario />
    </Marco>
  );
}

export function Ajustes() {
  return (
    <Marco titulo="Ajustes" pestana="Ajustes">
      <Bloque>
        <Subtitulo>Aspecto</Subtitulo>
        <Etiqueta>Modo</Etiqueta>
        <Segmentado opciones={['Automático', 'Claro', 'Oscuro']} elegida="Automático" />
        <Etiqueta>Tema</Etiqueta>
        <Segmentado opciones={['Base', 'Mar', 'Arcilla', 'Prado']} elegida="Base" />
      </Bloque>
      <Bloque>
        <Subtitulo>Avisos</Subtitulo>
        <FilaConInterruptor texto="Avisarme de los repasos" encendido={false} />
        <Texto suave>Apagados: la app no pide el permiso hasta que los enciendas.</Texto>
      </Bloque>
      <Bloque>
        <Subtitulo>Cuenta</Subtitulo>
        <Texto>florin@ejemplo.com</Texto>
        <Texto suave>Última sincronización: hoy a las 08:12.</Texto>
        <Boton texto="Sincronizar ahora" secundario />
      </Bloque>
    </Marco>
  );
}

export function AjustesAvisosEncendidos() {
  return (
    <Marco titulo="Ajustes" pestana="Ajustes">
      <Bloque>
        <Subtitulo>Avisos</Subtitulo>
        <FilaConInterruptor texto="Avisarme de los repasos" encendido />
        <Campo etiqueta="Hora del aviso" valor="20:30" />
        <Texto suave>El aviso solo dice cuántos repasos tienes.</Texto>
      </Bloque>
      <Bloque>
        <Subtitulo>Revisión semanal</Subtitulo>
        <FilaConInterruptor texto="Avisarme el día del bucle" encendido />
        <Campo etiqueta="Día" valor="Domingo" />
      </Bloque>
    </Marco>
  );
}

export function AjustesAvisosDenegados() {
  return (
    <Marco titulo="Ajustes" pestana="Ajustes">
      <Bloque color="bloqueMelocoton">
        <Subtitulo>Avisos</Subtitulo>
        <FilaConInterruptor texto="Avisarme de los repasos" encendido={false} />
        <Texto>El sistema no ha dado el permiso, así que los avisos siguen apagados.</Texto>
        <Boton texto="Abrir los ajustes del sistema" secundario />
      </Bloque>
    </Marco>
  );
}

export function PermisoDeAvisos() {
  return (
    <Marco
      titulo="Ajustes"
      pestana="Ajustes"
      hoja={
        <>
          <Subtitulo>¿Quieres recibir avisos?</Subtitulo>
          <Texto>Te diremos cuántos repasos tienes cada día, a la hora que elijas. Nada más.</Texto>
          <Boton texto="Pedir el permiso" />
          <Boton texto="Ahora no" secundario />
        </>
      }
    >
      <Bloque>
        <Subtitulo>Avisos</Subtitulo>
        <FilaConInterruptor texto="Avisarme de los repasos" encendido />
      </Bloque>
    </Marco>
  );
}

export function SincronizarCorrecto() {
  return (
    <Marco
      titulo="Sincronizar"
      pestana="Ajustes"
      hoja={
        <>
          <Subtitulo>Sincronizado</Subtitulo>
          <Texto>Hoy a las 08:12, hace 3 minutos.</Texto>
          <Texto suave>Se subió tu copia y se recogió el material nuevo: 4 piezas.</Texto>
          <Boton texto="Listo" />
        </>
      }
    >
      <Bloque>
        <Subtitulo>Cuenta</Subtitulo>
        <Boton texto="Sincronizar ahora" secundario />
      </Bloque>
    </Marco>
  );
}

export function SincronizarSinConexion() {
  return (
    <Marco
      titulo="Sincronizar"
      pestana="Ajustes"
      hoja={
        <>
          <Marca texto="Sin conexión" color="bloqueLimon" />
          <Subtitulo>La copia se subirá al volver</Subtitulo>
          <Texto>Sin conexión: la copia se subirá al volver. Mientras, sigue practicando.</Texto>
          <Texto suave>Última vez que se sincronizó: ayer a las 21:40.</Texto>
          <Boton texto="Entendido" />
        </>
      }
    >
      <Bloque>
        <Subtitulo>Cuenta</Subtitulo>
        <Boton texto="Sincronizar ahora" secundario />
      </Bloque>
    </Marco>
  );
}

export function SincronizarConFallo() {
  return (
    <Marco
      titulo="Sincronizar"
      pestana="Ajustes"
      hoja={
        <>
          <Marca texto="No se pudo" color="bloqueMelocoton" />
          <Subtitulo>No se completó</Subtitulo>
          <Texto>Se cortó a mitad. No se ha cambiado nada: tu copia y el material siguen como estaban.</Texto>
          <Boton texto="Reintentar" />
          <Boton texto="Ahora no" secundario />
        </>
      }
    >
      <Bloque>
        <Subtitulo>Cuenta</Subtitulo>
        <Boton texto="Sincronizar ahora" secundario />
      </Bloque>
    </Marco>
  );
}

export function Entrar() {
  return (
    <Marco titulo="Entrar">
      <Bloque color="bloqueCielo">
        <Subtitulo>Entra con tu cuenta</Subtitulo>
        <Texto>Con la cuenta de Google del dueño, la app sube tu copia y recoge el material del PC.</Texto>
        <View style={{ height: 4 }} />
        <Boton texto="Entrar con Google" />
      </Bloque>
      <Texto suave>Sin entrar puedes practicar con lo que ya hay en el móvil.</Texto>
    </Marco>
  );
}

export function EntrarConError() {
  return (
    <Marco titulo="Entrar" fijo={<BarraDeAviso texto="Cuenta no admitida" accion="Cerrar" />}>
      <Bloque color="bloqueMelocoton">
        <Subtitulo>No se pudo entrar</Subtitulo>
        <Texto>Esa cuenta no es la del dueño. Prueba con otra.</Texto>
        <Boton texto="Entrar con Google" />
      </Bloque>
    </Marco>
  );
}
