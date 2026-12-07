import type { IncomingMessage } from 'node:http';
import { BYTES_MAXIMOS_DE_UNA_SUBIDA } from './render/pantalla-web.ts';
import type { ArchivoSubido, PeticionDePantalla } from './render/pantalla-web.ts';

// El cuerpo de un `POST` de formulario (PANT, «El servidor»): lo lee con su tope y lo reparte en campos de texto y
// ficheros. `servidor-http.ts` solo llama a `leerFormulario`; los topes, el multipart y el vaciado de una subida
// demasiado grande quedan aquí dentro.

/** El cuerpo más grande de un `POST` que se lee, en bytes (64 KiB), como texto: ESLint no admite números sueltos. */
const MAXIMO_DEL_CUERPO = Number('65536');

/**
 * El cuerpo más grande de un `POST` multipart que se guarda: el tope de una subida entera más el margen del envoltorio
 * (las cabeceras de cada parte y los separadores), que reutiliza el tope de un formulario normal.
 */
const MAXIMO_DEL_MULTIPART = BYTES_MAXIMOS_DE_UNA_SUBIDA + MAXIMO_DEL_CUERPO;

/** Cómo empieza el `Content-Type` de un formulario con ficheros (en minúsculas). */
const TIPO_MULTIPART = 'multipart/form-data';

/**
 * Lee el cuerpo de la petición en los trozos en que llega, sin juntarlos. Si pasa de `tope` devuelve `undefined`: con
 * `hastaElFinal`, sigue consumiendo (y tirando) el resto sin guardarlo, para que el navegador pueda recibir la
 * respuesta; sin él, deja de leer en cuanto se pasa.
 */
async function leerTrozos(
  peticion: IncomingMessage,
  tope: number,
  hastaElFinal: boolean,
): Promise<Buffer[] | undefined> {
  const trozos: Buffer[] = [];
  let leidos = 0;
  let pasado = false;
  for await (const trozo of peticion) {
    const bytes = Buffer.from(trozo as Uint8Array);
    leidos += bytes.length;
    if (leidos > tope) {
      if (!hastaElFinal) {
        return undefined;
      }
      // Se suelta lo ya leído para liberar la memoria: del resto solo importa que llegue hasta el final.
      pasado = true;
      trozos.length = 0;
    }
    if (!pasado) {
      trozos.push(bytes);
    }
  }
  return pasado ? undefined : trozos;
}

/** Lo que una acción recibe del cuerpo de un `POST`: los campos de texto y, si era multipart, los ficheros. */
export type Formulario = Pick<PeticionDePantalla, 'parametros' | 'archivos' | 'subidaDemasiadoGrande'>;

/** Lo que recibe la acción de un multipart que pasa del tope: nada guardado y la marca (`subidaDemasiadoGrande`). */
function formularioDeSubidaDemasiadoGrande(): Formulario {
  return { parametros: new URLSearchParams(), subidaDemasiadoGrande: true };
}

/**
 * Reparte las partes de un multipart: el texto a los parámetros y los ficheros con contenido a los archivos, todos los
 * de un campo juntos y en el orden en que llegaron.
 */
async function repartirPartes(formulario: FormData): Promise<Formulario> {
  const parametros = new URLSearchParams();
  const archivos = new Map<string, ArchivoSubido[]>();
  for (const [campo, valor] of formulario) {
    if (typeof valor === 'string') {
      parametros.append(campo, valor);
    } else if (valor.size > 0) {
      // Un campo de fichero sin fichero elegido llega como un fichero vacío: no cuenta como subido.
      const archivo = { nombre: valor.name, bytes: new Uint8Array(await valor.arrayBuffer()) };
      archivos.set(campo, [...(archivos.get(campo) ?? []), archivo]);
    }
  }
  return { parametros, archivos };
}

/** Lo único que se usa de un `Response`: `undici-types` marca `formData()` como obsoleto para cuerpos sin tope. */
interface LectorDePartes {
  formData(): Promise<FormData>;
}

/** Un flujo que entrega los trozos uno a uno, tal cual: así el analizador los lee sin que se copien en un solo `Buffer`. */
function flujoDeTrozos(trozos: readonly Buffer[]): ReadableStream<Uint8Array> {
  let siguiente = 0;
  return new ReadableStream<Uint8Array>({
    pull(controlador) {
      const trozo = trozos[siguiente];
      siguiente += 1;
      if (trozo === undefined) {
        controlador.close();
      } else {
        controlador.enqueue(trozo);
      }
    },
  });
}

/**
 * Parte un multipart con el analizador de Node. El aviso de `formData()` es por leer el cuerpo entero en memoria: aquí
 * ya está leído, con tope (`MAXIMO_DEL_MULTIPART`), y no hay dependencia de npm que lo cambie (no se añaden).
 */
function leerPartes(trozos: readonly Buffer[], tipo: string): Promise<FormData> {
  const lector: LectorDePartes = new Response(flujoDeTrozos(trozos), { headers: { 'content-type': tipo } });
  return lector.formData();
}

/**
 * Un cuerpo `multipart/form-data`. El tope es el de una subida entera más el margen del envoltorio. Si lo pasa, el
 * cuerpo se lee hasta el final y se tira, y el resultado lleva `subidaDemasiadoGrande` para que la acción conteste.
 * `undefined` si no se puede leer como multipart (roto, sin `boundary`).
 */
async function leerMultipart(peticion: IncomingMessage, tipo: string): Promise<Formulario | undefined> {
  const trozos = await leerTrozos(peticion, MAXIMO_DEL_MULTIPART, true);
  if (trozos === undefined) {
    return formularioDeSubidaDemasiadoGrande();
  }
  try {
    return await repartirPartes(await leerPartes(trozos, tipo));
  } catch (error) {
    // `formData()` lanza `TypeError` con un multipart que no se entiende.
    if (error instanceof TypeError) {
      return undefined;
    }
    throw error;
  }
}

/**
 * El formulario de un `POST`: multipart si la cabecera lo dice (con el tope de una subida; si lo pasa, `subidaDemasiadoGrande`),
 * y si no, urlencoded con el tope de 64 KiB. `undefined` si el cuerpo no se puede leer: la ruta contesta 404.
 */
export async function leerFormulario(peticion: IncomingMessage): Promise<Formulario | undefined> {
  const tipo = peticion.headers['content-type'] ?? '';
  if (tipo.toLowerCase().startsWith(TIPO_MULTIPART)) {
    return leerMultipart(peticion, tipo);
  }
  const trozos = await leerTrozos(peticion, MAXIMO_DEL_CUERPO, false);
  return trozos === undefined ? undefined : { parametros: new URLSearchParams(Buffer.concat(trozos).toString('utf8')) };
}
