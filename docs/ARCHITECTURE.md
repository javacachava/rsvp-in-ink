# Arquitectura de RSVP in Ink

Este documento describe dos cosas y las mantiene separadas: el **prototipo** que existe hoy, una aplicación que corre entera en el navegador, y la **versión de producción** que se diseñó y no se construyó, una aplicación Next.js con servidor integrado, PostgreSQL y almacenamiento privado de imágenes. Cada sección indica a cuál de las dos se refiere. Las decisiones del diseño de producción están en los [ADR](adr), con las alternativas que se compararon.

Documentos relacionados: [hoja de ruta](ROADMAP.md), [decisiones (ADR)](adr), [especificación](SPEC.md) y los [documentos originales del prototipo](prototype).

## 1. Introducción y objetivos

**Qué es.** Una plataforma de invitaciones digitales y organización de eventos: el organizador elige una plantilla, edita el diseño, publica un micrositio, reúne las respuestas (RSVP) de los invitados y gestiona lista, mesas, agenda y presupuesto. Sirve para mostrar cómo se diseña un producto con datos personales de terceros, donde la privacidad de los invitados y la exactitud de las fechas pesan más que la apariencia.

**Objetivos de calidad**, por prioridad:

| Prioridad | Objetivo | Cómo se concreta |
|---|---|---|
| 1 | Privacidad de los invitados: solo el organizador del evento ve la lista y nadie adivina el enlace de otro | Autorización por propietario en el servidor ([ADR 0005](adr/0005-autenticacion-y-autorizacion-del-organizador.md)); tokens de alta entropía guardados como huella y páginas privadas sin indexar ([ADR 0004](adr/0004-tokens-de-respuesta-y-privacidad-de-invitaciones.md)) |
| 2 | Exactitud de fechas y respuestas: la hora correcta en la zona del evento y una sola respuesta por invitado, aunque se envíe dos veces | Fecha local, zona IANA e instante UTC; escritura atómica de la respuesta ([ADR 0003](adr/0003-datos-consistencia-y-zonas-horarias.md)) |
| 3 | Usable desde un móvil y accesible | Siete anchos de 320 a 1920 px, teclado, punteros y axe en las pruebas |
| 4 | Verificable sin servicios externos | El prototipo no requiere secretos, red ni cuentas ([ADR 0001](adr/0001-local-front-end.md)) |
| 5 | Mantenible | TypeScript estricto, esquemas Zod en cada frontera y pruebas de dominio y de interfaz |

**Fuera de alcance** (desde la [especificación](SPEC.md)): venta de entradas, pagos, editor de HTML arbitrario, automatización de SMS o WhatsApp y eventos de clientes reales sin autorización.

## 2. Restricciones

- **Datos ficticios.** Los eventos, los invitados y las respuestas del prototipo no representan personas ni eventos reales.
- **Sin servidor en el prototipo.** Se publica como exportación estática (`DEMO_BASE`) dentro del sitio del autor, que se aloja sin funciones de servidor. Por eso los micrositios y los pases del prototipo solo leen datos del mismo navegador.
- **Datos personales de terceros.** Una lista de invitados contiene nombres, restricciones alimentarias y mensajes. El diseño de producción trata esa lista como información privada del organizador desde la primera fase.
- **Fotografías de referencia.** Las fotografías de las plantillas tienen autoría y enlace en [licencias](licenses.md) y no representan eventos reales.
- **Node 24.** El prototipo y las pruebas usan esa versión.

## 3. Contexto y alcance

```mermaid
flowchart LR
  ORG["Organizador"] --> APP["RSVP in Ink: aplicación web"]
  INV["Invitado, con un enlace personal"] --> APP
  APP --> PG[("PostgreSQL")]
  APP --> ST[("Almacenamiento privado de imágenes")]
  APP -.-> MAIL["Proveedor de correo: opcional, apagado por defecto"]
```

*Producción (diseño).* El organizador entra con una cuenta. El invitado no tiene cuenta: llega por un enlace personal con un token y solo puede ver y corregir su propia respuesta. El correo es un adaptador opcional que permanece apagado en la demostración.

