# Mental Space: especificación del proyecto

> Documento para entregar a Claude Code. Guárdalo en la raíz del repositorio como `SPEC.md` y pídele a Claude Code que lo lea antes de cada fase.

---

## 0. Instrucciones para Claude Code

Eres un desarrollador Full Stack Senior. Vas a construir **Mental Space**, un sitio web de salud mental en español para todo público en México, con énfasis en **Oaxaca**. Es un proyecto final escolar que se califica con estos criterios:

- Base obligatoria: **HTML, CSS y JavaScript**.
- Puntos extra: frameworks, Node.js, bases de datos, APIs, chatbots, servicios en la nube.
- Interfaz **responsiva**, navegación funcional y funciones que cumplan el propósito.
- Publicado en Internet con **URL pública**.
- Entregables: sitio publicado, URL, repositorio, documentación (tecnologías, pruebas, proceso de publicación) y demostración.

Reglas generales:
1. Trabaja **por fases** (sección 11). Al terminar cada fase, ejecuta las pruebas y haz commit con mensajes en formato Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`).
2. Escribe código limpio, comentado en español donde aporte, y modular.
3. Nunca pongas claves o secretos en el código: usa variables de entorno y un `.env.example`.
4. Prioriza **accesibilidad (WCAG 2.1 AA)**, rendimiento y privacidad.
5. Sigue las reglas de contenido seguro de la sección 9 **sin excepción**.

---

## 1. Concepto

**Mental Space** es un espacio seguro y tranquilo para:
- Entender qué pasa en tu mente (información clara y sin estigma).
- Cuidarte con herramientas prácticas (respiración, anclaje, diario de ánimo).
- Encontrar ayuda real y cercana (líneas nacionales y recursos en Oaxaca).

El contenido **se adapta a la edad** del usuario mediante un registro mínimo que solo pide la edad.

Lema sugerido: *"Un espacio para tu mente."*

---

## 2. Stack tecnológico

| Capa | Tecnología | Por qué |
|---|---|---|
| Frontend | **HTML5 + CSS3 + JavaScript (ES Modules)** con **Vite** como bundler | Cumple la base obligatoria y añade herramientas profesionales |
| Estilos | CSS moderno: variables, Grid, Flexbox, `clamp()`, metodología BEM | Responsivo sin depender de frameworks pesados |
| Gráficas | **Chart.js** | Gráfica del diario de ánimo |
| Mapa | **Leaflet + OpenStreetMap** | Mapa de centros de atención, sin API key |
| Backend | **Node.js** con **Vercel Serverless Functions** (`/api`) | API REST en la nube sin servidor que se duerma durante la demo |
| Base de datos | **PostgreSQL en Supabase** | Recursos, contenido por edad, frases y registros anónimos |
| Validación | **Zod** | Valida todas las entradas de la API |
| PWA | Service Worker + `manifest.json` | Se instala en el celular y **las líneas de ayuda funcionan sin internet** |
| Pruebas | **Vitest** (unitarias), **Playwright** (end-to-end), **Lighthouse CI**, **axe-core** (accesibilidad) | Evidencia de pruebas para la documentación |
| Calidad | ESLint + Prettier + Husky (pre-commit) | Código consistente |
| CI/CD | **GitHub Actions**: lint, tests y Lighthouse en cada push; deploy automático en Vercel | Proceso de publicación profesional |
| Chatbot (opcional, fase 8) | API de IA llamada **solo desde el backend**, con filtro de crisis previo | Funcionalidad avanzada con seguridad |

---

## 3. Estructura del repositorio

```
mental-space/
├── public/
│   ├── manifest.json
│   ├── icons/
│   └── sw.js
├── src/
│   ├── index.html
│   ├── pages/            # aprende.html, herramientas.html, ayuda.html, consejos.html, mitos.html, acerca.html
│   ├── css/
│   │   ├── base/         # reset, variables, tipografía
│   │   ├── components/   # botones, tarjetas, navbar, modal, toast
│   │   ├── layouts/
│   │   └── themes/       # claro, oscuro, alto-contraste
│   ├── js/
│   │   ├── main.js
│   │   ├── modules/      # ageGate.js, breathing.js, grounding.js, moodTracker.js, map.js, theme.js, crisisButton.js, chatbot.js
│   │   ├── services/     # api.js (fetch con manejo de errores), storage.js
│   │   └── utils/
│   └── data/             # respaldo JSON offline: recursos.json, contenido.json, frases.json
├── api/                  # Vercel Serverless Functions
│   ├── resources.js
│   ├── content.js
│   ├── quote.js
│   ├── mood.js
│   ├── feedback.js
│   └── chat.js           # opcional
├── db/
│   ├── schema.sql
│   └── seed.sql
├── tests/
│   ├── unit/
│   └── e2e/
├── docs/
│   ├── arquitectura.md
│   ├── pruebas.md
│   ├── publicacion.md
│   ├── uso-de-ia.md
│   └── capturas/
├── .github/workflows/ci.yml
├── .env.example
├── SPEC.md
└── README.md
```

---

## 4. Registro por edad (adaptación del contenido)

### Flujo
1. En la primera visita aparece un **modal de bienvenida** animado: "¡Hola! Para mostrarte contenido pensado para ti, ¿cuántos años tienes?"
2. Campo numérico (o selector de rango) y botón **Continuar**. Debajo: "No pedimos tu nombre, correo ni ningún dato personal."
3. Se calcula el grupo de edad y se guarda en `localStorage` (`ms_ageGroup`). En el backend solo se envía el **grupo**, nunca la edad exacta.
4. En el menú hay un botón **"Cambiar edad"** para editarlo cuando quiera.
5. El modal se puede cerrar ("Prefiero no decirlo"). En ese caso se muestra el contenido general.

### Grupos y cómo cambia el sitio

| Grupo | Edad | Tono y diseño | Temas destacados | Extras |
|---|---|---|---|---|
| `teen` | 12–17 | Cercano, lenguaje sencillo, colores más vivos, ilustraciones | Escuela y exámenes, bullying y ciberacoso, redes sociales, autoestima, cambios de la adolescencia, cómo hablar con tus papás | Mensaje permanente: "Habla con un adulto de confianza". Contenido revisado para menores |
| `young` | 18–29 | Directo y moderno | Ansiedad, estrés universitario, primer empleo, relaciones, soledad, uso de redes | Técnicas rápidas para crisis de ansiedad |
| `adult` | 30–59 | Sereno y práctico | Burnout laboral, estrés económico, crianza, duelo, sueño | Tips para pausas en el trabajo |
| `senior` | 60+ | Letra más grande por defecto (+2 px base), botones grandes, alto contraste | Soledad, duelo, jubilación, cuidado de la memoria, conexión con la familia | Interfaz simplificada |
| Menores de 12 | <12 | Pantalla amable | — | "Este sitio es para mayores de 12. Habla con un adulto de confianza." y líneas de ayuda |

### Implementación técnica
- `ageGate.js` expone `getAgeGroup()` y `setAgeGroup()`.
- El `<body>` recibe un atributo `data-age-group="teen"` y el CSS cambia variables (tamaño de letra, paleta) con selectores `[data-age-group="senior"] { --font-base: 1.125rem; }`.
- Las tarjetas de contenido se piden a `GET /api/content?group=teen` y se renderizan dinámicamente. Si falla la red, se usa `src/data/contenido.json`.

---

## 5. Páginas y funcionalidades

### 5.1 Inicio (`index.html`)
- **Hero** con fondo en degradado suave animado y saludo según la hora ("Buenos días / tardes / noches") y el grupo de edad.
- **Frase del día** (`GET /api/quote`).
- **Check-in rápido**: "¿Cómo te sientes hoy?" con 5 emojis. Al elegir uno, sugiere una herramienta o un consejo (por ejemplo, "ansioso/a" → respiración).
- Accesos rápidos en tarjetas: Aprende · Herramientas · Consejos · Pide ayuda.
- Sección "No estás solo/a" con un dato de concientización y su fuente.

### 5.2 Aprende (`aprende.html`)
- Tarjetas por tema: ansiedad, depresión, estrés, burnout, duelo, sueño, autoestima y ciberacoso (los temas se ordenan según el grupo de edad).
- Cada tema abre un detalle con: **Qué es · Señales comunes · Qué puedes hacer hoy · Cuándo buscar ayuda profesional**.
- Buscador y filtros por tema.

### 5.3 Herramientas (`herramientas.html`)
1. **Respiración guiada**: círculo animado que crece y se encoge. Modos: caja (4-4-4-4), 4-7-8 y respiración simple. Temporizador de 1, 3 o 5 minutos y sonido suave opcional.
2. **Anclaje 5-4-3-2-1**: asistente paso a paso ("Nombra 5 cosas que ves…") con barra de progreso.
3. **Diario de ánimo**: el usuario registra su ánimo (1–5), una etiqueta de emoción y una nota opcional. Se guarda **localmente** (privacidad). Gráfica semanal y mensual con Chart.js. Botón para exportar en CSV y para borrar todo.
   - Opción de **sincronización anónima**: genera un código aleatorio (UUID) y guarda las entradas en Supabase vinculadas solo a ese código, para verlas en otro dispositivo. Sin correo ni contraseña.
4. **Autoevaluación de bienestar** (orientativa): unas 8 preguntas sobre sueño, energía, ánimo y estrés en las últimas 2 semanas. Resultado en tres niveles con recomendaciones. Texto visible: *"Esto no es un diagnóstico."* Si el resultado es alto, se muestra de inmediato la sección de ayuda.
5. **Plan de calma personal**: el usuario escribe qué lo calma, a quién puede llamar y qué lugares le dan paz. Se guarda localmente y se puede descargar o imprimir.

### 5.4 Consejos (`consejos.html`)
- Tarjetas con hábitos: sueño, movimiento, conexión social, límites con redes sociales, alimentación regular, pausas (Pomodoro), gratitud y contacto con la naturaleza.
- Filtro según el grupo de edad.
- Botón **"Dame un consejo"** que muestra uno al azar con animación de tarjeta.

### 5.5 Pide ayuda (`ayuda.html`), la página más importante
- **Banner superior**: "Si estás en peligro inmediato, llama al **911**."
- **Líneas nacionales** (tarjetas grandes con botón `tel:` para llamar con un toque).
- **Recursos en Oaxaca** con un mapa de Leaflet centrado en Oaxaca y un filtro por región (Valles Centrales, Istmo, Costa, Mixteca, Sierra, Cuenca, Cañada, Papaloapan).
- **Qué esperar cuando llamas** (explicación tranquila en 4 pasos).
- **¿Te preocupa alguien?** Cómo acompañar: escuchar sin juzgar, no minimizar, preguntar directamente cómo está, acompañar a buscar ayuda y no dejarlo solo si está en riesgo.
- **Señales de alerta** que requieren ayuda inmediata.
- Esta página la guarda en caché el Service Worker para que **funcione sin internet**.

### 5.6 Mitos y realidades (`mitos.html`)
- Tarjetas que giran (flip 3D): por un lado el mito y por el otro la realidad.
- Preguntas frecuentes en acordeón accesible (`<details>`/`<summary>` o ARIA).

### 5.7 Acerca de (`acerca.html`)
- Propósito del proyecto, autor, tecnologías.
- **Aviso**: "Mental Space es un recurso informativo y no sustituye la atención de un profesional de la salud mental."
- Aviso de privacidad breve: qué se guarda (solo el grupo de edad y los datos locales) y qué no.
- Formulario de **retroalimentación** (`POST /api/feedback`), con validación, honeypot anti-spam y límite de envíos.

### 5.8 Elementos globales (en todas las páginas)
- **Botón flotante "Necesito ayuda ahora"** (rojo suave, siempre visible). Abre un modal con 911, Línea de la Vida y SAPTEL. Atajo de teclado: `Alt + H`.
- Navbar fija con menú hamburguesa animado en celular, indicador de página activa y enlace "Saltar al contenido".
- Selector de tema: claro, oscuro y alto contraste.
- Control de tamaño de letra (A− / A+).
- Footer con líneas de ayuda, enlaces y aviso legal.
- Página 404 personalizada y amable.

---

## 6. Diseño y animaciones

### Paleta (variables CSS)
```css
--color-primary: #6B9080;   /* verde salvia */
--color-secondary: #A4C3B2; /* verde menta suave */
--color-accent: #9D8EC7;    /* lavanda */
--color-calm: #8EB8E5;      /* azul cielo */
--color-bg: #F6FFF8;        /* crema verdoso */
--color-text: #2F3E46;
--color-danger: #E07A5F;    /* rojo suave para el botón de ayuda */
```
Todas las combinaciones de texto y fondo deben tener contraste ≥ 4.5:1.

### Tipografía
- Títulos: **Nunito** o **Quicksand** (redondeadas, amables).
- Texto: **Inter** o **Nunito Sans**.
- Escala fluida con `clamp()`.

### Animaciones
- Aparición suave de secciones al hacer scroll (`IntersectionObserver`, fade + slide de 20 px).
- Círculo de respiración con `@keyframes` y texto sincronizado por JS.
- Tarjetas que giran (mitos) y elevación con sombra al pasar el cursor.
- Degradado de fondo animado lento en el hero.
- Transiciones suaves entre temas claro y oscuro.
- Microinteracciones: botones con efecto *ripple*, confeti suave al completar 7 días seguidos en el diario.
- Skeleton loaders mientras carga la API.
- **Obligatorio**: con `@media (prefers-reduced-motion: reduce)` se desactivan o reducen todas las animaciones.

### Responsivo
- Mobile-first. Breakpoints: 480 px, 768 px, 1024 px y 1280 px.
- Probar en 360 px (celular pequeño), 768 px (tablet) y 1440 px (escritorio).

---

## 7. Base de datos (Supabase / PostgreSQL)

```sql
-- Recursos de ayuda
create table resources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text check (type in ('linea','centro','hospital','universidad','organizacion')),
  phone text,
  website text,
  address text,
  region text,            -- 'nacional' o región de Oaxaca
  state text default 'Oaxaca',
  lat double precision,
  lng double precision,
  hours text,
  is_24h boolean default false,
  age_groups text[] default '{all}',
  verified_at date        -- fecha de la última verificación
);

