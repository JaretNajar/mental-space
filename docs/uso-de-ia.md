# Uso de inteligencia artificial

Este proyecto se hizo con ayuda de IA. Aquí se explica qué hizo la IA, qué decidió el autor y qué se revisó a mano.
El autor es responsable del resultado y debe poder explicar cada parte del código.

## Herramientas

| Herramienta       | Para qué se usó                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Claude** (chat) | Planear la idea, el público, las funciones y escribir la especificación ([SPEC.md](../SPEC.md)).                 |
| **Claude Code**   | Generar el código fase por fase, escribir y correr las pruebas, hacer los commits y redactar esta documentación. |
| **Google Gemini** | Dentro del sitio: responde en el asistente de apoyo (fase 8), siempre detrás del filtro de crisis del servidor.  |

## Cómo se trabajó

1. Con Claude se escribió `SPEC.md`: concepto, tecnologías, páginas, reglas de contenido seguro, base de datos y
   las 11 fases de trabajo.
2. Claude Code leyó la especificación y construyó **una fase a la vez**. Al terminar cada fase:
   - corrió ESLint y las pruebas automáticas;
   - hizo un commit con formato Conventional Commits;
   - explicó en español qué hizo y cómo funciona.
3. El autor revisaba la explicación y el sitio, y decidía si seguir con la siguiente fase.

El historial de commits en GitHub muestra este avance fase por fase.

## Decisiones que tomó el autor

- Proyecto **individual**, a nombre de Ian Jaret Najar Figueroa.
- Usar **solo servicios con plan gratuito**.
- Crear y conectar sus propias cuentas de **GitHub, Vercel y Supabase** (la IA nunca tuvo acceso a las claves).
- Crear un **repositorio nuevo y vacío** (`JaretNajar/mental-space`) en lugar de reutilizar otro.
- Dejar el **dominio propio para después** y publicar en `mental-space-mu.vercel.app`.
- Agregar el **chatbot (fase 8)** al final, con una clave gratuita de Google Gemini que él mismo creó y guardó en Vercel.
- Avanzar o detener cada fase.

## Decisiones que propuso la IA y aceptó el autor

- Usar las **8 regiones oficiales de Oaxaca** en lugar de la lista de la especificación, que mezclaba nombres.
- **No inventar** teléfonos ni direcciones de Oaxaca: los que no se pudieron verificar quedan marcados como
  "pendiente de verificar".
- Alojar las fuentes en el propio sitio (sin Google Fonts) por privacidad y para que funcione sin internet.
- Guardar el límite de envíos en una tabla de Supabase y las IP solo como hash.
- Mostrar primero los datos locales y después los de la API, para que el sitio nunca se quede en blanco.

## Reglas que se le dieron a la IA

- Nunca poner claves o secretos en el código (solo variables de entorno y `.env.example`).
- Seguir las reglas de contenido seguro: sin diagnósticos, con fuentes oficiales y con líneas de ayuda siempre visibles.
- Priorizar accesibilidad (WCAG 2.1 AA), rendimiento y privacidad.
- Responder y comentar en español.

## Qué se revisó a mano

La IA puede equivocarse, sobre todo con datos de contacto y enlaces. Lista de revisión del autor
(marcar al completar, con fecha):

- [ ] Los teléfonos de las líneas nacionales en `src/data/recursos.json` (llamar o revisar la página oficial).
- [ ] Los enlaces "Fuente:" de cada tema, consejo y mito abren la página correcta.
- [ ] Los datos de Oaxaca marcados como "pendiente de verificar".
- [ ] La redacción del contenido es clara y adecuada para cada edad.
- [ ] El sitio publicado funciona en un celular real (ver la lista en [pruebas.md](pruebas.md)).
- [ ] Entender cada carpeta del código: `src/js/modules`, `api/`, `db/`, `public/sw.js` (ver
      [arquitectura.md](arquitectura.md)).

## Lo que aprendí

_Sección para que el autor escriba con sus propias palabras qué aprendió y qué haría diferente._