*Prototipo (hoy).* No existe nada a la derecha de la aplicación web: los datos están en `localStorage` e IndexedDB del navegador y el invitado de ejemplo responde en el mismo navegador.

## 4. Estrategia de solución

| Objetivo | Decisión | Decisión registrada |
|---|---|---|
| Probar el producto sin servidor | Aplicación Next.js que guarda todo en el navegador | [ADR 0001](adr/0001-local-front-end.md) |
| Un solo proyecto para interfaz y servidor | Route Handlers y Server Actions en el mismo proyecto Next.js, con una capa de acceso a datos solo del servidor | [ADR 0002](adr/0002-servidor-integrado-en-nextjs.md) |
| Datos consistentes y fechas exactas | PostgreSQL con Prisma, versión por registro, respuesta única por invitado y fecha local con zona IANA | [ADR 0003](adr/0003-datos-consistencia-y-zonas-horarias.md) |
| Respuestas privadas y sin adivinar | Token de 128 bits, solo su huella en la base, páginas sin indexar | [ADR 0004](adr/0004-tokens-de-respuesta-y-privacidad-de-invitaciones.md) |
| Que solo el organizador vea sus invitados | Better Auth y propiedad del evento verificada en el servidor | [ADR 0005](adr/0005-autenticacion-y-autorizacion-del-organizador.md) |
| Imágenes del organizador sin riesgos | Validación, recodificación, almacenamiento privado y direcciones temporales | [ADR 0006](adr/0006-imagenes-del-organizador-y-correo-opcional.md) |

**Trazabilidad con la especificación.** Cada criterio de aceptación tiene un lugar en el diseño y una prueba prevista:

| Criterio de aceptación | Dónde se cumple en el diseño | Prueba prevista |
|---|---|---|
| Crear, editar y previsualizar un evento | `event`, `invitation` y Server Actions con control de versión | Prueba de interfaz del recorrido completo |
| Publicar un evento | `publish_revision` y estado `PUBLISHED` | Prueba de que la vista pública muestra la revisión publicada |
| Responder desde un móvil | Ruta `/rsvp/[token]` con datos mínimos | Prueba a 390 px con axe |
| Corregir la respuesta | Una fila `rsvp` por invitado y escritura atómica | Prueba de concurrencia con respuestas simultáneas |
| Exportar la lista a CSV | Exportación autorizada y neutralización de fórmulas (ya existe en el prototipo) | Prueba de dominio y de interfaz |
| Otra cuenta no puede leer los invitados | Autorización por propietario en la capa de acceso a datos | Prueba con dos cuentas que intenta leer y escribir el evento ajeno |
| Un borrador no es público | La ruta pública responde 404 si el evento no está publicado | Prueba de ruta pública y de encabezados |
| La fecha es correcta en la zona del evento | Fecha local, zona IANA e instante UTC derivado | Vectores de prueba en zonas con cambio de horario |

## 5. Vista de bloques

### 5.1 Prototipo (hoy)

```mermaid
flowchart TB
  subgraph NAV["Navegador: todo el prototipo"]
    RUT["Rutas: inicio, panel, edición, vista previa, invitación y RSVP de ejemplo"]
    COMP["Componentes: editor, estudio visual, micrositio, panel, mesas, pases y lector de QR"]
    DOM["lib/domain.ts: validación con Zod, horas con Temporal y CSV"]
    ORGDB["lib/organizer-db.ts"]
    DESDB["lib/design-db.ts"]
    GALDB["lib/gallery-db.ts"]
  end
  LS[("localStorage: borradores y respuestas")]
  IDB[("IndexedDB: tres bases, una entrada por evento")]
  RUT --> COMP
  COMP --> DOM
  COMP --> ORGDB
  COMP --> DESDB
  COMP --> GALDB
  DOM --> LS
  ORGDB --> IDB
  DESDB --> IDB
  GALDB --> IDB
```

