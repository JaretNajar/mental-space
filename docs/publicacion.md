# Publicación paso a paso

Mental Space se publica en **Vercel** desde el repositorio de **GitHub**, con la base de datos en **Supabase**.
Cada vez que se sube un cambio a la rama `main`, GitHub Actions corre las pruebas y Vercel publica la nueva versión.

- **Sitio:** https://mental-space-mu.vercel.app/
- **Repositorio:** https://github.com/JaretNajar/mental-space
- **Pruebas en la nube:** https://github.com/JaretNajar/mental-space/actions

```mermaid
flowchart LR
    A[git push a main] --> B[GitHub]
    B --> C[GitHub Actions: lint, pruebas, Playwright, Lighthouse]
    B --> D[Vercel: npm run build y publica dist/ + api/]
    D --> E[(Supabase)]
```

## 1. Repositorio en GitHub

1. Crear el repositorio público `mental-space` en GitHub (vacío).
2. Subir el proyecto:

   ```bash
   git remote add origin https://github.com/JaretNajar/mental-space.git
   git push -u origin main
   ```

Los mensajes de commit siguen Conventional Commits (`feat:`, `fix:`, `test:`, `ci:`, `docs:`), uno o más por fase.

## 2. Base de datos en Supabase

1. Crear una cuenta en https://supabase.com y un proyecto nuevo (plan gratuito).
2. Abrir **SQL Editor > New query**, pegar el contenido de `db/schema.sql` y presionar **Run**.
   Crea las tablas, la función de límite de envíos y las reglas de seguridad (RLS).
3. Repetir con `db/seed.sql` para cargar los recursos, el contenido y las frases.
4. En **Project Settings > API** copiar:
   - **Project URL** → será `SUPABASE_URL`.
   - **service_role key** o la nueva **secret key** (empieza con `sb_secret_`) → será `SUPABASE_SERVICE_ROLE_KEY`.
     Es secreta: nunca se pega en el código ni en el chat.

Ambos scripts se pueden ejecutar otra vez sin duplicar datos. Si se cambian los JSON de `src/data`, se corre
`npm run db:seed` y se vuelve a ejecutar `db/seed.sql`.

## 3. Sitio y API en Vercel

1. Entrar a https://vercel.com con la cuenta de GitHub y elegir **Add New > Project**.
2. Importar `JaretNajar/mental-space`. Vercel lee `vercel.json`:
   - Framework: Vite. Comando de compilación: `npm run build`. Carpeta de salida: `dist`.
   - Las funciones de la carpeta `api/` se publican solas como rutas `/api/...`.
   - Agrega las cabeceras de seguridad y el caché de los archivos.
3. En **Settings > Environment Variables** agregar (para Production y Preview):

   | Variable                    | Valor                                                                            |
   | --------------------------- | -------------------------------------------------------------------------------- |
   | `SUPABASE_URL`              | Project URL de Supabase                                                          |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key de Supabase                                                     |
   | `ALLOWED_ORIGIN`            | (opcional) otro dominio que pueda llamar a la API, por ejemplo un dominio propio |
   | `RATE_LIMIT_SALT`           | (opcional) texto aleatorio para el hash de las IP                                |
   | `GEMINI_API_KEY`            | (chatbot) clave gratuita de Google AI Studio                                     |
   | `GEMINI_MODEL`              | (opcional) modelo de Gemini; si no se pone, se usa uno Flash-Lite gratuito       |

4. En **Deployments**, abrir el último y elegir **Redeploy** para que tome las variables.
5. Comprobar que la API responde: https://mental-space-mu.vercel.app/api/quote debe devolver `{"ok":true,...}`.
   Si devuelve `NOT_CONFIGURED`, faltan las variables de entorno; el sitio sigue funcionando con los datos locales.

### Dominio

Vercel asignó automáticamente `mental-space-mu.vercel.app` (la especificación proponía `mental-space.vercel.app`). Para usar un dominio
propio: **Settings > Domains > Add**, seguir las instrucciones de DNS y agregarlo en `ALLOWED_ORIGIN`.

## 4. Integración continua (GitHub Actions)

El archivo `.github/workflows/ci.yml` corre en cada push y pull request a `main`, en tres trabajos:

1. **Lint, formato y pruebas unitarias:** `npm ci`, `npm run lint`, `npm run format:check`, `npm test` y `npm run build`.
2. **Pruebas end-to-end y accesibilidad:** instala Chromium (`npx playwright install --with-deps chromium`) y corre
   `npm run test:e2e`. Si algo falla, sube el reporte de Playwright como artefacto.
3. **Lighthouse:** compila y corre `npm run lighthouse` (3 mediciones por página); falla si alguna categoría baja de 90.
   El reporte se guarda como artefacto.

La insignia **CI** del README muestra si la última ejecución pasó. Además, antes de cada commit en local, Husky
corre ESLint, Prettier y las pruebas unitarias.

## 5. Solución de problemas

| Síntoma                                                                      | Causa                                                                | Solución                                                                                    |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `/api/...` responde `NOT_CONFIGURED` (503)                                   | Faltan `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY` en Vercel        | Agregarlas y hacer **Redeploy**                                                             |
| En los logs de Vercel: `permission denied for table quotes` (código `42501`) | El proyecto de Supabase no dio permisos automáticos sobre las tablas | Volver a ejecutar `db/schema.sql` completo (incluye los `GRANT` al final). RLS sigue activo |
| `/api/...` responde con datos vacíos                                         | No se ejecutó `db/seed.sql`                                          | Ejecutarlo en SQL Editor                                                                    |
| El sitio muestra una versión vieja                                           | El Service Worker guardó la anterior                                 | Recargar dos veces o cerrar y abrir la pestaña                                              |

## 6. Revisión después de publicar

- Abrir el sitio en el celular, instalarlo como app y probar **Pide ayuda** en modo avión.
- Revisar la consola del navegador: no debe haber errores.
- Correr Lighthouse desde Chrome DevTools sobre la URL pública.
- Verificar que los enlaces "Fuente:" y los teléfonos sigan vigentes (anotar la fecha de revisión).
