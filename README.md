# Mental Space

[![CI](https://github.com/JaretNajar/mental-space/actions/workflows/ci.yml/badge.svg)](https://github.com/JaretNajar/mental-space/actions/workflows/ci.yml)
[![Vercel](https://img.shields.io/badge/deploy-Vercel-000?logo=vercel)](https://mental-space-mu.vercel.app/)

> Un espacio para tu mente.

Sitio web de salud mental en español para todo público en México, con énfasis en Oaxaca.
Proyecto final individual de **Ian Jaret Najar Figueroa**. La especificación completa está en [SPEC.md](SPEC.md).

> **Aviso:** Mental Space es un recurso informativo y no sustituye la atención de un profesional de la salud mental.
> Si estás en peligro inmediato, llama al **911**. Línea de la Vida: **800 911 2000** (24 horas).

## Estado

| Fase | Contenido                                                                                                                       | Estado            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 1    | Base: estructura, Vite, ESLint/Prettier/Husky, variables CSS, tipografía, navbar, footer, botón de ayuda, temas y 404           | ✅ Lista          |
| 2    | Páginas Inicio, Aprende, Consejos, Mitos y Acerca de con contenido desde JSON local (con fuentes) y animaciones al hacer scroll | ✅ Lista          |
| 3    | Registro por edad: modal de bienvenida, `ageGate.js`, variables CSS por grupo y contenido que cambia según la edad              | ✅ Lista          |
| 4    | Herramientas: respiración guiada, anclaje 5-4-3-2-1, diario de ánimo con Chart.js, autoevaluación y plan de calma               | ✅ Lista          |
| 5    | Backend: Supabase (schema, seed y RLS), funciones `/api` con Zod, CORS y límite de envíos, `api.js` con respaldo offline        | ✅ Lista          |
| 6    | Pide ayuda: líneas nacionales con botón para llamar, recursos de Oaxaca por región y mapa con Leaflet + OpenStreetMap           | ✅ Lista          |
| 7    | PWA: manifest, íconos, Service Worker, botón Instalar app y Pide ayuda sin internet                                             | ✅ Lista          |
| 8    | Chatbot (opcional)                                                                                                              | Omitida por ahora |
| 9    | Pruebas: 189 unitarias (Vitest), flujos y accesibilidad end-to-end (Playwright + axe) y Lighthouse ≥ 90                         | ✅ Lista          |
| 10   | CI/CD: GitHub Actions (lint, pruebas, Playwright, Lighthouse) y despliegue automático en Vercel                                 | ✅ Lista          |
| 11   | Documentación                                                                                                                   | Pendiente         |

## Cómo correrlo localmente

Requisitos: Node.js 20.19 o superior.

```bash
npm install        # instala dependencias y activa los hooks de Husky
npm run dev        # servidor de desarrollo en http://localhost:5173
npm test           # pruebas unitarias (Vitest)
npm run test:e2e   # pruebas end-to-end (Playwright); en local: PW_CHANNEL=chrome npm run test:e2e
npm run lighthouse # Lighthouse CI sobre dist/ (requiere npm run build antes)
npm run lint       # revisión de código (ESLint)
npm run build      # versión de producción en dist/
npm run preview    # sirve dist/ para revisarla
```

Sin variables de entorno el sitio funciona con los JSON locales de `src/data`. Para usar la base de datos, copia `.env.example` como `.env` y usa `vercel dev`. Nunca subas `.env` al repositorio.

**Sitio publicado:** https://mental-space-mu.vercel.app/

## Base de datos (Supabase)

1. En Supabase abre **SQL Editor > New query**, pega `db/schema.sql` y presiona **Run**.
2. Haz lo mismo con `db/seed.sql`.
3. En Vercel, en **Settings > Environment Variables**, agrega `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`, y vuelve a desplegar.

Si cambias los JSON de `src/data`, ejecuta `npm run db:seed` para regenerar `db/seed.sql`.

## API

| Método          | Ruta                                     | Descripción                                         |
| --------------- | ---------------------------------------- | --------------------------------------------------- |
| GET             | `/api/resources?region=istmo&type=linea` | Recursos filtrados                                  |
| GET             | `/api/content?group=teen&topic=ansiedad` | Contenido por grupo de edad                         |
| GET             | `/api/quote`                             | Frase del día                                       |
| GET/POST/DELETE | `/api/mood?code=<uuid>`                  | Sincronización anónima del diario                   |
| POST            | `/api/feedback`                          | Retroalimentación (honeypot y límite de 5 por hora) |

Todas responden `{ ok, data, error }`.

## Estructura

```
public/            archivos copiados tal cual (favicon, theme-init.js)
src/
  index.html       Inicio
  404.html         página no encontrada
  pages/           Aprende, Herramientas, Consejos, Mitos, Pide ayuda, Acerca de
  partials/        navbar, footer, modal de ayuda y modal de edad (se insertan en cada página al compilar)
  css/             base/, themes/, layouts/, components/ (BEM) y main.css
  js/main.js       punto de entrada
  js/modules/      theme.js, fontSize.js, navbar.js, crisisButton.js, ageGate.js, breathing.js, grounding.js, moodTracker.js, assessment.js, calmPlan.js, reveal.js, home.js, learn.js, tips.js
  js/pages/        código de cada página (inicio, aprende, consejos, mitos, herramientas)
  js/utils/        dom.js (crear elementos de forma segura), text.js, helpLines.js
  data/            contenido.json, consejos.json, mitos.json, frases.json
  js/services/     storage.js (localStorage seguro)
vite/              plugin htmlPartials.js
api/               funciones serverless (Vercel) y api/_lib (HTTP, Supabase, Zod, límite de envíos)
db/                schema.sql y seed.sql
scripts/           generate-seed.js
tests/unit/        pruebas con Vitest
```

## Tecnologías (Fase 1)

HTML5, CSS3 (variables, Grid, Flexbox, `clamp()`), JavaScript con ES Modules, Vite, Vitest + jsdom,
ESLint, Prettier, Husky + lint-staged. Fuentes Nunito e Inter alojadas en el propio sitio
(paquetes `@fontsource-variable`), sin llamadas a Google Fonts.