El estado de cada evento se divide en cuatro piezas que se guardan por separado: el borrador con sus respuestas en `localStorage` y, en IndexedDB, los datos del organizador, el diseño y la galería, cada uno con su número de revisión. Cada escritura en IndexedDB compara la revisión esperada dentro de la transacción y avisa si otra pestaña ya cambió el dato. La clave `localStorage` no ofrece transacciones, así que ahí el cambio entre pestañas solo se detecta de forma optimista.

### 5.2 Producción (diseño)

```mermaid
flowchart LR
  B["Navegador: interfaz React 19"]
  subgraph N["Aplicación Next.js: un solo proyecto"]
    RSC["Server Components y Route Handlers"]
    SA["Server Actions"]
    AUTH["Better Auth"]
    DAL["Capa de acceso a datos: solo servidor, con sesión y autorización"]
  end
  PG[("PostgreSQL con Prisma")]
  S3[("Almacenamiento privado S3")]
  MAIL["Adaptador de correo opcional"]
  B -->|"HTTPS"| RSC
  B -->|"HTTPS"| SA
  RSC --> DAL
  SA --> DAL
  AUTH --> DAL
  DAL --> PG
  DAL --> S3
  DAL -.-> MAIL
```

Toda lectura y escritura pasa por la capa de acceso a datos. Esa capa es la única que importa el cliente de base de datos, comprueba la sesión y verifica que el evento pertenezca al usuario antes de devolver o cambiar nada. Una Server Action se trata como un punto de acceso público: la interfaz que la llama no es una garantía ([ADR 0002](adr/0002-servidor-integrado-en-nextjs.md)).

## 6. Vista de ejecución

### 6.1 Editar, publicar e invitar (producción)

```mermaid
sequenceDiagram
  autonumber
  actor O as Organizador
  participant UI as Interfaz
  participant S as Servidor Next.js
  participant DB as PostgreSQL
  O->>UI: Edita datos, diseño y lista de invitados
  UI->>S: Server Action con la versión que el usuario vio
  S->>S: Verifica la sesión y que el evento sea suyo
  S->>DB: UPDATE solo si la versión coincide
  alt la versión cambió
    S-->>UI: Conflicto, otra pestaña modificó el evento
  else la versión coincide
    S-->>UI: Evento actualizado con la versión nueva
  end
  O->>UI: Publica el evento
  UI->>S: Server Action de publicación
  S->>DB: Crea una revisión publicada y cambia el estado
  O->>UI: Genera los enlaces de invitación
  UI->>S: Server Action de invitaciones
  S->>DB: Guarda solo la huella de cada token
  S-->>UI: Devuelve los enlaces una sola vez
```

### 6.2 Responder una invitación (producción)

```mermaid
sequenceDiagram
  autonumber
  actor G as Invitado
  participant P as Página de RSVP
  participant S as Servidor Next.js
  participant DB as PostgreSQL
  G->>P: Abre su enlace personal
  P->>S: Solicitud con el token en la ruta
  S->>S: Limita la frecuencia de solicitudes
  S->>DB: Busca la huella del token entre las vigentes
  DB-->>S: Invitado y evento publicado
  S-->>P: Datos mínimos y respuesta actual, sin indexar
  G->>P: Responde sí o no e indica acompañantes
  P->>S: Envía la respuesta
  S->>S: Valida con Zod y contra el límite de acompañantes
  S->>DB: INSERT con ON CONFLICT DO UPDATE sobre el invitado
  DB-->>S: Una sola fila de respuesta
  S-->>P: Confirmación idéntica en el primer envío y en los siguientes
```

La escritura es un único `INSERT ... ON CONFLICT DO UPDATE` sobre la clave única del invitado. PostgreSQL garantiza que ese resultado es atómico incluso con alta concurrencia, de modo que dos envíos simultáneos dejan una sola fila ([ADR 0003](adr/0003-datos-consistencia-y-zonas-horarias.md)).

### 6.3 Ciclo de vida de un evento (producción)

```mermaid
stateDiagram-v2
  [*] --> Borrador
  Borrador --> Publicado : publicar
  Publicado --> Publicado : republicar con una revisión nueva
  Publicado --> Borrador : despublicar
  Borrador --> Archivado : archivar
  Publicado --> Archivado : archivar
  Archivado --> Borrador : restaurar
  Archivado --> [*] : eliminar al vencer el plazo de retención
```

