# ADR 0006: imágenes del organizador y correo opcional

- **Estado:** Aceptada como diseño; no implementada.
- **Fecha:** 2026-12-26

## Contexto

El organizador sube fotografías para la galería del micrositio y para las capas del diseño. El prototipo las guarda como URL de datos en IndexedDB, hasta 7 000 000 caracteres cada una, y nada sale del navegador. En producción una subida es una entrada no confiable: puede traer un archivo malicioso disfrazado de imagen, un tamaño desmedido o metadatos con coordenadas del domicilio o del lugar del evento. Además, una dirección pública de la imagen permite enumerar archivos de eventos que todavía son privados.

El correo tiene un problema distinto: los mensajes de cuenta (verificación y restablecimiento de contraseña) son necesarios si se usa correo y contraseña, pero el envío de invitaciones a los invitados es una función que el organizador puede no querer, y reúne direcciones de terceros.

## Opciones consideradas

**Imágenes**

| Opción | A favor | En contra |
|---|---|---|
| **Subida al servidor, validación, recodificación y almacenamiento privado** | El servidor controla qué se guarda y qué se sirve; los metadatos se descartan al recodificar | La subida pasa por el servidor y limita el tamaño |
| Subida directa del navegador al almacenamiento con una dirección firmada | Descarga de ancho de banda del servidor | El archivo llega sin validar y hay que procesarlo después |
| Servicio externo de imágenes | Transformaciones y entrega listas | Un tercero recibe las fotos de los invitados y de los lugares |
| Mantener URL de datos en la base | Sin almacenamiento aparte | Filas enormes y copias de seguridad pesadas |

**Correo**

| Opción | A favor | En contra |
|---|---|---|
| **Adaptador con una interfaz mínima, apagado por defecto** | La aplicación funciona sin correo; el proveedor se puede cambiar | Hay que mantener las implementaciones de la interfaz |
| Proveedor llamado directamente desde cada función | Menos código al principio | El proveedor se filtra por todo el código y no se puede apagar con limpieza |

## Decisión

**Imágenes**

1. **Subida al servidor**, de un usuario autenticado y autorizado sobre el evento, con protección contra CSRF.
2. **Validación en tres pasos:** lista de tipos permitidos (JPEG, PNG y WebP), comprobación de la firma del archivo sin confiar en el encabezado `Content-Type`, y límites de tamaño (5 MB), de dimensiones (4096 px por lado) y de cantidad por evento. Se rechazan SVG, GIF animados y cualquier otro tipo.
3. **Recodificación.** El servidor decodifica la imagen y la vuelve a codificar a WebP con una biblioteca de imágenes mantenida. La imagen almacenada es una copia nueva sin los metadatos de la original, incluida la ubicación. Una prueba con una fotografía con coordenadas lo comprueba.
4. **Nombre generado.** La clave en el almacenamiento es un UUID elegido por la aplicación, nunca el nombre del archivo del usuario.
5. **Almacenamiento privado** compatible con S3, fuera de cualquier ruta pública, sin acceso anónimo.
6. **Entrega por la aplicación.** Las páginas piden la imagen a una ruta de la aplicación que verifica que el recurso pertenece a una revisión publicada (o que el solicitante es el propietario) y redirige a una dirección firmada de vida corta. Se evita incrustar direcciones firmadas en el HTML, porque una página guardada en caché las dejaría vencidas. La dirección firmada deja de valer cuando vencen o se revocan las credenciales con las que se creó, y las credenciales de una sesión de rol limitan su vencimiento: el servidor firma con credenciales cuya vida supera la de la dirección.
7. **Reemplazo y eliminación.** Eliminar un evento o una imagen borra el objeto del almacenamiento mediante un trabajo que reintenta si falla.
8. **Fotografías de las plantillas.** Son referencias del prototipo con su autoría en [licencias](../licenses.md); no se distribuyen como contenido del producto. El organizador es responsable de los derechos de las fotografías que sube y la aplicación lo indica en el momento de la subida.

**Correo**

9. **Interfaz mínima de correo** con tres implementaciones: apagada (la predeterminada), de desarrollo (escribe el mensaje en la consola, sin enviarlo) y la de un proveedor, que según la especificación es Resend.
10. **Correo de cuenta.** La verificación y el restablecimiento son necesarios en producción si se usa correo y contraseña. Con el adaptador apagado, la cuenta solo existe en entornos de prueba.
11. **Invitaciones por correo.** Es una función opcional y apagada por defecto. Se envía solo por una acción explícita del organizador, a direcciones que él escribe, con su identidad en el mensaje, con límite de envíos y sin contenido de marketing. Copiar el enlace y compartirlo a mano siempre está disponible.
12. **Dominio de envío** con SPF, DKIM y DMARC. Si se procesan avisos de rebote del proveedor, se verifica la firma de cada aviso.

## Consecuencias

- La subida es síncrona y limitada; si la carga lo exige, el procesamiento pasa a una cola respaldada por PostgreSQL.
- La recodificación cambia los píxeles: no se conserva el archivo original.
- La aplicación debe poder funcionar entera con el correo apagado, y una prueba lo verifica.

## Verificación

- Se rechazan SVG, ejecutables, archivos corruptos, con tipo falso o por encima del límite.
- La imagen almacenada no conserva coordenadas de ubicación.
- Una solicitud sin firma al almacenamiento recibe 403 y una dirección firmada vencida deja de funcionar.
- Un recurso de un evento no publicado no se sirve a quien no es su propietario.
- Con el adaptador de correo apagado, el flujo del evento completo funciona compartiendo enlaces.

## Referencias

- OWASP, [File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html): validar el tipo sin confiar en `Content-Type`, validar la firma del archivo, generar el nombre en la aplicación, limitar el tamaño, permitir la subida solo a usuarios autorizados, guardar fuera de la ruta pública y servir mediante un manejador de la aplicación, y proteger la subida contra CSRF.
- Amazon S3, [direcciones prefirmadas](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html).
