# Hoja de ruta de RSVP in Ink

Este documento ordena el camino del prototipo, que corre entero en el navegador, hacia la plataforma de producción que describe la [arquitectura](ARCHITECTURE.md). Cada fase tiene criterios de salida que se pueden comprobar con una prueba o con una inspección; ninguna se da por terminada sin ellos. Las fases 1 a 6 describen trabajo que **no se ha hecho**: es un plan, no un estado.

## Situación actual

| Área | Hoy | Falta para producción |
|---|---|---|
| Datos | `localStorage` e IndexedDB del navegador, con revisión por registro | PostgreSQL con Prisma y versión por registro ([ADR 0003](adr/0003-datos-consistencia-y-zonas-horarias.md)) |
| Cuentas | Ninguna | Better Auth y autorización por propietario ([ADR 0005](adr/0005-autenticacion-y-autorizacion-del-organizador.md)) |
| Publicación | Simulada: la vista previa lee el borrador | Revisión publicada inmutable y ruta pública |
| Respuestas | Se guardan en el mismo navegador | Enlace personal con token y escritura atómica ([ADR 0004](adr/0004-tokens-de-respuesta-y-privacidad-de-invitaciones.md)) |
| Pases con QR | Identificadores opacos válidos solo en el mismo navegador | Verificación en el servidor por el organizador |
| Imágenes | URL de datos en IndexedDB, hasta 7 000 000 caracteres | Almacenamiento privado con direcciones temporales ([ADR 0006](adr/0006-imagenes-del-organizador-y-correo-opcional.md)) |
| Correo | Ninguno | Adaptador opcional para invitaciones y mensajes de cuenta |
| Plantillas | Siete | Decidir cuántas salen en la primera versión |
| Accesibilidad | axe, teclado y punteros | Lector de pantalla y dispositivos físicos con cámara |

## Fase 0. Prototipo en el navegador (hecha)

Alcance: siete plantillas, editor de datos con resolución de horas, estudio visual, micrositio con RSVP simulado, panel del organizador (invitados, mesas, agenda y presupuesto), pases con QR, exportaciones y documentación.

Salida cumplida: ESLint y TypeScript sin errores y los 17 scripts de prueba pasan; sin peticiones a otros orígenes; todo lo guardado se valida con un esquema versionado.

## Fase 1. Servidor, datos y cuentas

Alcance:
- Next.js en modo servidor, con PostgreSQL y Prisma en el equipo de desarrollo mediante Docker Compose.
- Esquema, migraciones y una semilla con un evento de ejemplo.
- Cuentas de organizador con Better Auth y su adaptador de Prisma.
- Capa de acceso a datos solo del servidor, por la que pasa toda lectura y escritura.
- CI con un servicio de PostgreSQL.

Criterios de salida:
- Las migraciones se aplican desde una base vacía y una prueba compara el esquema resultante con el modelo.
- Una prueba falla si un componente de cliente importa la capa de acceso a datos.
- Una prueba con dos cuentas comprueba que la cuenta B no puede leer, cambiar ni eliminar el evento de la cuenta A y recibe la misma respuesta que ante un evento inexistente.
- Sin sesión, toda Server Action y todo Route Handler protegido rechaza la solicitud; la prueba recorre la lista completa generada del código.
- El límite de frecuencia del inicio de sesión funciona con dos instancias del servidor (almacenamiento en la base).

## Fase 2. Eventos, diseño y publicación

Alcance:
- Crear, editar, duplicar, archivar y restaurar eventos con control de versión.
- Resolución de horas en el servidor con Temporal, con la zona IANA guardada y el instante UTC derivado.
- Diseño de la invitación validado en el servidor con los mismos límites del prototipo (20 capas, 2 imágenes).
- Revisiones publicadas y ruta pública `/i/[slug]` que lee la última revisión.

Criterios de salida:
- Dos guardados simultáneos con la misma versión dejan un éxito y un conflicto explícito.
- Vectores de prueba en zonas con y sin cambio de horario, incluidas una hora inexistente y una repetida, dan el mismo resultado en navegador y servidor.
- La ruta pública de un borrador, de un evento archivado o de un evento inexistente responde 404 con el mismo cuerpo, y la de un evento publicado muestra la revisión publicada, no el borrador.
- Las rutas privadas del organizador llevan `X-Robots-Tag: noindex`.

## Fase 3. Invitados, tokens y respuestas

