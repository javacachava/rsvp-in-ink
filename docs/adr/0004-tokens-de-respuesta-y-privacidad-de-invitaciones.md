# ADR 0004: tokens de respuesta y privacidad de las invitaciones

- **Estado:** Aceptada como diseño; no implementada.
- **Fecha:** 2026-12-26

## Contexto

El invitado no tiene cuenta. Para responder, recibe un enlace y ese enlace es su credencial: quien lo tenga puede ver y cambiar su respuesta. El prototipo lo simula en el mismo navegador, con un nombre escrito a mano y sin ningún secreto. Un enlace personal en producción enfrenta cuatro riesgos:

- **Adivinarlo:** si el token es corto o predecible, alguien puede probar enlaces hasta encontrar uno válido.
- **Filtrarlo:** el token viaja en la dirección, así que puede quedar en el historial, en los registros del servidor, en el encabezado `Referer` o en una captura compartida.
- **Indexarlo:** un buscador que llegue a la dirección podría mostrar la página de un invitado.
- **Robarlo de la base:** si se guardan los tokens, una filtración de la base entrega todos los enlaces.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **Token aleatorio de 128 bits en la ruta, con solo su huella en la base** | No se puede adivinar; una filtración de la base no entrega enlaces; se puede revocar y rotar | El organizador debe distribuir los enlaces; un enlace perdido se rota y no se recupera |
| Token firmado sin estado (HMAC o JWT) | No necesita tabla de tokens | Revocar exige una lista aparte; rotar la clave invalida todos los enlaces; el contenido firmado viaja en la dirección |
| Código corto más nombre del invitado | Fácil de dictar o imprimir | Adivinable por fuerza bruta; depende por completo del límite de frecuencia |
| Enlace público del evento y nombre escrito a mano (el prototipo) | No requiere distribuir enlaces | Cualquiera suplanta a cualquiera y se pueden crear respuestas falsas o duplicadas |

## Decisión

1. **Generación.** 16 bytes de un generador criptográfico (128 bits), codificados en base64url: 22 caracteres. El mínimo que recomienda OWASP para un identificador de sesión es de 64 bits; se usa el doble porque el enlace vive más tiempo y se comparte por chat.
2. **Solo la huella en la base.** Se guarda `token_hash`, el SHA-256 del token, con índice único. El token se muestra una sola vez al organizador. Una función hash rápida basta porque el token tiene entropía alta, a diferencia de una contraseña. OWASP pide que los tokens se almacenen de forma segura, expiren y sean de un solo uso en los restablecimientos de contraseña; la guía no fija el método, así que guardar la huella es una decisión de este diseño.
3. **Dos clases de token** en `guest_token`: `RSVP`, para responder, y `PASS`, para el pase con QR que solo el organizador lee en la puerta. Son secretos distintos: el que circula impreso en un pase no permite cambiar una respuesta.
4. **Búsqueda por huella** en un índice único. Un token inexistente, vencido o revocado recibe la misma respuesta (mismo código y mismo cuerpo), de modo que no se puede distinguir un token que existió.
5. **Límite de frecuencia** por dirección y por ventana de tiempo, con los contadores en PostgreSQL para que valga con varias instancias. Un barrido de tokens se detiene mucho antes de tener probabilidad apreciable de acertar.
6. **Encabezados en toda ruta con token:** `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` y `Content-Security-Policy` con `frame-ancestors 'none'`. La ruta no se bloquea en `robots.txt`: Google solo ve la regla `noindex` si la página es rastreable, y una URL bloqueada puede seguir apareciendo en los resultados.
7. **Registros sin tokens.** El registro de solicitudes guarda el patrón de la ruta (`/rsvp/[token]`), no la dirección completa, y no escribe tokens ni cuerpos de respuesta.
8. **Datos mínimos.** La página del invitado muestra su propio nombre, el evento y su respuesta actual. Nunca muestra otros invitados ni la lista.
9. **Revocación y rotación** por parte del organizador, con registro en `audit_log`. Un token `RSVP` vale hasta el fin del plazo de retención del evento y uno `PASS`, hasta el fin del evento.
10. **Páginas privadas sin indexar.** Las rutas del organizador y las de token llevan `noindex`; la página pública del evento publicado decide aparte si se indexa.

## Consecuencias

- El enlace es una credencial portadora: quien lo reenvíe da acceso a esa respuesta. Se mitiga mostrando datos mínimos, permitiendo revocar y avisando al organizador de este comportamiento.
- Un enlace perdido se rota y se reenvía; no se recupera, porque el sistema no conserva el original.
- La interfaz del organizador debe facilitar copiar, enviar y rotar enlaces uno a uno y en lote.
- Los pases con QR llevan un token propio, y su verificación exige la sesión del organizador.

## Verificación

- El token tiene 22 caracteres base64url de 16 bytes aleatorios y la base solo contiene huellas (una prueba busca el valor en claro en todas las tablas).
- Un token revocado, rotado o inexistente recibe la misma respuesta.
- Todas las rutas con token devuelven los encabezados de la decisión 6 y los registros no contienen tokens.
- El límite de frecuencia detiene un barrido de intentos repetidos.

## Referencias

- OWASP, [Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) (al menos 64 bits de entropía para un identificador de sesión) y [Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) (tokens aleatorios, suficientemente largos, almacenados de forma segura, de un solo uso y con vencimiento).
- Google Search Central, [bloquear la indexación con `noindex`](https://developers.google.com/search/docs/crawling-indexing/block-indexing).
- MDN, [`Referrer-Policy`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy) y [`frame-ancestors`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors).
