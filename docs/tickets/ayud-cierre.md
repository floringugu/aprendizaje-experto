---
fase: impl
area: AYUD
depende: [PANT, mast-pasos-fase-avanzada, ayud-pasos, ayud, ayud-ajuste, ayud-primera-sesion, ayud-pantallas, ayud-autoexplicacion, ayud-pasos-argumentos, ayud-exploracion-un-problema, ayud-pasos-un-problema, BUCL, ayud-pasos-cierre-argumentos]
toca: [src/, tests/unidad/, config/cerradas/AYUD, config/en-rojo/AYUD-*, docs/areas/AYUD.md, docs/areas/AYUD/, docs/tickets/ayud-cierre.md, docs/deuda-diseno.md]
estado: abierto
---
# AYUD: cerrar el área

**Qué:** los pasos de cierre del plan §16 para AYUD (`git grep -n "^## 16" -- docs/plan.md`). Comprueba con BUCL cerrada que pasan los 12 escenarios que necesitan el bucle semanal (AYUD-1.2, 1.3, 2.1 a 2.7, 5.6, 7.3 y 8.12) y borra sus ficheros de `config/en-rojo/`; si alguno falla, lo arregla. Haz lo mismo con los escenarios que `ayud-pasos-argumentos` dejó en rojo por el código, de los ocho cuyos pasos corrigió (AYUD-4.1, 4.4, 5.1, 5.2, 7.1, 8.1, 8.5 y 8.13): sus motivos están en las «## Dudas» de ese ticket. Pasa `revisor-codigo`, `revisor-evidencia` y `make mutacion` sobre lo de AYUD, y revisa las pantallas de AYUD contra su maqueta. Escribe `docs/areas/AYUD.md` con la plantilla de áreas, juntando la sección «## Diseño» de cada parte (`ayud`, `ayud-ajuste`, `ayud-primera-sesion`, `ayud-pantallas` y `ayud-autoexplicacion`). Decide las partidas de AYUD que queden en `docs/deuda-diseno.md`: se pagan o se quedan anotadas, con su porqué. Termina con `make cerrar-area A=AYUD` y `config/cerradas/AYUD`.

**Hecho cuando:** no queda ningún fichero `AYUD-*` en `config/en-rojo/`; `make cerrar-area A=AYUD` y `make check` dan verde; `docs/areas/AYUD.md` está escrito; y el PR que crea `config/cerradas/AYUD` está fusionado por el dueño, porque esa carpeta tiene dueño (`.github/CODEOWNERS`).

**Leer primero:** el plan §16 (`git grep -n "^## 16" -- docs/plan.md`); `docs/tickets/pant-cierre.md` y `pant-pasos-temas-listo.md` (cómo se cerró PANT); «## Diseño» de los cinco tickets de AYUD; la plantilla de áreas (plan §16, etapa 4) y un área ya cerrada como modelo, `docs/areas/PANT.md`.

## Por qué

Doce escenarios de AYUD se comprueban con el bucle semanal (`ejecutarBucle`, `tests/aceptacion/soporte/acciones.ts:240` y `:275`), que es de BUCL. La regla la escribe `ayud-ajuste`, pero solo se ve en verde con el bucle hecho; por eso el cierre espera a BUCL (decisión 3 de `docs/tickets/ayud.md`, 06-12-2026).

## Decisiones del dueño (06-12-2026)

1. **Los 12 escenarios del bucle salen del rojo aquí**, con BUCL cerrada (decisión 3 de `docs/tickets/ayud.md`).
2. **`docs/areas/AYUD.md` lo escribe solo este ticket**, juntando el diseño que cada parte dejó en el suyo, para que ningún carril comparta ese fichero.