Alcance:
- Invitados, mesas, agenda y presupuesto en el servidor, con importación y exportación CSV (ya existe en el prototipo la neutralización de fórmulas).
- Tokens de respuesta, su huella, revocación y rotación.
- Ruta `/rsvp/[token]` con datos mínimos, límite de frecuencia y respuesta atómica.

Criterios de salida:
- El token tiene al menos 128 bits de un generador criptográfico y la base solo contiene huellas: una prueba busca el valor en claro en todas las tablas y no lo encuentra.
- Cincuenta envíos simultáneos del mismo invitado dejan una sola fila de respuesta y ningún error sin tratar.
- Un token revocado, rotado o inexistente recibe la misma respuesta.
- Toda ruta con token lleva `X-Robots-Tag: noindex` y `Referrer-Policy: no-referrer`, y los registros del servidor no contienen tokens.
- El límite de frecuencia detiene un barrido de tokens en una prueba con intentos repetidos.

## Fase 4. Pases con QR, imágenes y correo

Alcance:
- Pases con un token propio, distinto del de respuesta, y registro de llegada por un organizador autenticado.
- Subida de imágenes con validación, recodificación y almacenamiento privado ([ADR 0006](adr/0006-imagenes-del-organizador-y-correo-opcional.md)).
- Adaptador de correo para mensajes de cuenta y, de forma opcional, invitaciones.

Criterios de salida:
- Un pase de otro evento, ya usado o revocado se rechaza, y el registro de llegada es idempotente.
- Se rechazan archivos SVG, ejecutables, corruptos o por encima del límite, y la imagen almacenada no conserva metadatos de ubicación (prueba con una fotografía con coordenadas).
- Una solicitud sin firma al almacenamiento recibe 403 y una dirección temporal vencida deja de funcionar.
- Con el adaptador de correo apagado, todo el flujo del evento funciona compartiendo enlaces manualmente.

## Fase 5. Endurecimiento y operación

Alcance:
- Política de seguridad de contenido y encabezados de seguridad.
- Auditoría de dependencias con umbral en CI, escaneo de secretos y acciones fijadas por *commit*.
- Copias de seguridad de la base y prueba de restauración.
- Registros estructurados sin datos personales ni tokens y alertas de errores del servidor.
- Presupuesto de rendimiento y prueba de carga de la ruta de respuesta.
- Plazo de retención y eliminación de eventos archivados.

Criterios de salida:
- La restauración de una copia en un entorno vacío se ejecuta y se registra su duración.
- La ruta de respuesta sostiene la carga prevista sin errores y las páginas públicas cumplen LCP de 2,5 s o menos, INP de 200 ms o menos y CLS de 0,1 o menos en las mediciones de laboratorio.
- La auditoría de dependencias no deja vulnerabilidades altas ni críticas sin tratar.
- La eliminación de un evento retira filas e imágenes, y una prueba lo comprueba.

## Fase 6. Revisión humana

Alcance: revisión con lector de pantalla, lectura de QR con cámaras de dispositivos físicos, revisión editorial de los textos en ambos idiomas, prueba de usabilidad con personas que organizan eventos y revisión del aviso de privacidad por una persona calificada.

Criterios de salida: los hallazgos críticos están corregidos y las limitaciones restantes quedan registradas en [QA.md](QA.md).

## Preguntas abiertas

1. ¿Cuántas de las siete plantillas salen en la primera versión? La especificación pedía tres.
2. ¿Qué métodos de acceso tendrán los organizadores: correo y contraseña, enlace por correo o un proveedor externo? Los dos primeros dependen del adaptador de correo.
3. ¿Qué alojamiento tendrá la aplicación? El diseño solo exige un proceso Node, PostgreSQL y almacenamiento de objetos privado.
4. ¿Se conserva la demostración estática del prototipo cuando exista el servidor? Conservarla obliga a mantener una capa de repositorio con dos implementaciones.
5. ¿Habrá un aforo total por evento? Hoy solo existen límites por invitado; un aforo total exigiría un bloqueo sobre el evento ([ADR 0003](adr/0003-datos-consistencia-y-zonas-horarias.md)).
6. ¿Qué plazo de retención se aplicará a los eventos archivados y a las listas de invitados?
7. ¿Qué licencia tendrá el código? Resuelto el 27 de diciembre de 2026: licencia MIT (archivo `LICENSE`).

## Definición de terminado de una fase

Los criterios de salida se comprueban y quedan pruebas en CI en verde, la documentación y los ADR reflejan lo construido, no hay secretos en el repositorio ni en el paquete del navegador, y las limitaciones que quedan están escritas en [QA.md](QA.md).
