# Arquitectura y decisiones técnicas

Este documento explica cómo está construido Mental Space y por qué se tomó cada decisión.

## Vista general

```mermaid
flowchart LR
    U[Navegador o PWA] -->|HTML, CSS y JS| V[Vercel: sitio estático en dist/]
    U -->|fetch /api/...| F[Vercel: funciones Node.js en api/]
    F -->|supabase-js con service role| S[(Supabase: PostgreSQL con RLS)]
    U -.->|sin internet| SW[Service Worker: caché]
    U -->|mosaicos del mapa| O[OpenStreetMap]
```

1. El navegador descarga el sitio estático que Vite generó en `dist/`.
2. Cada página primero muestra los datos locales (los JSON de `src/data`, incluidos en el código) y luego intenta
   pedir la versión actualizada a `/api`. Si la API falla o tarda más de 5 segundos, se queda con los datos locales.
3. Las funciones de `/api` corren en Vercel, validan la entrada con Zod y consultan Supabase con una clave que solo
   existe en las variables de entorno del servidor.
4. El Service Worker guarda las páginas y archivos en caché para que la app se pueda instalar y **Pide ayuda funcione
   sin internet**.

## Frontend

| Decisión                                                                                     | Por qué                                                                                                                                                                                 |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTML, CSS y JavaScript sin framework                                                         | Es la base que pide el proyecto y mantiene el sitio ligero (Lighthouse ≥ 90).                                                                                                           |
| Vite como bundler, en modo de varias páginas (`appType: 'mpa'`)                              | Cada sección es un HTML real, bueno para SEO y para que funcione sin JavaScript lo esencial. Vite minifica, agrega hashes a los archivos y sirve en desarrollo con recarga instantánea. |
| Partials propios (`<!-- @include header -->`) con un plugin de Vite (`vite/htmlPartials.js`) | La barra de navegación, el pie, el botón de ayuda y el modal de edad se escriben una sola vez y se insertan en cada página al compilar, sin JavaScript extra en el navegador.           |
| CSS con variables, BEM y `clamp()`                                                           | Los temas (claro, oscuro, contraste) y los grupos de edad solo cambian variables con `data-theme` y `data-age-group` en `<html>`.                                                       |
| `public/theme-init.js` antes de pintar                                                       | Aplica tema, tamaño de letra y edad antes de que se vea la página, para que no haya parpadeo.                                                                                           |
| ES Modules separados en `modules/`, `pages/`, `services/` y `utils/`                         | Cada archivo tiene una responsabilidad y se puede probar por separado. La lógica pura (filtros, cálculos, validaciones) está separada del DOM.                                          |
| Chart.js y Leaflet con `import()` dinámico                                                   | Solo se descargan en las páginas que los usan, lo que mejora el rendimiento.                                                                                                            |
| Fuentes Nunito e Inter alojadas en el sitio                                                  | Sin Google Fonts: más privacidad, funciona offline y permite una política de seguridad (CSP) estricta.                                                                                  |
| Elementos creados con `textContent` (`utils/dom.js`)                                         | Nunca se usa `innerHTML` con datos, así se evita inyección de código (XSS).                                                                                                             |

### Registro por edad

El modal de bienvenida pide solo la edad y la convierte en un grupo (`child`, `teen`, `young`, `adult`, `senior` o
`none`). El grupo se guarda en `localStorage` y se aplica como atributo en `<html>`. Con eso:

- El CSS cambia tamaños de letra y de botones (por ejemplo, más grandes para personas mayores).
- El JavaScript ordena y filtra los temas, los consejos y los mensajes de bienvenida para ese grupo.
- Menores de 12 años ven un mensaje para pedir a un adulto que los acompañe.

No se guarda ni se envía la edad exacta, ni ningún dato personal.

## Backend (Vercel Functions)

| Ruta                        | Uso                                                                            |
| --------------------------- | ------------------------------------------------------------------------------ |
| `GET /api/resources`        | Líneas y centros de atención, filtrados por región y tipo.                     |
| `GET /api/content`          | Temas de Aprende, filtrados por grupo de edad.                                 |
| `GET /api/quote`            | Frase del día (calculada con la zona horaria de la Ciudad de México).          |
| `GET/POST/DELETE /api/mood` | Sincronización opcional y anónima del diario de ánimo con un código aleatorio. |
| `POST /api/feedback`        | Comentarios del formulario de Acerca de.                                       |
| `POST /api/chat`            | Asistente de apoyo: filtro de crisis y después Google Gemini.                  |

Decisiones:

