# RSVP in Ink — implementación de demostración local

## Implementado

- Siete invitaciones con fotografías de referencia licenciadas, dirección visual por ocasión y segunda fotografía editorial. La galería permite elegir una fotografía propia o autorizada como portada persistente y reemplaza las referencias en la invitación.
- Portada editorial con fotografía real licenciada, paleta cacao/terracota/oliva/arena/marfil, navegación separada y siete plantillas seleccionables. El editor básico actualiza los datos de la invitación y distingue horas inexistentes o repetidas.
- Crear, seleccionar, duplicar el evento, archivar y restaurar borradores. La duplicación copia campos, invitados, mesas, agenda, gastos, diseño visual y galería; las respuestas y entradas registradas y entregas empiezan vacías. La imagen temporal del formulario básico no se copia.
- Estudio visual por evento: capas de texto, línea y hasta dos imágenes propias, posición, escala, rotación, orden, colores, dos tipografías, deshacer/rehacer, guardado automático en IndexedDB y exportación local PNG/PDF. El diseño gráfico es independiente de los datos y de la página de invitación; se puede reiniciar usando los datos actuales del evento.
- Micrositio local por evento y plantilla con apertura animada de sobre, portada fotográfica, navegación, fecha, cuenta regresiva, mapa, itinerario, galería y RSVP editable. El pase permite abrir un sitio individual con nombre, mensaje, mesa y QR local. No existe publicación ni una URL compartible.
- Panel independiente con navegación móvil, filtros por estado y grupo, ordenación, entrada manual, actividad y control de entregas de prueba con límite según asistencia confirmada. La vista de pase reúne detalles del evento, mensaje individual y galería local.
- Directorio de invitados ficticios por evento, grupo, etiquetas, acompañantes, notas dietéticas y mensaje individual; importación CSV validada completa, exportación protegida frente a fórmulas, vistas personalizadas y respuestas simuladas. Las respuestas se asocian al directorio por nombre normalizado.
- Mesas con asignación mediante arrastre o selector accesible y plano visual editable con ratón, tacto o teclado; las posiciones opcionales se guardan por evento y los datos antiguos conservan posiciones iniciales automáticas. La capacidad reserva un asiento por invitado más sus acompañantes permitidos. Agenda y presupuesto de ejemplo, indicadores y gráfico calculados a partir de datos locales.
- Pase QR individual generado localmente, descarga de pase PNG y lectura de QR desde imagen o cámara a petición explícita. Solo acepta pases del evento activo y evita entradas duplicadas; la cámara se detiene al finalizar, ocultar o abandonar la página.
- Datos separados por evento en IndexedDB con comprobación transaccional de revisión para las herramientas nuevas. Se conserva el almacenamiento anterior de borradores y respuestas y se advierte de cambios en otra pestaña. No hay servicio externo ni envío automático.

## Rediseño de interfaz

- Portadas y tarjetas con composiciones diferenciadas para boda, cumpleaños, baby shower, graduación, aniversario, corporativo y celebración privada; conservan las fotografías de referencia y sus créditos.
- Confirmación con opciones visuales, contador accesible y estado de guardado; pase local con estado real de asistencia y QR funcional. Navegación contextual y controles flotantes en los micrositios.
- Panel con formularios modales, acciones contextuales, plano de mesas, tarjetas, línea de agenda y controles coherentes. La galería ampliada permite pasar imágenes con botones, flechas y gestos táctiles.
- Las transiciones respetan la preferencia de movimiento reducido; el contenido del evento se conserva en el idioma escrito por quien lo crea.

## Pendiente o limitado

El lienzo ofrece filtros básicos para imágenes; no pretende ser un editor completo tipo Canva. El plano es una representación local editable, sin evitar automáticamente el solapamiento de mesas ni calcular dimensiones reales del recinto. Los pases y la vista individual no funcionan entre dispositivos ni como invitaciones públicas. La lectura con cámara real y dispositivos físicos requiere comprobación adicional. No hay autenticación, roles, privacidad multiusuario, correo, SMS ni publicación, conforme al alcance de la demo. Para producción harían falta un backend, autorización, almacenamiento privado, protección de datos y pruebas de seguridad.