-- Contenido adaptado por edad
create table content (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  topic text,
  title text,
  summary text,
  body jsonb,             -- {que_es, senales, que_hacer, cuando_ayuda}
  age_groups text[] default '{all}',
  sort_order int
);

create table quotes (id serial primary key, text text, author text);

create table mood_entries (
  id uuid primary key default gen_random_uuid(),
  anon_code uuid not null,
  mood smallint check (mood between 1 and 5),
  emotion text,
  note text check (char_length(note) <= 500),
  created_at timestamptz default now()
);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  message text check (char_length(message) <= 1000),
  rating smallint,
  age_group text,
  created_at timestamptz default now()
);
```
- Activar **Row Level Security** en todas las tablas. La lectura pública solo aplica a `resources`, `content` y `quotes`. La escritura solo se hace desde las funciones serverless con la service key (variable de entorno).

## 8. API REST

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/resources?region=istmo&type=linea` | Recursos filtrados |
| GET | `/api/content?group=teen&topic=ansiedad` | Contenido por edad |
| GET | `/api/quote` | Frase del día (determinista según la fecha) |
| GET/POST/DELETE | `/api/mood?code=<uuid>` | Sincronización anónima del diario |
| POST | `/api/feedback` | Retroalimentación |
| POST | `/api/chat` | Chatbot (opcional) |

