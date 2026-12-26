# ADR 0002: servidor integrado en Next.js

- **Estado:** Aceptada como diseño; no implementada.
- **Fecha:** 2026-12-26

## Contexto

El prototipo es una aplicación Next.js sin servidor ([ADR 0001](0001-local-front-end.md)): todo se valida y se guarda en el navegador. La versión de producción necesita lo que un navegador no puede garantizar: cuentas, una base compartida, tokens que no se pueden leer desde el cliente, subida de imágenes y envío de correo. La especificación propone Next.js con Route Handlers y Server Actions. Falta decidir si ese servidor vive dentro del mismo proyecto o fuera de él.

La guía de seguridad de Next.js advierte que una Server Action debe tratarse con las mismas consideraciones que un punto de acceso público y que hay que verificar si la persona puede hacer la mutación; recomienda además una capa de acceso a datos solo del servidor que concentre autenticación, autorización y lógica de base de datos.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **Servidor integrado en Next.js**: Route Handlers y Server Actions con una capa de acceso a datos | Un solo proyecto, un lenguaje y tipos compartidos entre formulario y servidor; un solo proceso que desplegar y probar | La lógica de servidor queda acoplada al framework de interfaz; una Server Action se invoca como un punto de acceso público |
| API separada (NestJS, Fastify u otra) y Next.js solo como cliente | Límite explícito entre interfaz y reglas; reutilizable por una aplicación móvil futura | Dos proyectos, dos despliegues y un contrato que mantener sin que hoy exista un segundo cliente |
| Servicio gestionado con acceso directo a la base desde el navegador | Menos código de servidor | La autorización se reparte en políticas de la base, que hay que probar aparte; acopla datos y cuentas a un proveedor |

## Decisión

1. **Un solo proyecto Next.js** con la interfaz y el servidor. Las mutaciones del organizador son Server Actions; las rutas públicas y las que entregan archivos o exportaciones son Route Handlers.
2. **Una capa de acceso a datos solo del servidor.** Sus módulos importan `server-only`, son los únicos que importan el cliente de base de datos y reciben siempre la identidad ya verificada. Una regla de ESLint prohíbe importar el cliente de base de datos desde cualquier otro lugar.
3. **Cada Server Action y cada Route Handler verifica por su cuenta** la sesión y la propiedad del evento. No basta con que la página que los muestra ya lo haya hecho.
4. **Zod en cada frontera** y un solo esquema compartido entre el formulario y el servidor.
5. **Respuestas con campos explícitos.** Las rutas públicas devuelven un objeto armado a mano con los datos mínimos; nunca una fila de la base.
6. **Trabajo pesado dentro de límites.** El procesamiento de imágenes y el envío de correo se hacen en la solicitud con límites de tamaño y de tiempo. Si la carga lo exige, se agrega una cola respaldada por PostgreSQL, sin introducir otro servicio.
7. **La demostración estática** se conserva o se retira según la [pregunta abierta 4](../ROADMAP.md#preguntas-abiertas). Conservarla exige una interfaz de repositorio con dos implementaciones, la del navegador y la del servidor.

## Consecuencias

- El despliegue es un proceso Node más PostgreSQL y almacenamiento de objetos.
- Las reglas de acceso se concentran en un solo módulo que se puede revisar entero y probar con dos cuentas.
- Si aparece un segundo cliente, la capa de acceso a datos ya separa la lógica y se puede exponer como API sin reescribirla.
- Una Server Action nueva sin comprobación es una vulnerabilidad: por eso la regla de ESLint y la prueba que recorre todas las acciones son parte de la decisión, no un complemento.

## Verificación

- Un componente de cliente que importe la capa de acceso a datos rompe la compilación.
- Una prueba enumera todas las Server Actions y Route Handlers protegidos y comprueba que rechazan una solicitud sin sesión y una sesión de otra cuenta.
- Ninguna ruta pública devuelve campos que no estén en su objeto de respuesta (prueba de contrato por ruta).

## Referencias

- Next.js, [guía de autenticación](https://nextjs.org/docs/app/guides/authentication) y [seguridad de los datos](https://nextjs.org/docs/app/guides/data-security).
