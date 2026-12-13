import type {
  CambioEnLaNube,
  DocumentoDeLaNube,
  Nube,
  ResultadoDeEscribir,
} from '../../../src/aplicacion/movil/nube.ts';
import type { Firestore } from './movil-reglas.ts';

// La nube del emulador de Firestore vista como el puerto `Nube` de la app, con la cuenta que dé el contexto: la app del móvil
// de MOVI-1.2 escribe y lee de verdad contra las reglas de `firebase/firestore.rules`, sin pasar por la nube de memoria.

type Campos = Readonly<Record<string, unknown>>;

function comoDocumento(ruta: string, campos: Campos | undefined): DocumentoDeLaNube | undefined {
  return campos === undefined ? undefined : { ruta, campos };
}

function masAntiguosAntes(una: DocumentoDeLaNube, otra: DocumentoDeLaNube): number {
  const [antes, despues] = [una.campos['creada'], otra.campos['creada']];
  return typeof antes === 'number' && typeof despues === 'number' ? antes - despues : 0;
}

export class NubeDelEmulador implements Nube {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  conectada(): boolean {
    return true;
  }

  async leer(ruta: string): Promise<DocumentoDeLaNube | undefined> {
    const documento = await this.db.doc(ruta).get();
    return documento.exists ? comoDocumento(ruta, documento.data()) : undefined;
  }

  async listar(coleccion: string): Promise<readonly DocumentoDeLaNube[]> {
    const documentos = await this.db.collection(coleccion).get();
    return documentos.docs
      .map((documento) => ({ ruta: documento.ref.path, campos: documento.data() }))
      .sort(masAntiguosAntes);
  }

  async escribir(cambios: readonly CambioEnLaNube[]): Promise<ResultadoDeEscribir> {
    const lote = this.db.batch();
    cambios.forEach((cambio) => {
      const referencia = this.db.doc(cambio.ruta);
      if (cambio.campos === undefined) {
        lote.delete(referencia);
      } else {
        lote.set(referencia, cambio.campos);
      }
    });
    await lote.commit();
    return 'confirmado';
  }

  reclamar(ruta: string, estado: { readonly de: string; readonly a: string }): Promise<boolean> {
    const referencia = this.db.doc(ruta);
    return this.db.runTransaction(async (transaccion) => {
      const actual = await transaccion.get(referencia);
      if (actual.data()?.['estado'] !== estado.de) {
        return false;
      }
      transaccion.update(referencia, { estado: estado.a });
      return true;
    });
  }

  oir(coleccion: string, oyente: (documentos: readonly DocumentoDeLaNube[]) => void): () => void {
    return this.db.collection(coleccion).onSnapshot((instantanea) => {
      oyente(instantanea.docs.map((documento) => ({ ruta: documento.ref.path, campos: documento.data() })));
    });
  }
}