Un evento en borrador o archivado no tiene página pública: la ruta responde 404. Un evento publicado muestra siempre su última revisión publicada, no el borrador que el organizador sigue editando. Archivar conserva la lista y las respuestas; eliminar borra en cascada los invitados, las respuestas, los tokens y las imágenes.

### 6.4 Resolución de una hora local (prototipo y servidor)

```mermaid
flowchart TD
  A["Fecha, hora y zona IANA escritas por el organizador"] --> B{"¿Existe esa hora local en la zona?"}
  B -- "No, por un salto de reloj" --> C["Rechazar y pedir otra hora"]
  B -- "Sí" --> D{"¿Se repite en esa zona?"}
  D -- "No" --> E["Calcular el instante UTC y guardar"]
  D -- "Sí, por el fin del horario de verano" --> F["Pedir la primera o la segunda ocurrencia"]
  F --> G["Guardar la elección y calcular el instante UTC"]
```

El prototipo ya resuelve esto con la API Temporal: rechaza las horas que no existen y pide elegir cuando una hora se repite. El servidor repite la misma validación, porque lo que valida el navegador no es una garantía.

### 6.5 Ciclo de un token de respuesta (producción)

```mermaid
flowchart LR
  G["Generar 16 bytes con un generador criptográfico"] --> E["Codificar en base64url: 22 caracteres"]
  E --> L["Mostrar el enlace una sola vez al organizador"]
  E --> H["Calcular la huella SHA-256"]
  H --> S[("Guardar solo la huella")]
  S --> V["Verificar: buscar la huella del token recibido entre las vigentes"]
  V --> U["Registrar el último uso"]
  U --> R["Revocar o rotar: la huella anterior deja de valer"]
```

## 7. Vista de despliegue

```mermaid
flowchart LR
  subgraph PROTO["Prototipo (hoy)"]
    CF["Exportación estática servida en /demos/rsvp-in-ink/ del sitio del autor"]
  end
  subgraph PROD["Producción (diseño)"]
    RP["Proxy inverso o CDN con TLS"] --> APP["Contenedor Node 24 con next start"]
    APP --> PG[("PostgreSQL gestionado")]
    APP --> OBJ[("Bucket privado compatible con S3")]
  end
```

*Producción (diseño).* Un contenedor sin estado ejecuta la aplicación. Los secretos (cadena de conexión, secreto de las cuentas, credenciales del almacenamiento y del correo) son variables del servidor y nunca llegan al navegador. Las migraciones se aplican en el despliegue. Habrá tres entornos: local, vista previa por cada cambio y producción. La elección del proveedor de alojamiento está abierta en la [hoja de ruta](ROADMAP.md).

## 8. Modelo de datos

### 8.1 Prototipo: estado guardado en el navegador

```mermaid
erDiagram
  WORKSPACE ||--|{ DRAFT : "contiene"
  DRAFT ||--o{ RESPONSE : "recibe"
  DRAFT ||--o| ORGANIZER_DATA : "tiene"
  DRAFT ||--o| DESIGN : "tiene"
  DRAFT ||--o| GALLERY : "tiene"
  ORGANIZER_DATA ||--o{ GUEST : "lista"
  ORGANIZER_DATA ||--o{ SEATING_TABLE : "define"
  ORGANIZER_DATA ||--o{ AGENDA_ITEM : "programa"
  ORGANIZER_DATA ||--o{ EXPENSE : "presupuesta"
  SEATING_TABLE |o--o{ GUEST : "ubica"
  DESIGN ||--o{ LAYER : "compone"
  GALLERY ||--o{ PHOTO : "reúne"
  WORKSPACE {
    int version
    int revision
    string active
  }
  DRAFT {
    string id PK
    boolean archived
    string title
    string date
    string time
    string zone
    string occurrence
    string theme
    int limit
  }
  RESPONSE {
    string id PK
    string name
    string answer
    int guests
  }
  ORGANIZER_DATA {
    int version
    int revision
  }
  GUEST {
    string id PK
    string name
    string group
    int allowed
    string diet
    string tableId FK
    boolean checkedIn
    string checkedInAt
    object deliveries "food, drink y cake de 0 a 11"
  }
  SEATING_TABLE {
    string id PK
    string name
    int capacity
    float x
    float y
  }
  AGENDA_ITEM {
    string id PK
    string time
    string title
  }
  EXPENSE {
    string id PK
    string title
    string vendor
    int cents
  }
  DESIGN {
    int revision
    string background
  }
  LAYER {
    string id PK
    string kind
    string text
    string src
    int size
    float x
    float y
    float scale
    float rotation
  }
  GALLERY {
    int revision
    boolean referenceCover
  }
  PHOTO {
    string id PK
    string src
    string caption
  }
```