Requisitos: validación con Zod, respuestas JSON consistentes (`{ ok, data, error }`), códigos HTTP correctos, **rate limiting** por IP, cabeceras de seguridad (CSP, X-Content-Type-Options) configuradas en `vercel.json` y CORS limitado al dominio propio.

---

## 9. Reglas de contenido seguro (obligatorias)

1. Basarse en las recomendaciones de la OMS para comunicar sobre salud mental y suicidio: **nunca** describir métodos, lugares ni detalles de autolesión o suicidio.
2. Lenguaje sin estigma: "persona que vive con depresión", no "depresivo"; nada de "loco", "exagerado" o "es solo estrés".
3. Mensajes de esperanza: la ayuda existe y funciona.
4. Siempre que se mencione una crisis, mostrar las líneas de ayuda en el mismo lugar.
5. El sitio **no diagnostica**. La autoevaluación es orientativa y lo dice claramente.
6. El contenido para `teen` no incluye temas ni lenguaje inapropiados para menores.
7. Cada dato o estadística lleva su fuente (OMS, Secretaría de Salud, CONASAMA, IMSS).
8. **Chatbot** (si se implementa):
   - Antes de llamar a la IA, el backend revisa el mensaje con una lista de palabras y frases de riesgo. Si detecta riesgo, **no llama a la IA** y responde con un mensaje empático fijo más las líneas 911, Línea de la Vida y SAPTEL.
   - El prompt de sistema limita al bot a: dar apoyo emocional general, explicar las herramientas del sitio y orientar hacia la ayuda profesional. Nada de diagnósticos, medicamentos ni consejos clínicos.
   - Aviso visible: "Soy un asistente automático, no un profesional."
   - No se guardan las conversaciones.

