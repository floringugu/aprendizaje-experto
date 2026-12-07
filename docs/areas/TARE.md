# TARE: tareas, examen final y nivel experto

Archivo del área: qué se decidió al implementarla y cómo fue. Se crea en la primera conversación del área copiando esta plantilla a `docs/areas/<ÁREA>.md`, y se completa al cerrarla (docs/plan.md §16, etapa 4).

El relevo de una conversación del área no va en este fichero: va en `reports/relevo.md` de su checkout, fuera de git (docs/plan.md §5, «Relevo»).

El fichero se crea en el ticket `tare-datos-pantallas`, que es el primero que lo necesita; `tare-cierre` y `tare-examen-cierre` lo completan al cerrar el área.

## Mecanismo

Dominio puro: sin paso de mecanismo. Las pantallas del examen final y del nivel experto las hace `tare-examen-pantallas`, con la maqueta de `docs/areas/TARE/maquetas/`.

### Los datos de la maqueta en las consultas (ticket `tare-datos-pantallas`, 07-12-2026)

La maqueta aprobada enseña cosas que las consultas de TARE no daban. Se añadieron como campos de los tipos que ya devolvían, sin método nuevo de `Aplicacion`:

- `CorreccionDelExamen` (extiende `CorreccionDePregunta`): `enunciado` y `respuesta?`; y, en cada criterio de `CorreccionDePregunta`, `nivelQueBasta?`. El tipo aparte deja a la práctica (`CorreccionDeAbierta`, RECU) y a `tests/aceptacion/` sin tocar; `tare-examen-pantallas` usa `CorreccionDelExamen`. El nivel que basta se guarda en `CriterioCorregido` (lo pone `juntarPasadas` y lo persiste `persistencia-examen.ts`), porque el examen no se conserva tras la entrega.
- `NivelExperto`: `examenesAprobados` (fecha, acierto y porcentaje) y `regla` (exámenes requeridos, acierto para aprobar y separación mínima en meses, de `config/parametros/`).
- `ResultadoDelExamen`: `aciertoParaAprobar` y, en cada pregunta, `respondida` (una «Sin responder» es `fallada` con `respondida: false`).
- `ExamenPresentado`: `respuesta?` en cada pregunta.
- `Falta`: `abiertas`, `minimo` y `maximo` en `abiertas_fuera_de_proporcion`, y `examenDel` en `repite_enunciado_de_examen_anterior`.

## Interfaces descartadas y por qué

- **Elegida:** campos opcionales o nuevos en los tipos que ya devuelven las consultas.
- **Descartada:** un método nuevo de `Aplicacion` que junte los datos de las pantallas. Motivo: cada dato tiene ya su consulta, y el método habría obligado a tocar `src/aplicacion/comun/aplicacion.ts`, de otro carril, y a que las pantallas juntaran dos llamadas por página.

## Deuda pagada

Ninguna. El ticket solo añade campos a los tipos de las consultas. La revisión de código anotó `D-TARE-3` a `D-TARE-10`.

## Mutación

La mutación entera no se pasó en local; la CI pasa la incremental (ticket `tare-datos-pantallas`, 07-12-2026). Los datos nuevos tienen test unitario cada uno, con valores concretos.

## Bloqueos de los hooks

`make bloqueos A=TARE` (07-12-2026): el registro no tiene anotaciones con esta área en curso.
