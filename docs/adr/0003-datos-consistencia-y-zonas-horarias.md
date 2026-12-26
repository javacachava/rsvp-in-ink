# ADR 0003: datos, consistencia y zonas horarias

- **Estado:** Aceptada como diseño; no implementada.
- **Fecha:** 2026-12-26

## Contexto

En el prototipo, el navegador guarda el borrador y las respuestas en `localStorage` y el resto en IndexedDB. Cada base compara una revisión dentro de la transacción de escritura, pero `localStorage` no ofrece transacciones y nada se comparte entre dispositivos. Un producto real enfrenta tres problemas que ninguna prueba de interfaz resuelve:

- **Actualizaciones perdidas:** el organizador abre el evento en dos pestañas o dos dispositivos y la segunda escritura pisa la primera sin avisar.
- **Respuestas duplicadas:** el invitado pulsa dos veces, o reenvía desde dos dispositivos, y el sistema registra dos respuestas.
- **Fechas incorrectas:** un evento a las 02:30 el día del cambio de horario puede no existir o ocurrir dos veces, y un instante UTC guardado sin la zona pierde lo que el organizador quiso decir.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **PostgreSQL con Prisma** | Claves únicas, claves foráneas con cascada y transacciones expresan las reglas del dominio; cliente tipado desde el esquema y adaptador para Better Auth | El esquema y las migraciones son un proceso más que mantener |
| PostgreSQL con un constructor de consultas o SQL directo | Control total de las consultas | Más código repetido y tipos escritos a mano |
| Base de documentos | Esquema flexible para el diseño de la invitación | Las unicidades por evento y la cascada de borrado quedan en el código de la aplicación |
| SQLite embebida | Operación mínima | Una sola escritura a la vez y alojamiento que dificulta varias instancias |

## Decisión

1. **PostgreSQL es la fuente de verdad** y las reglas viven también en la base: claves únicas, claves foráneas con cascada y restricciones `CHECK` en las migraciones para los rangos (acompañantes entre 0 y 10, capacidad de mesa mayor que 0). Zod valida la entrada, pero la base es la última defensa.
2. **Identificadores opacos.** UUID para todas las entidades, no secuenciales.
3. **Versión por registro** (`version`) en `event` e `invitation`. Una actualización incluye la versión que vio el usuario en la condición (`WHERE id = $1 AND version = $2`) y la incrementa; si no afecta ninguna fila, la acción devuelve un conflicto que la interfaz explica. Es el equivalente del número de revisión del prototipo.
4. **Respuesta idempotente.** `rsvp` tiene una clave única por `guest_id`, y la escritura es un `INSERT ... ON CONFLICT DO UPDATE`: la documentación de PostgreSQL garantiza que ese resultado es atómico incluso con alta concurrencia. Se usa `upsert` de Prisma, que desde la versión 4.6.0 usa el `upsert` nativo de la base cuando es posible; si la prueba de concurrencia muestra violaciones de unicidad, se pasa a SQL parametrizado con `$executeRaw`.
5. **Los límites por respuesta son comprobaciones de una fila** (acompañantes dentro del máximo del invitado y del evento) y no necesitan aislamiento serializable. Si se agrega un **aforo total** del evento ([pregunta abierta 5](../ROADMAP.md#preguntas-abiertas)), dos respuestas simultáneas podrían pasar cada una la comprobación, porque PostgreSQL usa por defecto el aislamiento `READ COMMITTED`. En ese caso la comprobación se hace dentro de una transacción interactiva `Serializable` con reintento, o con un bloqueo de la fila del evento.
6. **Tiempo: fecha local, zona y instante.** Se guardan `local_date`, `local_time`, `time_zone` (zona IANA) y `occurrence` (`EARLIER`, `LATER` o nulo), y se deriva `starts_at` como `timestamptz`. PostgreSQL guarda internamente en UTC los valores con zona y no conserva la zona con la que se escribieron, por lo que el instante solo no basta: la intención del organizador es la hora local con su zona. Fecha y hora van como texto validado (`AAAA-MM-DD` y `HH:mm`) y no como `Date` de JavaScript, para evitar conversiones implícitas.
7. **Una sola resolución de horas.** El servidor usa la misma lógica Temporal del navegador con la opción `disambiguation: 'reject'`, que lanza un error cuando la hora local no existe o es ambigua, y exige `occurrence` cuando la hora se repite. Cuando cambie la base de datos de zonas horarias, un trabajo recalcula `starts_at` de los eventos futuros.
8. **Dinero como entero** en centavos (`amount_cents`, `bigint`).
9. **Migraciones solo hacia adelante**, revisadas una a una y aplicadas con una copia de seguridad previa.

## Consecuencias

- Todo cambio del esquema pasa por una migración y una prueba que compara el esquema con el modelo.
- La interfaz necesita un estado de conflicto: "otra pestaña modificó este evento" con la opción de recargar.
- El navegador y el servidor deben usar la misma versión de Temporal y los mismos vectores de prueba, o una hora válida en uno puede rechazarse en el otro.
- El cálculo de `starts_at` es un dato derivado: se puede reconstruir, y por eso no es la fuente de verdad.

## Verificación

- Dos guardados simultáneos con la misma versión producen un éxito y un conflicto.
- Cincuenta envíos simultáneos del mismo invitado dejan una sola fila y ningún error sin tratar.
- Vectores en zonas con y sin cambio de horario, con una hora inexistente y una repetida, coinciden en navegador y servidor.
- Si existe aforo total, una prueba lanza respuestas simultáneas por el último lugar y exige que el total nunca lo supere.

## Referencias

- PostgreSQL, [`INSERT`](https://www.postgresql.org/docs/current/sql-insert.html) (cláusula `ON CONFLICT`), [tipos de fecha y hora](https://www.postgresql.org/docs/current/datatype-datetime.html) y [aislamiento de transacciones](https://www.postgresql.org/docs/current/transaction-iso.html).
- Prisma, [transacciones](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) y [`upsert` nativo](https://www.prisma.io/blog/wnip-q4-2022-f66prwkjx72s).
- MDN, [`Temporal.ZonedDateTime.from`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/ZonedDateTime/from) y su opción `disambiguation`.
