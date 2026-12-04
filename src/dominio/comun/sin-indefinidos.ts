// Con `exactOptionalPropertyTypes`, un campo opcional sin valor se omite: no se pone a `undefined`, porque
// `{ campo: undefined }` no cabe en `{ campo?: T }`. Esta es la única función que lo hace, para no repetir en
// cada objeto el ternario que omite el campo.

/** Las claves de `T` cuyo valor puede ser `undefined`. */
type ClavesQuePuedenFaltar<T> = { [Clave in keyof T]-?: undefined extends T[Clave] ? Clave : never }[keyof T];

/** `T` con los campos que pueden valer `undefined` convertidos en opcionales, sin `undefined` en su tipo. */
export type SinIndefinidos<T> = { [Clave in Exclude<keyof T, ClavesQuePuedenFaltar<T>>]: T[Clave] } & {
  [Clave in ClavesQuePuedenFaltar<T>]?: Exclude<T[Clave], undefined>;
};

/**
 * Una copia de `campos` sin los que valen `undefined`; los demás, también `null`, `0`, `''` y `false`, se
 * quedan tal cual. No copia en profundidad: solo mira el primer nivel. Dos límites del tipo: ensancha los
 * literales (`tipo: 'item'` sale como `string`), así que sirve con valores ya tipados; y no se reparte sobre
 * una unión, así que con una unión se pasa solo el campo opcional y se esparce sobre el resto.
 */
export function sinIndefinidos<T extends object>(campos: T): SinIndefinidos<T> {
  return Object.fromEntries(Object.entries(campos).filter(([, valor]) => valor !== undefined)) as SinIndefinidos<T>;
}
