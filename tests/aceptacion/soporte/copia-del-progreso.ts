/**
 * Lo que dice el texto de un `progreso.json` (el formato está en `src/aplicacion/comun/persistencia.ts`). Los pasos de MOVI lo
 * leen como JSON y no a través de la app: así miran la copia de la nube sin depender de lo que aún no está implementado.
 */
interface IntentoEnLaCopia {
  readonly objetivo: string;
}
interface DominioEnLaCopia {
  readonly intentos?: readonly IntentoEnLaCopia[];
  readonly cambiosDominado?: readonly { readonly objetivo: string; readonly dominado: boolean }[];
  readonly cambiosFase?: readonly { readonly nueva: string }[];
  readonly repasos?: { readonly items?: readonly { readonly item: string; readonly fecha: string }[] };
}
interface ProgresoEnLaCopia {
  readonly dominios?: Readonly<Record<string, DominioEnLaCopia>>;
}

function dominioEnLaCopia(texto: string, dominio: string): DominioEnLaCopia {
  const progreso = JSON.parse(texto) as ProgresoEnLaCopia;
  return progreso.dominios?.[dominio] ?? {};
}

/** Cuántos intentos del objetivo tiene la copia. */
export function intentosEnLaCopia(texto: string, dominio: string, objetivo: string): number {
  return (dominioEnLaCopia(texto, dominio).intentos ?? []).filter((intento) => intento.objetivo === objetivo).length;
}

/** El objetivo está dominado en la copia: su último cambio de dominado lo dice. */
export function dominadoEnLaCopia(texto: string, dominio: string, objetivo: string): boolean {
  const cambios = (dominioEnLaCopia(texto, dominio).cambiosDominado ?? []).filter(
    (cambio) => cambio.objetivo === objetivo,
  );
  return cambios.at(-1)?.dominado ?? false;
}

/** La fase en que dejó la copia al dominio, o `undefined` si nunca cambió de fase. */
export function faseEnLaCopia(texto: string, dominio: string): string | undefined {
  return dominioEnLaCopia(texto, dominio).cambiosFase?.at(-1)?.nueva;
}

/** La fecha (`AAAA-MM-DD`) del repaso programado de un ítem en la copia. */
export function repasoEnLaCopia(texto: string, dominio: string, item: string): string | undefined {
  const fila = dominioEnLaCopia(texto, dominio).repasos?.items?.find((repaso) => repaso.item === item);
  return fila?.fecha.slice(0, 'AAAA-MM-DD'.length);
}
