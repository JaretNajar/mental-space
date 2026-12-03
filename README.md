# Mental Space

[![CI](https://github.com/JaretNajar/mental-space/actions/workflows/ci.yml/badge.svg)](https://github.com/JaretNajar/mental-space/actions/workflows/ci.yml)
[![Vercel](https://img.shields.io/badge/deploy-Vercel-000?logo=vercel)](https://mental-space-mu.vercel.app/)

> Un espacio para tu mente.

**Sitio publicado:** https://mental-space-mu.vercel.app/

Sitio web de salud mental en español para todo público en México, con énfasis en Oaxaca.
Proyecto final individual de **Ian Jaret Najar Figueroa**. La especificación completa está en [SPEC.md](SPEC.md).

> **Aviso:** Mental Space es un recurso informativo y no sustituye la atención de un profesional de la salud mental.
> Si estás en peligro inmediato, llama al **911**. Línea de la Vida: **800 911 2000** (24 horas).

![Página de inicio de Mental Space](docs/capturas/inicio.png)

## Problemática y público

En México muchas personas no saben qué les pasa cuando sienten ansiedad, tristeza o estrés, ni a dónde llamar
cuando necesitan ayuda. La información suele estar dispersa, en lenguaje técnico o pensada solo para adultos, y en
Oaxaca casi no hay directorios regionales. Mental Space reúne información clara y sin estigma, herramientas
prácticas y líneas de ayuda en un solo lugar.

Está pensado para **todo público**: niñas y niños (con acompañamiento), adolescentes, jóvenes, adultos y personas
mayores. Al entrar se pide solo la edad (sin nombre ni correo) y el contenido, el tamaño de letra y los mensajes se
adaptan a ese grupo.

## Funcionalidades

- **Registro por edad** sin datos personales: cambia los temas sugeridos, el tono y el tamaño de los botones.
- **Aprende:** 8 temas (ansiedad, estrés, ciberacoso, duelo, sueño…) con buscador, filtros y fuente oficial en cada uno.
- **Herramientas:** respiración guiada, anclaje 5-4-3-2-1, diario de ánimo con gráfica (Chart.js) y exportación a CSV,
  autoevaluación orientativa y plan de calma imprimible.
- **Consejos y Mitos:** tarjetas que se voltean y preguntas frecuentes.
- **Pide ayuda:** líneas nacionales con botón para llamar, recursos de Oaxaca por región y mapa (Leaflet + OpenStreetMap).
- **Botón "Necesito ayuda ahora"** en todas las páginas (también con <kbd>Alt</kbd> + <kbd>H</kbd>).
- **Accesibilidad:** tema claro, oscuro y de alto contraste, tamaño de letra ajustable, navegación con teclado.
- **PWA:** se instala en el celular y la página Pide ayuda funciona **sin internet**.
- **Asistente de apoyo (chatbot)** con Google Gemini, llamado solo desde el servidor y con un **filtro de crisis**
  que, ante palabras de riesgo, no llama a la IA y muestra 911, Línea de la Vida y SAPTEL.
- **API propia** en la nube (Vercel + Supabase) con respaldo local si la API no responde.

## Tecnologías

| Capa          | Tecnología                                                                         |
| ------------- | ---------------------------------------------------------------------------------- |
| Frontend      | HTML5, CSS3 (variables, Grid, Flexbox, `clamp()`, BEM) y JavaScript con ES Modules |
| Bundler       | Vite (sitio de varias páginas, con partials propios)                               |
| Gráficas      | Chart.js                                                                           |
| Mapa          | Leaflet + OpenStreetMap (sin API key)                                              |
| Backend       | Node.js con Vercel Serverless Functions (`/api`)                                   |
| Base de datos | PostgreSQL en Supabase, con RLS                                                    |
| Validación    | Zod                                                                                |
| IA (chatbot)  | Google Gemini (API REST, plan gratuito), solo desde el servidor                    |
| PWA           | `manifest.json` + Service Worker propio                                            |
| Pruebas       | Vitest + jsdom + PGlite, Playwright, axe-core, Lighthouse CI                       |
| Calidad       | ESLint, Prettier, Husky + lint-staged                                              |
| CI/CD         | GitHub Actions y despliegue automático en Vercel                                   |
| Fuentes       | Nunito e Inter alojadas en el propio sitio (`@fontsource-variable`)                |

## Arquitectura

```mermaid
flowchart LR
    U[Navegador o PWA] -->|HTML, CSS y JS| V[Vercel: sitio estático]
    U -->|fetch /api/...| F[Vercel: funciones Node.js]
    F -->|supabase-js con service role| S[(Supabase: PostgreSQL)]
    F -->|/api/chat tras el filtro de crisis| G[Google Gemini]
    U -.->|sin internet| SW[Service Worker: caché]
    U -->|mosaicos del mapa| O[OpenStreetMap]
```

Más detalle en [docs/arquitectura.md](docs/arquitectura.md).

## Cómo correrlo localmente

Requisitos: Node.js 20.19 o superior.

```bash
git clone https://github.com/JaretNajar/mental-space.git
cd mental-space
npm install        # instala dependencias y activa los hooks de Husky
npm run dev        # servidor de desarrollo en http://localhost:5173
```

Sin variables de entorno el sitio funciona con los JSON locales de `src/data`. Para usar la base de datos, copia
`.env.example` como `.env`, llena `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` y usa `npx vercel dev`.
Nunca subas `.env` al repositorio.

Otros comandos:

```bash
npm test           # pruebas unitarias (Vitest)
npm run test:e2e   # pruebas end-to-end y accesibilidad (Playwright); en local: PW_CHANNEL=chrome npm run test:e2e
npm run lighthouse # Lighthouse CI sobre dist/ (requiere npm run build antes)
npm run lint       # revisión de código (ESLint)
npm run build      # versión de producción en dist/
npm run preview    # sirve dist/ para revisarla
npm run db:seed    # regenera db/seed.sql a partir de los JSON
```

## Base de datos (Supabase)

1. En Supabase abre **SQL Editor > New query**, pega `db/schema.sql` y presiona **Run**.
2. Haz lo mismo con `db/seed.sql`.
3. En Vercel, en **Settings > Environment Variables**, agrega `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`, y vuelve a desplegar.
4. Para el chatbot, agrega también `GEMINI_API_KEY` (clave gratuita de Google AI Studio). Sin ella el chat muestra un
   aviso amable y el resto del sitio funciona igual.

Si cambias los JSON de `src/data`, ejecuta `npm run db:seed` para regenerar `db/seed.sql`.

## API

| Método          | Ruta                                     | Descripción                                         |
| --------------- | ---------------------------------------- | --------------------------------------------------- |
| GET             | `/api/resources?region=istmo&type=linea` | Recursos filtrados                                  |
| GET             | `/api/content?group=teen&topic=ansiedad` | Contenido por grupo de edad                         |
| GET             | `/api/quote`                             | Frase del día                                       |
| GET/POST/DELETE | `/api/mood?code=<uuid>`                  | Sincronización anónima del diario                   |
| POST            | `/api/feedback`                          | Retroalimentación (honeypot y límite de 5 por hora) |
| POST            | `/api/chat`                              | Chatbot con filtro de crisis (20 mensajes / 10 min) |

Todas responden `{ ok, data, error }`.

## Documentación

- [docs/arquitectura.md](docs/arquitectura.md): decisiones técnicas y por qué.
- [docs/pruebas.md](docs/pruebas.md): tipos de pruebas, cómo ejecutarlas y resultados.
- [docs/publicacion.md](docs/publicacion.md): despliegue paso a paso (GitHub, Vercel, Supabase, CI).
- [docs/uso-de-ia.md](docs/uso-de-ia.md): cómo se usó la inteligencia artificial en el proyecto.
- [docs/capturas/](docs/capturas/): capturas de pantalla.

## Estructura

```
public/            se copia tal cual: sw.js, manifest.json, icons/, theme-init.js
src/
  index.html       Inicio
  404.html         página no encontrada
  pages/           Aprende, Herramientas, Consejos, Mitos, Pide ayuda, Acerca de
  partials/        navbar, footer, modal de ayuda y modal de edad (se insertan en cada página al compilar)
  css/             base/, themes/, layouts/, components/ (BEM) y main.css
  js/main.js       punto de entrada común
  js/modules/      lógica reutilizable (tema, edad, herramientas, ayuda, mapa, PWA…)
  js/pages/        código de cada página
  js/services/     storage.js (localStorage seguro) y api.js (llamadas a /api con respaldo local)
  js/utils/        dom.js (crear elementos de forma segura), text.js y otros auxiliares
  data/            contenido.json, consejos.json, mitos.json, frases.json, recursos.json
vite/              plugins propios: htmlPartials.js y pwa.js
api/               funciones serverless (Vercel) y api/_lib (HTTP, Supabase, Zod, límite de envíos)
db/                schema.sql y seed.sql
scripts/           generate-seed.js
tests/unit/        pruebas con Vitest
tests/e2e/         pruebas con Playwright y axe
docs/              documentación y capturas
.github/workflows/ ci.yml (GitHub Actions)
```

## Estado

| Fase | Contenido                                                                                                                       | Estado   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1    | Base: estructura, Vite, ESLint/Prettier/Husky, variables CSS, tipografía, navbar, footer, botón de ayuda, temas y 404           | ✅ Lista |
| 2    | Páginas Inicio, Aprende, Consejos, Mitos y Acerca de con contenido desde JSON local (con fuentes) y animaciones al hacer scroll | ✅ Lista |
| 3    | Registro por edad: modal de bienvenida, `ageGate.js`, variables CSS por grupo y contenido que cambia según la edad              | ✅ Lista |
| 4    | Herramientas: respiración guiada, anclaje 5-4-3-2-1, diario de ánimo con Chart.js, autoevaluación y plan de calma               | ✅ Lista |
| 5    | Backend: Supabase (schema, seed y RLS), funciones `/api` con Zod, CORS y límite de envíos, `api.js` con respaldo offline        | ✅ Lista |
| 6    | Pide ayuda: líneas nacionales con botón para llamar, recursos de Oaxaca por región y mapa con Leaflet + OpenStreetMap           | ✅ Lista |
| 7    | PWA: manifest, íconos, Service Worker, botón Instalar app y Pide ayuda sin internet                                             | ✅ Lista |
| 8    | Chatbot: Gemini desde el servidor, filtro de crisis previo, aviso visible y sin guardar conversaciones                          | ✅ Lista |
| 9    | Pruebas: 225 unitarias (Vitest), flujos y accesibilidad end-to-end (Playwright + axe) y Lighthouse ≥ 90                         | ✅ Lista |
| 10   | CI/CD: GitHub Actions (lint, pruebas, Playwright, Lighthouse) y despliegue automático en Vercel                                 | ✅ Lista |
| 11   | Documentación: README y carpeta `docs/`                                                                                         | ✅ Lista |
