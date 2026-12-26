# ADR 0001 — Frontend local independiente

**Estado:** aceptada para revisión local.

RSVP in Ink se mantiene separado del portafolio Kinetic, con Next.js, dependencias y lockfile propios. El alcance autorizado cubre el frontend; el backend del plan maestro, la autenticación, los tokens y la privacidad multiusuario no se han implementado. La UI identifica el contenido como ficticio y no ofrece publicación real. La persistencia local es solo una herramienta de demostración, no una cuenta ni una lista privada.

Se usa Temporal para rechazar horas que no existen y solicitar una elección cuando una hora se repite. El almacenamiento compara revisiones para advertir escrituras obsoletas, sin garantía transaccional entre pestañas. Si hay una implementación posterior con servidor, esas validaciones deberán aplicarse también en el servidor y no confiar en el cliente.
