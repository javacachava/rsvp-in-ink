# Especificación del producto: RSVP in Ink — Invitaciones digitales

> Extracto del plan maestro. Describe la versión de producción objetivo. El prototipo implementa solo una parte; consulte la sección *Estado* del README.

**Slug:** `rsvp-in-ink`. **Usuarios:** organizador e invitados. **MVP:** editor basado en esquema, no constructor web libre.

- Tres plantillas (boda, cumpleaños, baby shower); editar título, fecha, zona horaria, lugar, texto, imagen y colores permitidos; preview móvil; publicar enlace único; cuenta regresiva; enlace de mapa; RSVP aceptar/rechazar y número de invitados permitido; exportación CSV. Invitación pública solo muestra contenido autorizado; lista privada del organizador.
- Arquitectura: Next.js App Router + TS, backend integrado con Route Handlers/Server Actions, PostgreSQL/Prisma, Auth.js, Zod; Motion, dnd-kit solo para reordenar secciones; almacenamiento privado con URLs controladas. Resend como adaptador opcional, apagado en demo. Rate limit, tokens RSVP aleatorios de alta entropía almacenados como hash; no indexar invitaciones privadas.
- Datos: User, Event, Invitation, TemplateVersion, Guest, RSVP, Asset, PublishRevision. Slugs únicos, propiedad de evento, límite de acompañantes y respuesta idempotente. Rutas `/dashboard`, `/events/[id]/edit`, `/preview`, `/i/[slug]`, `/rsvp/[token]`.
- Identidad: `#725744`, `#F4E9DC`, `#BEA184`, `#E3E9DD`, `#B18DAE`; Cormorant Garamond + DM Sans. Monograma de sobre/tinta; panel editor sobrio, plantillas con estilos propios.
- Aceptación: crear, editar, previsualizar, publicar, responder desde móvil, corregir respuesta y exportar CSV; otra cuenta no lee invitados; estado borrador no accesible públicamente; fecha correcta en zona horaria.
- Excluye: venta de entradas, pagos, editor HTML arbitrario, SMS/WhatsApp automático, bodas de clientes reales sin autorización.