---

## 10. Datos iniciales (seed)

### Líneas nacionales (verificadas en diciembre de 2026; revisar antes de entregar)
| Nombre | Teléfono | Horario |
|---|---|---|
| Emergencias | 911 | 24/7 |
| Línea de la Vida (CONASAMA) | 800 911 2000 | 24/7, gratuita y confidencial |
| SAPTEL | 55 5259 8121 | 24/7 |
| IMSS, orientación en salud mental (derechohabientes) | 800 2222 668, opción 4 | Consultar horario |
| Línea de Seguridad y Chat de Confianza (Consejo Ciudadano) | 55 5533 5533 | 24/7 |
| Atención psicológica UNAM | 55 5025 0855 | Consultar horario |

### Oaxaca (completar teléfono, dirección y coordenadas con datos oficiales)
- **Servicios de Salud de Oaxaca (SSO)**: promueve la Línea de la Vida como canal principal de atención.
- **CECOSAMA Santo Domingo Tehuantepec** (Centro Comunitario de Salud Mental y Adicciones, región Istmo).
- **Hospital Psiquiátrico Cruz del Sur** (Valles Centrales).
- **Centros de salud y hospitales generales de SSO**: primer contacto para una valoración.
- Clínicas de psicología universitarias (UABJO y otras): verificar disponibilidad.

