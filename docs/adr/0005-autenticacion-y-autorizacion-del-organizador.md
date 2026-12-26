# ADR 0005: autenticación y autorización del organizador

- **Estado:** Aceptada como diseño; no implementada. **Se aparta de la especificación**, que propone Auth.js.
- **Fecha:** 2026-12-26

## Contexto

El prototipo no tiene cuentas: cualquier persona que abra la aplicación en un navegador ve y cambia todo lo que ese navegador guarda. En producción, la lista de invitados es información privada del organizador, así que hay que decidir cómo se identifica a esa persona y cómo se garantiza que una cuenta nunca lea ni cambie el evento de otra.

La especificación propone Auth.js. Al revisar la documentación vigente, el proyecto Auth.js declara que ahora forma parte de Better Auth. Su página de migración dice que, si la configuración actual funciona bien, no hay urgencia por migrar y que el equipo de Better Auth sigue atendiendo parches de seguridad y problemas críticos, pero que para un proyecto nuevo recomienda con firmeza usar Better Auth. Esto es un proyecto nuevo.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **Better Auth con el adaptador de Prisma** | Recomendado por el propio Auth.js para proyectos nuevos; sesiones en la base; límite de frecuencia integrado con almacenamiento configurable | Proyecto de cambios frecuentes; hay que fijar versiones y leer el registro de cambios |
| Auth.js | Es lo que propone la especificación y está muy extendido | Ya no es la recomendación para proyectos nuevos; el proveedor de credenciales no persiste usuarios y obliga a sesiones JWT |
| Servicio de identidad gestionado (por ejemplo Clerk, Auth0 o Cognito) | Menos código propio de autenticación | Dependencia y costo de un proveedor, y los datos de cuenta fuera de nuestra base |
| Sesiones propias | Control total | Reimplementar una pieza crítica de seguridad sin necesidad |

## Decisión

1. **Better Auth** con el adaptador de Prisma sobre PostgreSQL, con un único cliente de Prisma reutilizado. Se aparta de la especificación y el motivo es la fuente citada arriba.
2. **Método de acceso en la primera versión:** correo y contraseña. La verificación de correo y el restablecimiento de contraseña dependen del adaptador de correo ([ADR 0006](0006-imagenes-del-organizador-y-correo-opcional.md)) y entran en la fase 4. El resto de métodos es la [pregunta abierta 2](../ROADMAP.md#preguntas-abiertas).
3. **Sesiones en la base** con cookie. Una prueba comprueba que la cookie de sesión sea `HttpOnly`, `Secure` y tenga `SameSite`, en lugar de suponerlo por defecto.
4. **Autorización por propietario en la capa de acceso a datos.** Toda consulta de un evento incluye `owner_id` en la misma condición, de modo que un evento ajeno devuelve lo mismo que uno inexistente. Un auxiliar `requireOwnedEvent` es el único camino para obtener un evento desde una Server Action o un Route Handler.
5. **Un solo rol** en la primera versión: el organizador. Los coorganizadores (miembros de un evento con permisos propios) quedan fuera de esta decisión.
6. **Límite de frecuencia con almacenamiento en la base.** Better Auth lo activa por defecto solo en producción, con ventana de 10 segundos y 100 solicitudes, y guarda los contadores en memoria, que no se comparten entre instancias; se configura `storage: "database"` y reglas más estrictas para el inicio de sesión y el restablecimiento de contraseña.
7. **Eliminación de cuenta** que elimina en cascada sus eventos, invitados, tokens e imágenes.

## Consecuencias

- Las pruebas de autenticación y de autorización son parte del CI desde la fase 1; una actualización de Better Auth no se acepta sin que pasen.
- El esquema de Better Auth convive con el nuestro en la misma base y se migra con Prisma.
- Si el proyecto cambia de rumbo, la autenticación queda detrás de la capa de acceso a datos y se puede sustituir sin tocar el resto.

## Verificación

- Con dos cuentas, la B no puede leer, cambiar ni eliminar el evento de la A, y la respuesta es la misma que ante un evento que no existe.
- Sin sesión, toda acción protegida se rechaza (prueba que recorre la lista completa).
- La cookie de sesión tiene los atributos esperados.
- El límite de frecuencia del inicio de sesión se comparte entre dos instancias.

## Referencias

- Auth.js, [migrar a Better Auth](https://authjs.dev/getting-started/migrate-to-better-auth) y [proveedor de credenciales](https://authjs.dev/getting-started/authentication/credentials).
- Better Auth, [límite de frecuencia](https://www.better-auth.com/docs/concepts/rate-limit) y [adaptador de Prisma](https://www.better-auth.com/docs/adapters/prisma).
- Next.js, [guía de autenticación](https://nextjs.org/docs/app/guides/authentication).
