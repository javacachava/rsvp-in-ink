# RSVP in Ink

**Prototipo de una plataforma de invitaciones digitales y organización de eventos, en español e inglés: siete plantillas, editor visual con capas, micrositio por evento con apertura de sobre, respuestas (RSVP), panel del organizador con invitados, mesas, agenda y presupuesto, pases con QR y exportación a CSV, PNG y PDF, todo en el navegador y sin servidor.**

El repositorio contiene el prototipo funcional y el diseño de su versión de producción: una aplicación Next.js con servidor integrado, PostgreSQL y Prisma, cuentas de organizador, respuestas mediante un token aleatorio de alta entropía que solo se guarda como huella, e invitaciones privadas que no se indexan. Ese servidor está diseñado y documentado, no construido.

*English: a prototype of a digital invitation and event-planning platform in Spanish and English: seven templates, a layered visual editor, a per-event microsite with an envelope opening, RSVP responses, an organizer dashboard with guests, tables, agenda and budget, QR passes and CSV, PNG and PDF export, all in the browser and without a server. The repository holds the working prototype and the design of its production version: a Next.js application with an integrated back end, PostgreSQL and Prisma, organizer accounts, RSVPs through a high-entropy random token stored only as a hash, and private invitations that are not indexed. That back end is designed and documented, not built. Documentation is in Spanish.*

