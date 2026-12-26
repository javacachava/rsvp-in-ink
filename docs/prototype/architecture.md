# Arquitectura de la demostración

```mermaid
flowchart LR
  Browser[Navegador] --> Basic[Editor básico, invitación y RSVP]
  Basic --> Local[localStorage: borradores y respuestas]
  Browser --> Organizer[Invitados, mesas, agenda y presupuesto]
  Organizer --> Events[(IndexedDB por evento)]
  Browser --> Studio[Editor visual y galería]
  Studio --> Designs[(IndexedDB: diseños e imágenes)]
  Studio --> PNG[Exportación PNG]
  Studio --> PDF[Exportación PDF local]
  Organizer --> QR[Pases y lectura QR local]
  Organizer --> CSV[Importación y exportación CSV]
```

Next.js App Router entrega vistas ES/EN; React ejecuta las funciones interactivas. Zod valida los datos guardados, y Temporal detecta horas locales inexistentes o repetidas. Los borradores y respuestas preexistentes mantienen `localStorage` con detección optimista de revisiones, que no es atómica entre pestañas. Las nuevas bases IndexedDB separan organizador, diseño y galería por identificador de evento y comparan la revisión en una transacción antes de escribir. Los datos inválidos o modificados en otra pestaña no se sobrescriben de forma silenciosa. Al duplicar un evento se copian los datos de diseño, galería y organización; las respuestas, entradas y entregas se reinician. Las entregas se guardan por invitación y categoría, con límite de una por persona confirmada y registro de entrada previo.

Las respuestas del directorio se relacionan por nombre normalizado con las respuestas del borrador. Las mesas reservan la capacidad máxima, incluyendo acompañantes permitidos. El QR contiene identificadores locales opacos, no datos de contacto ni enlaces públicos; se valida contra el evento activo y la lista de este navegador. Los micrositios y sus pases individuales recuperan el evento y el invitado desde los datos locales; los identificadores no son enlaces de acceso público. La cámara se activa solo mediante el control correspondiente y no transmite imágenes a ningún servidor. Las fotografías propias se guardan en IndexedDB únicamente cuando el usuario las selecciona para el estudio o la galería; la imagen del formulario básico es temporal.

No existen backend, cuentas, publicación, correo o aislamiento multiusuario. El plan de alcance está en `implementation-plan.md`; no usar datos reales en la demo.
