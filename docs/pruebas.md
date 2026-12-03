# Pruebas

Mental Space tiene cuatro tipos de pruebas automáticas, más pruebas manuales. Las automáticas corren en cada
`git commit` (unitarias, con Husky) y en cada push a GitHub (todas, con GitHub Actions).

| Tipo             | Herramienta                               | Qué revisa                                              | Comando                                 |
| ---------------- | ----------------------------------------- | ------------------------------------------------------- | --------------------------------------- |
| Unitarias        | Vitest + jsdom (+ PGlite para SQL)        | Lógica de cada módulo, la API y la base de datos        | `npm test`                              |
| End-to-end       | Playwright (escritorio y celular Pixel 7) | Flujos completos como los haría una persona             | `npm run test:e2e`                      |
| Accesibilidad    | axe-core dentro de Playwright             | Reglas WCAG 2.1 AA en todas las páginas y temas         | `npm run test:e2e`                      |
| Calidad general  | Lighthouse CI                             | Rendimiento, accesibilidad, buenas prácticas y SEO ≥ 90 | `npm run build && npm run lighthouse`   |
| Estilo de código | ESLint + Prettier                         | Errores comunes y formato uniforme                      | `npm run lint` y `npm run format:check` |

## Unitarias (Vitest): 225 pruebas en 24 archivos

Están en `tests/unit/`. Algunas destacadas:

- **Temas, tamaño de letra, navbar y botón de ayuda:** que cambien atributos, se guarden y respondan al teclado
  (incluido <kbd>Alt</kbd> + <kbd>H</kbd>).
- **Contraste (`contrast.test.js`):** calcula el contraste de los colores de cada tema y exige al menos 4.5:1 (WCAG AA).
- **Registro por edad:** cálculo del grupo para cada edad límite (11, 12, 17, 18, 29, 30, 59, 60…).
- **Herramientas:** fases de la respiración, pasos del anclaje, promedio y CSV del diario, puntaje de la
  autoevaluación y el plan de calma.
- **Contenido:** que cada tema, consejo y mito tenga fuente con URL `https` y que las líneas de `ayuda.html` coincidan
  con `recursos.json`.
- **API:** cada ruta con un Supabase falso: validación con Zod, CORS, límite de envíos, honeypot y errores.
- **Base de datos:** ejecuta `db/schema.sql` y `db/seed.sql` en PGlite (PostgreSQL en memoria) y comprueba que el
  esquema funcione, que el seed se pueda correr dos veces y que la función de límite de envíos cuente bien.
- **PWA:** la lista de archivos que se guardan en caché.
- **Chatbot (`chat.test.js`, `chatbot.test.js`):** el filtro de crisis detecta frases de riesgo (con y sin acentos)
  y no marca frases comunes como "me muero de risa"; con riesgo, `/api/chat` responde el mensaje fijo con las tres
  líneas **sin llamar a la IA** (aunque falte la clave); sin clave responde 503 y si Gemini falla, 502; validación,
  CORS y límite de mensajes; la petición a Gemini y el cambio de modelo; la interfaz pinta todo como texto y muestra
  los botones para llamar cuando hay crisis.

Resultado actual (las 86 pruebas end-to-end también pasan en local y en GitHub Actions):

```
 Test Files  24 passed (24)
      Tests  225 passed (225)
```

## End-to-end (Playwright): 17 pruebas por dispositivo (15 de flujos y 2 de PWA)

Están en `tests/e2e/`. En total son 86 pruebas end-to-end (43 por dispositivo, contando las de accesibilidad). Cada prueba corre dos veces: en escritorio y en un celular simulado (Pixel 7). Playwright
compila el sitio y lo sirve con `vite preview` antes de empezar.

- `flujos.spec.js`
  - Registro por edad: adolescente ve el aviso para adolescentes; al cambiar a persona mayor, el contenido cambia.
  - Menores de 12 ven la pantalla para pedir ayuda a un adulto; "Prefiero no decirlo" deja todo el contenido.
  - Respiración guiada: inicia y cambia de fase.
  - Diario de ánimo: registrar, exportar CSV y borrar.
  - Autoevaluación con puntaje alto: muestra la recomendación y las líneas de ayuda.
  - Asistente: muestra el aviso, envía y pinta la respuesta; con una respuesta de crisis aparecen 911, Línea de la
    Vida y SAPTEL (la API se simula para no gastar cuota ni depender de internet).
  - Botón "Necesito ayuda ahora" en varias páginas (incluida la 404) y con <kbd>Alt</kbd> + <kbd>H</kbd>.
  - Ninguna página tiene errores en la consola.
- `pwa.spec.js`: con el Service Worker activo, se corta internet y **Pide ayuda sigue funcionando**; el manifest es válido.

## Accesibilidad (axe-core): 26 pruebas por dispositivo

`accesibilidad.spec.js` revisa con axe las 8 páginas en los 3 temas (claro, oscuro y alto contraste), los dos modales
abiertos y el enlace "Saltar al contenido". No se permite ninguna infracción de WCAG 2.1 A o AA.

## Lighthouse

`lighthouserc.cjs` mide Inicio, Aprende, Herramientas y Pide ayuda y falla si alguna categoría baja de 90.
Resultados en local (escritorio de pruebas, sin Supabase configurado):

| Página       | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
| ------------ | ----------- | ------------- | ---------------- | --- |
| Inicio       | 100         | 100           | 96               | 100 |
| Aprende      | 100         | 100           | 96               | 100 |
| Herramientas | 96–99       | 100           | 100              | 100 |
| Pide ayuda   | 99–100      | 100           | 96               | 100 |

Los 96 en buenas prácticas se deben a que el servidor de pruebas no tiene `/api` y el navegador registra un 404; en
el sitio publicado con Supabase ese aviso desaparece.

Para mejorar el rendimiento se corrigió el "salto" del contenido (CLS): las páginas muestran primero los datos
locales, las fuentes se precargan, las líneas de ayuda están directamente en el HTML y el contenido principal tiene
altura mínima.

## Pruebas manuales en dispositivos reales

Lista para revisar antes de la presentación (marcar con fecha y dispositivo):

| Prueba                                 | Celular Android | iPhone | Tablet | Computadora |
| -------------------------------------- | --------------- | ------ | ------ | ----------- |
| Todas las páginas cargan y se ven bien |                 |        |        |             |
| El menú de hamburguesa abre y cierra   |                 |        |        |             |
| Registro por edad cambia el contenido  |                 |        |        |             |
| Botón "Llamar" abre el marcador        |                 |        |        |             |
| Instalar como app                      |                 |        |        |             |
| Pide ayuda funciona en modo avión      |                 |        |        |             |
| Tema oscuro y alto contraste           |                 |        |        |             |
| A+ / A− cambian el tamaño de letra     |                 |        |        |             |
| Mapa de Oaxaca carga                   |                 |        |        |             |

## Capturas

Las capturas del sitio están en [capturas/](capturas/). Para agregar evidencia de las pruebas, guarda ahí la salida de
`npm test`, el reporte HTML de Playwright (`playwright-report/`) y el de Lighthouse (`lighthouse-report/`), o
descárgalos como artefactos del flujo de GitHub Actions.