`WORKSPACE`, `DRAFT` y `RESPONSE` viven en `localStorage` bajo una sola clave; `ORGANIZER_DATA`, `DESIGN` y `GALLERY` viven en tres bases de IndexedDB con una entrada por evento. Cada esquema Zod valida lo que se lee y lo que se escribe.

**Límites que impone el esquema:** 30 borradores, 500 respuestas por borrador, 500 invitados, 60 mesas, 100 elementos de agenda, 200 gastos, 20 capas de diseño (con un máximo de 2 imágenes), 6 fotografías de galería y hasta 10 acompañantes. Las imágenes se guardan como URL de datos de hasta 7 000 000 caracteres. **Reglas de integridad:** los nombres de invitado son únicos sin distinguir mayúsculas ni acentos, un invitado solo se asigna a una mesa que exista y la suma de cada invitado más sus acompañantes no puede exceder la capacidad de la mesa.

### 8.2 Producción: modelo lógico sobre PostgreSQL

```mermaid
erDiagram
  USER ||--o{ EVENT : "es propietario de"
  USER ||--o{ ASSET : "sube"
  TEMPLATE_VERSION ||--o{ INVITATION : "es la base de"
  EVENT ||--|| INVITATION : "tiene"
  EVENT ||--o{ PUBLISH_REVISION : "publica"
  EVENT ||--o{ GUEST : "invita a"
  EVENT ||--o{ SEATING_TABLE : "organiza"
  EVENT ||--o{ AGENDA_ITEM : "programa"
  EVENT ||--o{ EXPENSE : "presupuesta"
  EVENT ||--o{ ASSET : "guarda"
  EVENT ||--o{ AUDIT_LOG : "registra"
  SEATING_TABLE |o--o{ GUEST : "ubica"
  GUEST ||--o{ GUEST_TOKEN : "accede con"
  GUEST ||--o| RSVP : "responde"
  GUEST ||--o{ GUEST_DELIVERY : "recibe"
  USER {
    string id PK
    string name
    string email UK
    datetime created_at
  }
  EVENT {
    string id PK
    string owner_id FK
    string slug UK
    string title
    string subtitle
    string local_date "AAAA-MM-DD"
    string local_time "HH:mm"
    string time_zone "zona IANA"
    string occurrence "EARLIER, LATER o nulo"
    datetime starts_at "instante UTC derivado"
    string location
    string status "DRAFT, PUBLISHED o ARCHIVED"
    int companion_limit
    int version
    datetime deleted_after
  }
  INVITATION {
    string id PK
    string event_id FK
    string template_version_id FK
    string background
    jsonb layers "validado con Zod"
    int version
  }
  TEMPLATE_VERSION {
    string id PK
    string template_key
    int version
  }
  PUBLISH_REVISION {
    string id PK
    string event_id FK
    int revision
    jsonb snapshot "lo que ve el visitante"
    datetime published_at
  }
  GUEST {
    string id PK
    string event_id FK
    string name
    string normalized_name "único por evento"
    string group_name
    int allowed_companions
    string diet
    string seating_table_id FK
    datetime checked_in_at
  }
  GUEST_TOKEN {
    string id PK
    string guest_id FK
    string kind "RSVP o PASS"
    string token_hash UK
    datetime created_at
    datetime expires_at
    datetime revoked_at
    datetime last_used_at
  }
  RSVP {
    string id PK
    string guest_id FK
    string answer "YES o NO"
    int companions
    datetime responded_at
    datetime updated_at
  }
  GUEST_DELIVERY {
    string guest_id PK
    string kind PK
    int quantity
  }
  SEATING_TABLE {
    string id PK
    string event_id FK
    string name
    int capacity
    float x
    float y
  }
  AGENDA_ITEM {
    string id PK
    string event_id FK
    string time
    string title
  }
  EXPENSE {
    string id PK
    string event_id FK
    string title
    string vendor
    bigint amount_cents
  }
  ASSET {
    string id PK
    string event_id FK
    string uploaded_by FK
    string storage_key UK
    string mime_type
    int byte_size
    int width
    int height
    string role "COVER, GALLERY o LAYER"
    datetime deleted_at
  }
  AUDIT_LOG {
    string id PK
    string event_id FK
    string actor_id FK
    string action
    datetime created_at
  }
```