> Claude Code: deja estos registros con `phone`, `address`, `lat` y `lng` como `null` y un comentario `// TODO: verificar` hasta que el autor confirme los datos oficiales. **No inventes teléfonos ni direcciones.**

---

## 11. Plan de trabajo por fases (un prompt por fase)

1. **Fase 1, base**: estructura del repositorio, Vite, ESLint/Prettier/Husky, variables CSS, tipografía, navbar responsiva, footer, botón de ayuda global, temas claro/oscuro/alto contraste y página 404.
2. **Fase 2, páginas estáticas**: Inicio, Aprende, Consejos, Mitos y Acerca de con contenido desde JSON local y animaciones de scroll.
3. **Fase 3, registro por edad**: modal, `ageGate.js`, variables CSS por grupo y renderizado dinámico del contenido.
4. **Fase 4, herramientas**: respiración, 5-4-3-2-1, diario de ánimo con Chart.js, autoevaluación y plan de calma.
5. **Fase 5, backend**: Supabase (schema + seed + RLS), funciones `/api`, servicio `api.js` con respaldo offline.
6. **Fase 6, Pide ayuda + mapa**: Leaflet, filtros por región y caché offline.
7. **Fase 7, PWA**: manifest, service worker, instalación y modo sin conexión.
8. **Fase 8 (opcional), chatbot** con filtro de crisis.
9. **Fase 9, pruebas y calidad**: Vitest, Playwright (flujos: registro por edad, respiración, diario y botón de ayuda), axe-core y Lighthouse CI (meta: ≥ 90 en Performance, Accessibility, Best Practices y SEO).
10. **Fase 10, CI/CD y publicación**: GitHub Actions, despliegue en Vercel, variables de entorno y dominio `mental-space.vercel.app` (o el disponible).
11. **Fase 11, documentación**: README y carpeta `docs/` (sección 12).

