---
fase: aceptacion
area: MOVI
depende: [specs-movil, arnes-movil]
toca: [tests/aceptacion/pasos/movil*.ts, tests/aceptacion/soporte/, config/en-rojo/MOVI-*, docs/tickets/movil-pasos.md, src/aplicacion/movil/, src/aplicacion/comun/, src/aplicacion/recu/preguntas-abiertas.ts, src/dominio/comun/unidades.ts, docs/deuda-diseno.md]
estado: hecho
---
# MOVI: los pasos de los escenarios de la app del móvil

**Qué:** escribe los pasos de `features/movil.feature` contra la lógica y el servicio del PC, no contra la app: la sincronización con la nube (lo que sube, lo que baja y la copia que se recupera), la cola de la IA (la espera con el PC apagado, el orden, una sola vez y los errores), la corrección de las preguntas abiertas que llega por la cola, el PDF que sube en trozos y el borrador que vuelve (MOVI-9), la revisión en el móvil y las decisiones que el servicio aplica sin la IA (MOVI-10), y qué avisos locales hay que programar a partir de los repasos de hoy y del bucle. La nube entra por un doble en memoria del puerto de Firestore. Los escenarios de MOVI-1, que son las reglas de seguridad, se prueban contra el emulador de Firestore con `@firebase/rules-unit-testing`, que instala `arnes-movil` (respuesta del dueño a la duda de las reglas de `docs/tickets/specs-movil.md`). Los escenarios que fallen porque falta el código van a `config/en-rojo/`.

**Hecho cuando:** cada escenario MOVI tiene sus pasos, sin ninguno indefinido; los que esperan al código están en `config/en-rojo/`; y `npm run tickets` y la comprobación de la fase aceptacion dan verde.

**Leer primero:** `features/movil.feature`; `docs/areas/MOVI.md`; «## Dudas» de `docs/tickets/specs-movil.md`; `tests/aceptacion/soporte/mundo.ts`; los pasos de la revisión del material de MATE-4 (`git grep -n "revisión del material" -- tests/aceptacion/pasos/`); y los pasos de las preguntas abiertas de RECU-7 (`git grep -n -i "pregunta abierta" -- tests/aceptacion/pasos/`).

## Por qué

Lo pide el orden de fases (plan §6): los escenarios de `specs-movil` necesitan pasos antes de la impl.

## Decisiones del dueño (08-12-2026)

1. **Las pantallas del móvil no se prueban con Cucumber**: lo nativo se revisa en Expo web y en el móvil del dueño (decisión 6 de `docs/tickets/arnes-movil.md`). Los pasos prueban la lógica compartida y el servicio del PC. _(11-12-2026: «el servidor» pasa a ser el servicio del PC que oye la cola de Firestore; decisiones del 11-12-2026 de `docs/tickets/specs-movil.md`.)_

## Dudas

**¿Quién instala Java y el jar del emulador de Firestore en la CI y en la carpeta del dueño?** Respuesta (dueño, 13-12-2026): Opción 1: se abre un ticket del arnés, `arnes-emulador-firestore`, que hace que la CI instale Java y guarde el `.jar` del emulador en caché, y que `make check` arranque el emulador. En el PC, Java 17 ya está instalado (13-12-2026, `~/.bashrc.d/android.sh`); el carril le da en un bloque `sh` la orden que descarga el `.jar`. Mientras tanto, las pruebas de las reglas siguen marcadas en rojo.

- **Hallazgo.** Los pasos de MOVI-1 (`tests/aceptacion/soporte/movil-reglas.ts`) abren el emulador de Firestore con las reglas reales de `firebase/firestore.rules`. En esta máquina Java 25 está instalado, pero el jar `cloud-firestore-emulator-v1.22.0.jar` no se pudo bajar, y `.github/workflows/puerta.yml` no instala Java ni cachea el jar. Sin eso, los escenarios MOVI-1 no pueden pasar en la CI cuando `movil-reglas` los lleve a verde.
- **Propuesta (recomendada).** Un ticket `ARNES` (`arnes-emulador-firestore`) que añada a `puerta.yml` `actions/setup-java` y la caché del jar, y a `make check` el arranque del emulador con `firebase emulators:exec`. Los escenarios de MOVI-1 se quedan en `config/en-rojo/` hasta entonces.
- **Alternativa.** Probar las reglas con un doble en memoria que lea `firestore.rules`: no hace falta Java, pero no prueba las reglas de verdad, que es lo que pide MOVI-1.

**¿Está bien el diseño de apagar el servicio del PC antes de responder una pregunta abierta y arrancarlo al «llegar su resultado» (MOVI-3.5)?** Respuesta (dueño, 13-12-2026): Opción 1: dejarlo como está. En MOVI-3.2 y 3.3 el servicio del PC sigue apagado mientras la persona responde y se arranca un momento cuando «llega su resultado»; en MOVI-3.5 el servicio está en marcha y la IA de prueba retiene la corrección hasta ese paso. La spec ya define «PC apagado» como el servicio parado (`features/movil.feature:99-100`).

- **Hallazgo.** Para que la corrección llegue «cuando vuelve el PC», `tests/aceptacion/pasos/movil-preguntas-abiertas.ts` deja el servicio apagado mientras la persona responde y lo arranca en el paso de «su resultado llega», de modo que la corrección sale por la cola de la nube y no por el camino directo.
- **Propuesta (recomendada).** Dejarlo así: es la única forma de que el escenario distinga la cola de la corrección directa sin tocar el doble de la nube.
- **Alternativa.** Un doble de la nube con la bandera «PC apagado» propia, más explícita pero con más código en `soporte/`.