Las ocho entidades de la especificación (`User`, `Event`, `Invitation`, `TemplateVersion`, `Guest`, `RSVP`, `Asset` y `PublishRevision`) se conservan. El diseño agrega las que el prototipo ya usa y la especificación no nombra (`seating_table`, `agenda_item`, `expense`, `guest_delivery`), los tokens separados del invitado para poder rotarlos, el de respuesta y el de pase (`guest_token`) y un registro de auditoría (`audit_log`) para publicar, exportar y revocar. Better Auth genera además sus propias tablas de sesión y de cuenta.

**Restricciones que el diagrama no dibuja:** `event.slug` es único; `guest` es único por (`event_id`, `normalized_name`); `rsvp` es único por `guest_id`; `publish_revision` es único por (`event_id`, `revision`); `guest_token.token_hash` es único; `guest_delivery` tiene clave compuesta (`guest_id`, `kind`). Todo lo que cuelga de `event` se elimina en cascada. La zona horaria se guarda aparte porque PostgreSQL no conserva la zona con la que se escribió un `timestamptz` ([ADR 0003](adr/0003-datos-consistencia-y-zonas-horarias.md)).

## 9. Conceptos transversales

- **Autenticación y autorización.** Cuentas de organizador con Better Auth. El invitado no tiene cuenta. Cada consulta a un evento incluye el identificador del propietario en la misma condición (por ejemplo, `WHERE id = $1 AND owner_id = $2`), de modo que un evento ajeno devuelve el mismo resultado que uno inexistente ([ADR 0005](adr/0005-autenticacion-y-autorizacion-del-organizador.md)).
- **Privacidad.** Se piden y se guardan solo los datos que el evento necesita. Las páginas con token llevan `X-Robots-Tag: noindex` y `Referrer-Policy: no-referrer`, y el token no se escribe en registros. El organizador puede exportar y eliminar su evento; la eliminación es en cascada.
- **Tiempo.** Fecha y hora locales, zona IANA e instante UTC derivado, con la misma validación Temporal en navegador y servidor.
- **Estado y concurrencia.** Una columna de versión en `event` e `invitation` evita que una pestaña pise a otra, igual que la revisión del prototipo. La respuesta del invitado es una escritura atómica sobre una clave única.
- **Validación.** Zod en cada frontera: entrada de formularios, Server Actions, Route Handlers y lectura de datos guardados.
- **Exportación segura.** El CSV neutraliza las celdas que empiezan con `=`, `+`, `-`, `@`, tabulador o retorno de carro, y duplica las comillas. Ya está implementado y probado en el prototipo.
- **Internacionalización.** Interfaz en español y en inglés bajo `/` y `/en/`. El contenido de cada evento se conserva en el idioma de quien lo escribe.
- **Accesibilidad.** Foco visible, teclado en el editor y en los diálogos, movimiento reducido, `aria-live` para los avisos y comprobación con axe. Falta la revisión con lector de pantalla y dispositivos físicos.
- **Observabilidad.** Registros estructurados sin tokens ni datos personales, un identificador por solicitud y alertas sobre errores del servidor (fase 5).
- **Copias de seguridad.** Copia periódica de la base y prueba de restauración antes de publicar (fase 5).

