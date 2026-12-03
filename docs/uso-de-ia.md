# Uso de inteligencia artificial

Este proyecto se hizo con ayuda de IA. Aquí se explica qué hizo la IA, qué decidió el autor y qué se revisó a mano.
El autor es responsable del resultado y debe poder explicar cada parte del código.

## Herramientas

| Herramienta       | Para qué se usó                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| **Claude Code**   | Generar el código para frameworks, base de datos, APIs, Chatbot
                      fase por fase, escribir y correr las pruebas, hacer los commits y redactar esta documentación.                   | 
| **Google Gemini** | Dentro del sitio: responde en el asistente de apoyo (fase 8), siempre detrás del filtro de crisis del servidor.  |

## Cómo se trabajó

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

