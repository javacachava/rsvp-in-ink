# Operación local

Con Node 24: `npm ci`, `npm run dev` y abrir `http://127.0.0.1:4324/`. Para compilación: `npm run lint`, `npm run typecheck`, `npm run build` y `npm run start` en el puerto 4325. Ejecutar `RSVP_ORIGIN=http://127.0.0.1:4325 npm test` con los navegadores de Playwright disponibles. El directorio de desarrollo `.next-dev` se separa de la compilación `.next`.

Los datos y fotografías de prueba permanecen en `localStorage` e IndexedDB del navegador. La imagen del formulario básico es temporal; las imágenes de estudio y galería se guardan en IndexedDB por evento. Limpiar los datos del sitio borra ambas clases de almacenamiento; no hay copia de seguridad ni sincronización. No usar datos personales reales. Al duplicar se copian los campos, el diseño guardado, la galería, los invitados, las mesas, la agenda y los gastos. Las respuestas, entradas y entregas registradas empiezan vacías; la imagen temporal del formulario básico no se copia.

No se requieren credenciales ni servicios de pago; no se ha publicado. Las rutas de invitado son demostraciones del mismo navegador. Para un despliegue futuro se necesitarían un servidor adecuado, autorización, autenticación, aislamiento, protección de datos y pruebas de seguridad.

La primera fotografía de la galería es la portada persistente de la invitación; «Usar como portada» permite elegir otra y «Usar portada de referencia» recupera la imagen de la plantilla sin borrar las fotos propias. La imagen del formulario básico sigue siendo una vista temporal y tiene prioridad mientras esté cargada. Sin fotografía propia, cada plantilla muestra imágenes de referencia acreditadas.

Para probar un sitio, abre «Ver sitio del evento». Para una experiencia individual, abre el pase de un invitado y pulsa «Abrir sitio personalizado». Estas rutas solo leen los datos del navegador actual y no son enlaces públicos.

En «Mesas», crea una mesa y arrástrala en el plano; también puedes enfocarla y usar las flechas del teclado. Sus coordenadas se guardan en el evento local. El plano no impide solapar mesas ni representa medidas del recinto. Los eventos creados antes de este cambio siguen siendo legibles.

En el sitio individual, el pase muestra la respuesta guardada y su QR funciona únicamente con el registro del mismo navegador. En la galería ampliada se puede cambiar de imagen mediante los botones, las flechas del teclado o un deslizamiento táctil.
