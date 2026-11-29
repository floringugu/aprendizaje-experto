---
fase: aceptacion
area: INST
depende: []
toca: [tests/aceptacion/pasos/instrumentacion.ts, tests/aceptacion/pasos/instrumentacion-registros.ts, tests/aceptacion/pasos/instrumentacion-semanas.ts, tests/aceptacion/pasos/instrumentacion-contextos.ts, tests/aceptacion/pasos/instrumentacion-autoexplicaciones.ts, tests/aceptacion/pasos/instrumentacion-experimento.ts, tests/aceptacion/pasos/instrumentacion-personas.ts, tests/aceptacion/pasos/calibracion.ts, tests/aceptacion/pasos/calibracion-tarjetas.ts, tests/aceptacion/pasos/configuracion.ts, tests/aceptacion/soporte/calibracion.ts, tests/aceptacion/soporte/instrumentacion.ts, tests/aceptacion/soporte/instrumentacion-bucles.ts, tests/aceptacion/soporte/instrumentacion-semanas.ts, tests/aceptacion/soporte/escenario-instrumentacion.ts, tests/aceptacion/soporte/csv.ts, tests/aceptacion/soporte/experimento.ts, src/aplicacion/autoexplicaciones.ts, src/aplicacion/casos-de-autoexplicaciones.ts, src/aplicacion/aplicacion.ts, config/en-rojo/INST-*]
estado: hecho
---
# Pasos de los registros nuevos y de la comparación por semanas en INST

**Qué:** los pasos de los 20 escenarios de INST que hoy no tienen todos los suyos: uno de INST-1.3, los de INST-1.5 a 1.15 (las filas que specs añadió a los CSV: evaluaciones externas por criterio, autoexplicaciones, textos con comas, respuestas y estudio del experimento, siluetas, tarjetas enseñadas y tarjetas abiertas), los de INST-3.1 a 3.7 (la diferencia entre confianza y acierto, por semanas, antes y después de la primera pantalla) y los de INST-4.1. Son 67 pasos distintos. Va en un solo ticket porque `make check-aceptacion` no admite un escenario del área en curso con pasos sin definir. Los pasos van en ficheros por regla y el soporte nuevo, en `tests/aceptacion/soporte/instrumentacion.ts`, no en `contenido.ts`, `acciones.ts` ni `mundo.ts`. INST-2.2 pasa hoy sin que INST esté implementada: el ticket mira por qué. Si es porque la aplicación ya lo hace, queda sin fichero en `config/en-rojo/`; si su «Entonces» no comprueba nada, se corrige.

**Hecho cuando:** `make check-aceptacion` da verde en el carril (fase aceptacion, área INST): ninguno de los 26 escenarios de INST tiene pasos sin definir, `config/en-rojo/` tiene un fichero justo por cada escenario de INST que falla de verdad, y los que quedan fuera pasan.

**Leer primero:** `features/instrumentacion.feature:51` (INST-1.3), `:80-183` (INST-1.5 a 1.15), `:206` (regla INST-3) y `:288` (regla INST-4); `tests/aceptacion/pasos/instrumentacion.ts` y `tests/aceptacion/soporte/csv.ts`; `tests/aceptacion/pasos/calibracion.ts` y `configuracion.ts`; el plan §6, «Pendientes de un área cerrada», para `config/en-rojo/`.

## Detalle

- Comparte 7 pasos con las siluetas y las tarjetas de CALI: «que el mínimo de ítems de las pantallas de calibración configurado es N», «que la persona hizo desde el último bucle la prueba de retención de X de la semana N», «que el ítem X de X tiene una tarjeta «…»», «la persona abre la tarjeta de X», «respuestas.csv no gana ninguna fila», «que esa prueba incluye N ítems con una confianza de al menos el N % en su último intento anterior» y «que X tiene datos suficientes para su silueta». Van en `tests/aceptacion/pasos/calibracion.ts`, `configuracion.ts` y `tests/aceptacion/soporte/calibracion.ts`, que `cali-pasos` también tiene en `toca`: el que llegue segundo los encuentra definidos y no los repite (dos definiciones del mismo paso dejan el escenario ambiguo).
- Conviene abrirlo después de `cali-pasos`: reutiliza su soporte de siluetas, tarjetas y experimento en vez de escribir una versión mínima.

## Dudas

**¿Pueden las cifras de INST-1.9 cumplirse con un estudio real del experimento?** Respuesta: pendiente.
- **Hallazgo.** `features/instrumentacion.feature:112-121` pide que el ítem releído (I1) se vea 18,4 s y el recuperado (I2), 21 s. CALI-9.5 (`features/calibracion.feature:609`) dice que el ítem releído no se puede pasar antes de lo que tardó el recuperado anterior: si I1 va detrás de I2 en la pasada, su `estudio_ms` no baja de 21 000. Los pasos de INST-1.9 (`tests/aceptacion/pasos/instrumentacion-experimento.ts`) siguen el escenario tal cual; si la contradicción es real, el escenario no podría ponerse en verde.
- **Propuesta (recomendada).** Un ticket specs que cambie las cifras de INST-1.9 (la releída, 21 s o más, y la recuperada, menos) o diga que `estudio_ms` no cuenta la espera mínima. Se confirma al implementar CALI-9, cuando el experimento deje de estar «Sin implementar».
- **Alternativa.** Dejarlo hasta la etapa 4 de INST: si entonces el escenario no pasa, el carril impl crea el ticket specs.
