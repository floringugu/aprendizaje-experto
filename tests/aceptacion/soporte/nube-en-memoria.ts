import type {
  CambioEnLaNube,
  DocumentoDeLaNube,
  Nube,
  ResultadoDeEscribir,
} from '../../../src/aplicacion/movil/nube.ts';
import { SUBCOLECCION_DE_TROZOS } from '../../../src/aplicacion/movil/rutas.ts';

// La nube de prueba (Firestore en memoria): un almacén de documentos que comparten varios clientes, el móvil y el servicio del
// PC, cada uno con su propia conexión. Un cliente sin conexión guarda sus lotes y los manda una sola vez al volver, como el
// SDK de Firestore con la persistencia local. Las reglas de seguridad (MOVI-1) no se prueban aquí, sino en el emulador.

interface Oyente {
  readonly coleccion: string;
  readonly avisar: (documentos: readonly DocumentoDeLaNube[]) => void;
}

type Datos = Readonly<Record<string, unknown>>;

/** El documento está directamente en la colección (no en una subcolección suya). */
function esDeLaColeccion(ruta: string, coleccion: string): boolean {
  return ruta.startsWith(`${coleccion}/`) && !ruta.slice(coleccion.length + 1).includes('/');
}

export class NubeEnMemoria {
  private readonly documentos = new Map<string, Datos>();
  private readonly oyentes: Oyente[] = [];
  /** Cuántos lotes se han aplicado: para comprobar que una petición no se manda dos veces. */
  lotesAplicados = 0;
  /** Cuántas veces se ha escrito un trozo de PDF en la nube, aunque el servicio lo borre después (MOVI-9.6, 9.8). */
  trozosRecibidos = 0;

  /** Un cliente nuevo, conectado, con su propia cola de lotes sin enviar. */
  cliente(): ClienteDeLaNube {
    return new ClienteDeLaNube(this);
  }

  documento(ruta: string): DocumentoDeLaNube | undefined {
    const campos = this.documentos.get(ruta);
    return campos === undefined ? undefined : { ruta, campos };
  }

  /** Los documentos de la colección, en el orden en que se escribieron por primera vez: no se ordenan por nada más. */
  coleccion(coleccion: string): readonly DocumentoDeLaNube[] {
    return [...this.documentos.entries()]
      .filter(([ruta]) => esDeLaColeccion(ruta, coleccion))
      .map(([ruta, campos]) => ({ ruta, campos }));
  }

  /** Todos los documentos cuya ruta empieza por el prefijo, subcolecciones incluidas. */
  bajo(prefijo: string): readonly DocumentoDeLaNube[] {
    return [...this.documentos.entries()]
      .filter(([ruta]) => ruta.startsWith(prefijo))
      .map(([ruta, campos]) => ({ ruta, campos }));
  }

  /** Deja un documento tal cual, como lo dejó otro cliente antes de que empezara el escenario. */
  poner(ruta: string, campos: Datos): void {
    this.aplicar([{ ruta, campos }]);
  }

  aplicar(cambios: readonly CambioEnLaNube[]): void {
    cambios.forEach((cambio) => {
      if (cambio.campos === undefined) {
        this.documentos.delete(cambio.ruta);
      } else {
        if (cambio.ruta.includes(`/${SUBCOLECCION_DE_TROZOS}/`)) {
          this.trozosRecibidos += 1;
        }
        this.documentos.set(cambio.ruta, cambio.campos);
      }
    });
    this.lotesAplicados += 1;
    this.avisarALosOyentes();
  }

  oir(coleccion: string, avisar: Oyente['avisar']): () => void {
    const oyente = { coleccion, avisar };
    this.oyentes.push(oyente);
    avisar(this.coleccion(coleccion));
    return () => {
      this.oyentes.splice(this.oyentes.indexOf(oyente), 1);
    };
  }

  private avisarALosOyentes(): void {
    [...this.oyentes].forEach((oyente) => {
      oyente.avisar(this.coleccion(oyente.coleccion));
    });
  }
}

export class ClienteDeLaNube implements Nube {
  private readonly nube: NubeEnMemoria;
  private enLinea = true;
  private lotesSinEnviar: (readonly CambioEnLaNube[])[] = [];
  private escriturasHastaElCorte: number | undefined;

  constructor(nube: NubeEnMemoria) {
    this.nube = nube;
  }

  conectada(): boolean {
    return this.enLinea;
  }

  desconectar(): void {
    this.enLinea = false;
  }

  /** La conexión se corta cuando se hayan confirmado `cuantas` escrituras más: la siguiente espera en el cliente. */
  cortarTras(cuantas: number): void {
    this.escriturasHastaElCorte = cuantas;
  }

  /** Vuelve la conexión: salen, una sola vez y en orden, los lotes que esperaban. */
  conectar(): void {
    this.enLinea = true;
    this.escriturasHastaElCorte = undefined;
    const esperando = this.lotesSinEnviar;
    this.lotesSinEnviar = [];
    esperando.forEach((lote) => {
      this.nube.aplicar(lote);
    });
  }

  /** Los lotes que esperan a la conexión. */
  get pendientes(): number {
    return this.lotesSinEnviar.length;
  }

  /** Simula un proceso que se apaga antes de enviar lo que quedó retenido (MOVI-10.13), y deja el canal listo otra vez. */
  perderLoNoEnviadoYReconectar(): void {
    this.lotesSinEnviar = [];
    this.escriturasHastaElCorte = undefined;
    this.enLinea = true;
  }

  leer(ruta: string): Promise<DocumentoDeLaNube | undefined> {
    return this.siHayConexion(() => this.nube.documento(ruta));
  }

  listar(coleccion: string): Promise<readonly DocumentoDeLaNube[]> {
    return this.siHayConexion(() => this.nube.coleccion(coleccion));
  }

  escribir(cambios: readonly CambioEnLaNube[]): Promise<ResultadoDeEscribir> {
    if (this.escriturasHastaElCorte === 0) {
      this.enLinea = false;
    }
    if (this.escriturasHastaElCorte !== undefined && this.escriturasHastaElCorte > 0) {
      this.escriturasHastaElCorte -= 1;
    }
    if (!this.enLinea) {
      this.lotesSinEnviar.push(cambios);
      return Promise.resolve('en cola');
    }
    this.nube.aplicar(cambios);
    return Promise.resolve('confirmado');
  }

  reclamar(ruta: string, estado: { readonly de: string; readonly a: string }): Promise<boolean> {
    return this.siHayConexion(() => {
      const actual = this.nube.documento(ruta);
      if (actual?.campos['estado'] !== estado.de) {
        return false;
      }
      this.nube.aplicar([{ ruta, campos: { ...actual.campos, estado: estado.a } }]);
      return true;
    });
  }

  oir(coleccion: string, oyente: (documentos: readonly DocumentoDeLaNube[]) => void): () => void {
    return this.nube.oir(coleccion, oyente);
  }

  /** Sin conexión, leer falla como el SDK sin caché: el que llama decide qué hace con el móvil sin red. */
  private siHayConexion<T>(accion: () => T): Promise<T> {
    return this.enLinea ? Promise.resolve(accion()) : Promise.reject(new Error('Sin conexión con la nube'));
  }
}