- **Respuesta uniforme `{ ok, data, error }`** en todas las rutas para que el cliente las maneje igual.
- **Zod** valida parámetros y cuerpos; un dato inválido responde 400 con un mensaje claro.
- **CORS** solo permite el mismo dominio y el que se configure en `ALLOWED_ORIGIN`.
- **Límite de envíos** con una tabla de Supabase y la función `hit_rate_limit`. La IP se guarda solo como hash
  SHA-256, nunca en texto. Si el límite falla, la petición sigue (no se bloquea a nadie por un error interno).
- **Honeypot** en el formulario de comentarios para frenar bots sin pedir captchas.
- Cada función exporta `createHandler(deps)` para poder probarla con un Supabase falso.
- Sin variables de entorno, la API responde 503 `NOT_CONFIGURED` y el sitio sigue funcionando con datos locales.

## Chatbot (fase 8)

Flujo de `POST /api/chat` (sección 9.8 de SPEC.md):

1. **Zod** valida el mensaje (máximo 1000 caracteres) y un historial corto (máximo 10 turnos).
2. **Filtro de crisis** (`api/_lib/crisis.js`), antes que todo lo demás: normaliza el texto (sin acentos, mayúsculas
   ni signos) y lo compara con una lista de palabras y frases de riesgo. Si hay coincidencia, **no se llama a la IA**:
   se responde un mensaje empático fijo con 911, Línea de la Vida (800 911 2000) y SAPTEL (55 5259 8121), y el
   navegador muestra los botones para llamar. Funciona aunque falte la clave de la IA.
3. **Límite** de 20 mensajes cada 10 minutos por IP (misma tabla `rate_limits`).
4. **Gemini** (`api/_lib/gemini.js`) se llama con `fetch` a la API REST `generateContent`. La clave
   `GEMINI_API_KEY` solo existe en Vercel; el navegador nunca habla con Google, por eso la CSP no cambia
   (`connect-src 'self'`). El modelo se puede cambiar con `GEMINI_MODEL`; si uno no existe o se acabó su cuota
   gratuita, se prueba el siguiente de la lista.
5. El **prompt de sistema** limita al bot a apoyo emocional general, explicar las herramientas del sitio y orientar
   hacia ayuda profesional. Prohíbe diagnósticos, medicamentos, consejos clínicos y detalles de autolesión. Además se
   piden los filtros de seguridad de Gemini en su nivel más estricto.
6. Si no hay clave o Gemini falla, se responde 503/502 con un mensaje amable; el resto del sitio no se afecta.

**Privacidad:** no se guardan conversaciones. El historial vive solo en la memoria de la página y se manda con cada
mensaje; el servidor no lo escribe en ninguna parte ni lo registra en los logs. El aviso "Soy un asistente
automático, no un profesional." está siempre visible sobre el chat.

## Base de datos (Supabase)

`db/schema.sql` crea las tablas `resources`, `content`, `quotes`, `mood_entries`, `feedback` y `rate_limits`.

- **Row Level Security** activado en todas. El público solo puede leer `resources`, `content` y `quotes`.
- Las demás tablas solo las toca el servidor con la clave `service_role`, que nunca llega al navegador.
- `db/seed.sql` se genera con `npm run db:seed` a partir de los mismos JSON del sitio, así los datos locales y los de
  la base nunca se contradicen.
- Ambos archivos se pueden ejecutar varias veces sin duplicar datos.

## PWA y modo sin internet

- `manifest.json` con íconos normales y "maskable" para que se instale en Android, iOS y escritorio.
- `public/sw.js`:
  - Páginas y `/api`: primero red, si no hay, caché.
  - Archivos con hash (CSS, JS, fuentes): primero caché.
  - Sin internet y sin la página en caché: muestra **Pide ayuda**.
  - Nunca guarda en caché `/api/mood` ni peticiones POST o DELETE (datos privados).
- El plugin `vite/pwa.js` inyecta en `sw.js` la lista exacta de archivos generados y una versión nueva en cada build.

## Seguridad

`vercel.json` agrega cabeceras: Content-Security-Policy estricta (solo scripts propios), `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` y HSTS. Los secretos solo viven en
las variables de entorno de Vercel; `.env` está en `.gitignore`.

## Contenido seguro

- Cada tema tiene su fuente oficial (OMS, UNICEF o CONASAMA de la Secretaría de Salud).
- La autoevaluación es orientativa y siempre recomienda buscar ayuda profesional.
- Si el texto menciona una crisis, se muestran de inmediato las líneas de ayuda.
- Los datos de Oaxaca que no se pudieron verificar quedan marcados como "pendiente de verificar" en lugar de inventarse.

## Qué se dejó fuera

- **Dominio propio:** se usa `mental-space-mu.vercel.app` mientras se decide.