## 10. Decisiones de arquitectura

| ADR | Decisión |
|---|---|
| [0001](adr/0001-local-front-end.md) | Frontend local sin servidor (prototipo) |
| [0002](adr/0002-servidor-integrado-en-nextjs.md) | Servidor integrado en Next.js |
| [0003](adr/0003-datos-consistencia-y-zonas-horarias.md) | Datos, consistencia y zonas horarias |
| [0004](adr/0004-tokens-de-respuesta-y-privacidad-de-invitaciones.md) | Tokens de respuesta y privacidad de las invitaciones |
| [0005](adr/0005-autenticacion-y-autorizacion-del-organizador.md) | Autenticación y autorización del organizador |
| [0006](adr/0006-imagenes-del-organizador-y-correo-opcional.md) | Imágenes del organizador y correo opcional |

## 11. Riesgos y deuda técnica

| Riesgo | Efecto | Mitigación |
|---|---|---|
| El prototipo ofrece siete plantillas y la especificación del producto mínimo pedía tres | Más variantes de diseño que probar y mantener | Las plantillas pasan a ser datos con versión (`template_version`); la hoja de ruta decide cuántas salen en la primera versión |
| Los datos están solo en el navegador | Se pierden al limpiar el almacenamiento y no se comparten entre dispositivos | Documentado; es la razón de la fase 1 |
| `localStorage` sin transacciones entre pestañas | Dos pestañas pueden pisar borradores o respuestas | Detección optimista hoy; versión por registro en producción |
| Imágenes como URL de datos en IndexedDB | Consumo de memoria y de cuota del navegador | Límites de tamaño y de cantidad; almacenamiento privado en producción (ADR 0006) |
| Los pases con QR solo valen en el mismo navegador | No sirven para una entrada real | El diseño de producción los verifica en el servidor; fase 4 |
| Lectura de QR con cámara real sin verificar | Fallos en dispositivos físicos | Prueba en dispositivos reales en la fase 6 |
| Un token en la dirección puede filtrarse por historial, registros o el encabezado `Referer` | Acceso de un tercero a una respuesta | Token de 128 bits, `Referrer-Policy: no-referrer`, revocación y rotación, límite de frecuencia (ADR 0004) |
| Diferencias entre el polyfill de Temporal del navegador y el del servidor | Una hora válida en un lado y rechazada en el otro | Mismas versiones fijadas y vectores de prueba compartidos |
| Better Auth cambia con frecuencia, y Auth.js pasó a formar parte del proyecto | Cambios de comportamiento entre versiones | Versiones fijadas, revisión del registro de cambios y pruebas de autorización en CI (ADR 0005) |
| WebKit no se ejecuta en el equipo de desarrollo (falta una biblioteca del sistema) | Un fallo de WebKit se vería solo en CI | CI ejecuta los tres navegadores |
| El servidor no está construido | La arquitectura de producción no se ha ejercitado | Fases 1 a 5, cada una con criterios de salida |

## 12. Glosario

| Término | Significado |
|---|---|
| RSVP | Respuesta del invitado: asistirá o no, y con cuántos acompañantes |
| Token | Cadena aleatoria que identifica el enlace personal de un invitado |
| Token de pase | Segundo token del invitado, distinto del de respuesta, que solo el organizador verifica al registrar la llegada |
| Huella | Resultado de aplicar una función hash al token; permite verificarlo sin guardarlo |
| Zona IANA | Identificador de zona horaria de la base de datos IANA, por ejemplo `America/El_Salvador` |
| Instante UTC | Momento exacto del evento, independiente de la zona; se deriva de la fecha local y la zona |
| Ocurrencia | En una hora que se repite por un cambio de horario, la primera o la segunda vez que aparece |
| Capa de acceso a datos | Módulo que solo se ejecuta en el servidor y centraliza sesión, autorización y consultas |
| Revisión publicada | Copia inmutable de lo que ve el visitante en una publicación |
| ADR | Registro de una decisión de arquitectura, con alternativas y consecuencias |