---

## 12. Documentación (entregable 4)

El **README.md** debe incluir:
- Nombre, descripción, captura principal, **URL pública** e insignias (deploy, CI).
- Problemática que atiende y público objetivo.
- Funcionalidades principales.
- Tecnologías utilizadas (tabla de la sección 2).
- Diagrama de arquitectura (Mermaid): Navegador → Vercel (estático + funciones) → Supabase.
- Cómo correrlo localmente (`npm install`, `.env`, `npm run dev`).
- Enlaces a `docs/`.

Archivos en `docs/`:
- `arquitectura.md`: decisiones técnicas y por qué.
- `pruebas.md`: tipos de pruebas, cómo ejecutarlas, resultados (capturas de Vitest, Playwright y Lighthouse) y pruebas manuales en dispositivos reales.
- `publicacion.md`: paso a paso del despliegue (GitHub → Vercel, Supabase, variables de entorno, CI).
- `uso-de-ia.md`: cómo se usó la IA (Claude para planear la especificación, Claude Code para generar y revisar el código), qué decisiones tomó el autor y qué revisó a mano. **El autor debe entender cada parte del código.**

---

## 13. Checklist final para el 10

- [ ] Sitio publicado con URL pública funcionando.
- [ ] Repositorio público con historial de commits claro.
- [ ] Responsivo en celular, tablet y escritorio.
- [ ] Todas las páginas y enlaces funcionan (sin errores en consola).
- [ ] Registro por edad cambia el contenido de forma visible.
- [ ] Herramientas interactivas funcionando.
- [ ] Base de datos y API en la nube.
- [ ] PWA instalable y página de ayuda disponible offline.
- [ ] Lighthouse ≥ 90 en las cuatro categorías.
- [ ] Pruebas automatizadas pasando en GitHub Actions.
- [ ] Líneas de ayuda verificadas con fecha.
- [ ] Documentación completa, incluido el uso de IA.
- [ ] Guion de demostración listo (sección 14).

## 14. Guion para la presentación (5–7 minutos)

1. **Problema** (30 s): por qué importa la salud mental y la falta de recursos accesibles en Oaxaca.
2. **Registro por edad** (1 min): entrar como adolescente y luego como adulto mayor para mostrar cómo cambia el sitio.
3. **Herramientas** (1.5 min): respiración guiada en vivo con el público, diario de ánimo con gráfica.
4. **Pide ayuda** (1 min): botón global, llamada con un toque, mapa de Oaxaca y modo avión para demostrar que funciona offline.
5. **Tecnología** (1.5 min): diagrama de arquitectura, base de datos, API, pruebas y Lighthouse.
6. **Uso de IA y aprendizajes** (30 s).
7. **Cierre** (30 s): URL y código QR al sitio.