[![CI](https://github.com/javacachava/rsvp-in-ink/actions/workflows/ci.yml/badge.svg)](https://github.com/javacachava/rsvp-in-ink/actions/workflows/ci.yml)

[Demo en vivo](https://oliverascencio.com/demos/rsvp-in-ink/) · [Arquitectura](docs/ARCHITECTURE.md) · [Hoja de ruta](docs/ROADMAP.md) · [Decisiones (ADR)](docs/adr) · [Índice de documentación](docs/README.md)

![Inicio de RSVP in Ink con la portada editorial y las plantillas de invitación](docs/evidence/home-1440.png)

## Estado

> **Prototipo conceptual, versión 0.1.0.** RSVP in Ink no es un servicio real: los eventos, los invitados y las respuestas son ficticios. No hay servidor, cuentas, publicación, correo ni privacidad entre varias personas. Los micrositios y los pases solo leen los datos del mismo navegador y no son enlaces públicos: un código QR solo funciona en el navegador que guardó el evento. Use únicamente datos de prueba.

| Área | Estado | Detalle |
|---|---|---|
| Siete plantillas con fotografía de referencia | Implementado | Boda, cumpleaños, baby shower, graduación, aniversario, corporativo y celebración privada, cada una con su dirección visual. La especificación pedía tres. |
| Editor de datos del evento | Implementado | Título, fecha, hora, zona horaria, lugar y texto. Rechaza las horas locales que no existen y pide elegir cuando una hora se repite, con la API Temporal. |
| Borradores | Implementado | Crear, duplicar, archivar y restaurar. Al duplicar se copian campos, invitados, mesas, agenda, gastos, diseño y galería; las respuestas y las entradas empiezan vacías. |
| Estudio visual | Implementado | Capas de texto, línea y hasta dos imágenes, posición, escala, rotación, orden, colores, deshacer y rehacer, guardado automático y exportación local a PNG y PDF. |
| Micrositio y respuesta (RSVP) | Implementado | Apertura de sobre, cuenta regresiva, mapa, itinerario, galería y respuesta editable. Es una simulación del mismo navegador. |
| Panel del organizador | Implementado | Invitados con grupos, etiquetas y acompañantes; importación y exportación CSV con protección frente a fórmulas; mesas con plano editable; agenda y presupuesto de ejemplo. |
| Pases con QR | Implementado | QR local con identificadores opacos, lectura desde imagen o cámara a petición explícita, y rechazo de pases de otro evento o duplicados. |
| Persistencia local | Implementado | `localStorage` para borradores y respuestas; IndexedDB por evento para el resto, con comprobación de revisión dentro de la transacción. No hay atomicidad entre pestañas ni sincronización. |
| Español e inglés | Implementado | Rutas bajo `/` y `/en/`. El contenido de cada evento se conserva en el idioma de quien lo escribe. |
| Accesibilidad | Parcial | Verificada con axe y pruebas de teclado y de puntero. Falta la revisión con lector de pantalla, la lectura de QR con cámara real y los dispositivos físicos. |
| Servidor integrado y base de datos | Diseñado | Route Handlers y Server Actions con PostgreSQL y Prisma ([ADR 0002](docs/adr/0002-servidor-integrado-en-nextjs.md) y [ADR 0003](docs/adr/0003-datos-consistencia-y-zonas-horarias.md)). |
| Respuestas por token y privacidad de invitaciones | Diseñado | Token de al menos 128 bits guardado como huella, sin indexación ([ADR 0004](docs/adr/0004-tokens-de-respuesta-y-privacidad-de-invitaciones.md)). |
| Cuentas y autorización por evento | Diseñado | Better Auth y propiedad de cada evento en el servidor ([ADR 0005](docs/adr/0005-autenticacion-y-autorizacion-del-organizador.md)). |
| Imágenes subidas y correo opcional | Diseñado | Validación y almacenamiento privado con direcciones temporales; correo apagado por defecto ([ADR 0006](docs/adr/0006-imagenes-del-organizador-y-correo-opcional.md)). |
| Venta de entradas, pagos, editor HTML libre, mensajería automática y eventos de clientes reales sin autorización | Fuera de alcance | Excluidos desde la [especificación](docs/SPEC.md). |

## Qué incluye

- **Recorrido completo del organizador y del invitado:** de elegir una plantilla a publicar un micrositio, responder desde el móvil, corregir la respuesta y exportar la lista.
- **Fechas correctas:** una hora local que no existe o que se repite en un cambio de horario se detecta y se resuelve antes de guardar.
- **Datos que no se pisan en silencio:** cada base por evento compara su revisión dentro de la transacción de escritura y advierte si otra pestaña cambió el dato.
- **Exportación segura:** el CSV neutraliza las celdas que empiezan con caracteres de fórmula.
- **Diseño de producción documentado:** arquitectura con diagramas, modelo de datos, decisiones con alternativas y hoja de ruta con criterios de salida.
- **Identidad propia:** paleta `#725744`, `#F4E9DC`, `#BEA184`, `#E3E9DD` y `#B18DAE`, con Cormorant Garamond y DM Sans alojadas en el mismo origen.

## Stack

| Capa | Prototipo (hoy) | Producción (objetivo) |
|---|---|---|
| Aplicación | Next.js 16.4 (App Router), React 19.3 y TypeScript estricto | Igual, con Route Handlers y Server Actions en el mismo proyecto ([ADR 0002](docs/adr/0002-servidor-integrado-en-nextjs.md)) |
| Validación | Zod 4.6 sobre los datos guardados | Zod en cada frontera del servidor |
| Zonas horarias | `@js-temporal/polyfill` 0.5 | Igual, también en el servidor |
| Datos | `localStorage` e IndexedDB | PostgreSQL con Prisma ([ADR 0003](docs/adr/0003-datos-consistencia-y-zonas-horarias.md)) |
| Cuentas | Ninguna | Better Auth con adaptador de Prisma ([ADR 0005](docs/adr/0005-autenticacion-y-autorizacion-del-organizador.md)) |
| Respuesta del invitado | Simulada en el navegador | Token aleatorio guardado como huella ([ADR 0004](docs/adr/0004-tokens-de-respuesta-y-privacidad-de-invitaciones.md)) |
| Movimiento | Motion 14.14 | Igual |
| QR, PDF e imágenes | `qrcode` 1.5, `jsqr` 1.4 y jsPDF 4.2 en el navegador; imágenes en IndexedDB | Almacenamiento privado con direcciones temporales ([ADR 0006](docs/adr/0006-imagenes-del-organizador-y-correo-opcional.md)) |
| Correo | Ninguno | Adaptador opcional, apagado en la demostración |
| Pruebas | ESLint 10, TypeScript y 17 scripts de prueba (dominio y Playwright 1.65 con axe, en Chromium, Firefox y WebKit) | Además, pruebas de autorización entre cuentas, de tokens y de concurrencia de respuestas |

## Empezar

Requisitos: Node 24 (`nvm use`) y npm. Las pruebas de interfaz necesitan Google Chrome (en `/usr/bin/google-chrome` o en la ruta de `CHROMIUM_PATH`) y los navegadores de Playwright.

```sh
npm ci
npm run dev        # http://127.0.0.1:4324/  (inglés: /en/)
```

Verificación completa, igual que en CI:

```sh
npm run lint && npm run typecheck && npm run build
npx playwright install --with-deps chromium firefox webkit
npm run start &    # sirve la compilación en http://127.0.0.1:4325/
RSVP_ORIGIN=http://127.0.0.1:4325 npm test
```

Variables de entorno:

| Variable | Uso |
|---|---|
| `RSVP_ORIGIN` | Origen contra el que corren las pruebas de interfaz (por defecto `http://127.0.0.1:4324`). |
| `DEMO_BASE` | Ruta base cuando la aplicación se exporta como sitio estático en un subdirectorio, por ejemplo `/demos/rsvp-in-ink/`. Activa `output: 'export'`. |
| `CHROMIUM_PATH` | Ruta del ejecutable de Chrome para las pruebas. |
| `WEBKIT_EXECUTABLE_PATH` | Ruta opcional de un WebKit propio para las pruebas. |
| `RSVP_SKIP_WIDTHS` | Si se define, omite la ronda de anchos de pantalla en una de las pruebas. |

No se requieren secretos ni servicios externos.

## Estructura

```text
app/                 Rutas en es y en: inicio, panel, edición de evento, vista previa, invitación y RSVP de ejemplo
components/          Editor, estudio visual, micrositio, panel, mesas, pases y lector de QR
lib/
  domain.ts          Datos del evento, validación con Zod, resolución de horas con Temporal y CSV
  organizer-db.ts    Invitados, mesas, agenda y presupuesto en IndexedDB con revisión
  design-db.ts       Diseños del estudio visual
  gallery-db.ts      Galería de fotografías por evento
  template-art.ts    Dirección visual de cada plantilla
  guest-csv.ts       Importación y exportación de invitados
  duplicate-event.ts Copia de un evento sin sus respuestas
public/assets/       Tipografías Cormorant Garamond y DM Sans con sus licencias, y una imagen editorial
tests/               Dominio, organizador, diseño, galería, concurrencia, sitio y entre navegadores
docs/                Arquitectura, hoja de ruta, ADR, especificación, QA, diseño y evidencias
```

## Documentación

| Documento | Contenido |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Contexto, bloques, flujos, estados, modelo de datos, seguridad y riesgos, con diagramas |
| [ROADMAP.md](docs/ROADMAP.md) | Fases hacia producción, criterios de salida y preguntas abiertas |
| [adr/](docs/adr) | Decisiones de arquitectura con alternativas y consecuencias |
| [SPEC.md](docs/SPEC.md) | Especificación del producto |
| [QA.md](docs/QA.md) | Registro histórico de verificaciones del prototipo |
| [design/](docs/design) | Identidad de marca y sistema visual |
| [prototype/](docs/prototype) | Documentos originales del prototipo: arquitectura, aceptación, operación y plan de implementación |
| [licenses.md](docs/licenses.md) | Licencias y procedencia de tipografías, fotografías y dependencias |

## Calidad y seguridad

- TypeScript estricto, ESLint, compilación y pruebas en cada cambio (GitHub Actions con permisos de solo lectura y acciones fijadas por *commit*).
- `npm audit` y Dependabot semanal. Política de reporte en [SECURITY.md](SECURITY.md).
- La cámara solo se activa con una acción explícita para leer un pase y no transmite imágenes a ningún servidor. La aplicación no usa cookies ni analítica.
- Este repositorio no contiene credenciales ni datos personales. En producción, la cadena de conexión de la base de datos, el secreto de las cuentas y la clave del proveedor de correo serán secretos del servidor, nunca variables del navegador.

## Licencia y créditos

El código y los textos propios se publican bajo licencia MIT (véase [LICENSE](LICENSE)). Cormorant Garamond y DM Sans se distribuyen con licencia SIL OFL (los textos están en `public/assets/`); Next.js, React, Motion y el resto de dependencias, bajo licencias de código abierto detalladas en [docs/licenses.md](docs/licenses.md).

Las fotografías de las plantillas son referencias con autoría y enlace en [docs/licenses.md](docs/licenses.md). Se usan como referencia visual de un prototipo y no representan eventos reales.

Autoría: Oliver Ascencio · [oliverascencio.com](https://oliverascencio.com)
