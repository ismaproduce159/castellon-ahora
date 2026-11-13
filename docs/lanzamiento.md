# Lanzamiento oficial — auditoría y plan (15 de octubre de 2026)

Resultado de la revisión completa de la plataforma antes del lanzamiento: qué estaba fallando, qué se ha corregido en esta pasada, qué queda en manos de Ismael y qué propuestas hay para convertirla en un producto «top».

> **13 de noviembre de 2026 — proyecto parado.** El workflow «Sync fuentes bloqueadas en Vercel» (cada 2 h) llevaba días fallando porque `castello.es` ahora también devuelve **403** desde GitHub Actions, y cada fallo generaba un correo. Se ha **desactivado el workflow** en GitHub (`gh workflow enable "Sync fuentes bloqueadas en Vercel"` para reactivarlo) y se ha **pausado el proyecto en Vercel** (`paused: true`; se reanuda desde el panel de Vercel → Settings → General → Unpause, o con `vercel api /v1/projects/prj_bxiqfw4kB9jxmdCwaFR6I1a7YYIj/unpause --method POST`). Los crons diarios de `vercel.json` no se ejecutan mientras el proyecto esté pausado.

## 1. Estado encontrado

| Área | Resultado |
| --- | --- |
| Calidad de código | `eslint`, `tsc`, 94 tests y `next build` en verde al empezar. |
| Rutas | 44 rutas (estáticas + una muestra de cada tipo dinámico) responden 200 en local; 404 y redirección de `/admin` correctas. |
| Producción (`/api/health`) | `degraded`: la agenda de Castelló Turismo **nunca** había sincronizado desde Vercel (HTTP 403) y el directorio OSM fallaba desde el 12 de octubre (los tres mirrors de Overpass caídos). |
| Eventos en producción | **0 eventos** publicados hasta hoy. castellonturismo.org bloquea las IP de datacenter (AWS us-east) y los User-Agent con «Bot»/«curl»; desde un ordenador normal responde 200. Al abrir la app en local se sincronizaron 89 eventos reales en la base de datos. |
| Latencia | Las funciones corrían en `iad1` (Virginia) y la base de datos está en Londres: 1,1 s por consulta; la portada tardaba 2,2 s en responder. |
| Datos demo | 4 promociones y 6 alquileres `[DEMO]` visibles en producción, en el sitemap y en «promociones cerca» de cada ficha. |
| Diseño | Cabecera desbordada en horizontal entre 1024 y 1280 px (9 enlaces + botón «Publicar alquiler» no caben) y en tablet. Títulos de eventos en mayúsculas tal como los publica la fuente («SURVIVAL ZOMBIE HALLOWEEN»). Sin estado «activo» en la navegación de escritorio. Foto de portada servida desde `upload.wikimedia.org` (riesgo de 429 ya conocido). |

## 2. Corregido en esta pasada

- **Región de Vercel** (`vercel.json` → `regions: ["lhr1"]`): funciones junto a la base de datos. Verificado tras desplegar: latencia de base de datos de 1.117 ms a 185 ms y portada de 2,2 s a 0,9 s.
- **Datos demo ocultos en producción** (`src/lib/data/demo.ts`). Consecuencia: hoy `/promociones` y `/alquileres` salen vacíos en producción (solo había demo); muestran sus estados vacíos con llamada a publicar hasta que entren negocios y anunciantes reales: listados, fichas (404), mapa, búsqueda, «cerca de ti» y sitemap. El panel `/admin` los sigue viendo para borrarlos. `SHOW_DEMO_DATA=1` los fuerza en previews. Tests en `tests/demo-visibility.test.ts`.
- **Títulos legibles** (`humanizeTitle` en `src/lib/text.ts`): los títulos íntegramente en mayúsculas de la agenda oficial se muestran en formato título respetando siglas y numerales romanos («XII Marcha contra el Cáncer de Mama»). El dato almacenado no cambia. Tests en `tests/text.test.ts`.
- **Cabecera sin desbordamiento**: contenedor `max-w-7xl`, enlaces compactos, «Tiempo» y «Guías» solo a partir de 1280 px (siguen en Explorar, pie y buscador), selector de idioma movido al pie en portátiles; estado activo (`aria-current`) en la navegación de escritorio (`nav-links.tsx`).
- **Accesibilidad**: enlace «Saltar al contenido» y `main#contenido`.
- **PWA**: invitación a instalar la app en móvil (`install-prompt.tsx`), tras decidir las cookies, descartable 30 días.
- **Foto de portada local** (`public/media/a33c648e967e24d2.webp`, crédito conservado).
- **OSM marcado como fuente opcional**: su caída semanal ya no degrada el estado global (el directorio sigue cargado con 470 lugares).

## 3. Pendiente de Ismael (bloquea funciones, no el código)

1. ~~Repositorio en GitHub~~ **Hecho el 15-10**: `https://github.com/ismaproduce159/castellon-ahora` (privado), `main` subido, secretos creados y el workflow «Sync fuentes bloqueadas en Vercel» ejecutado con éxito (59 eventos, 36 noticias; GitHub Actions no está bloqueado por castellonturismo.org). `/api/health` pasó a `ok`. Repositorio **conectado a Vercel** (GitHub vinculado en Login Connections, app de Vercel instalada en GitHub, `npx vercel git connect`): cada push a `main` despliega en producción; `npx vercel@latest deploy --prod --yes` sigue sirviendo para desplegar a mano.
2. **Dominio propio** (p. ej. `castellonahora.es`): añadirlo en Vercel y cambiar `NEXT_PUBLIC_APP_URL`; actualizar «Redirect URLs» en Supabase Auth.
3. **SMTP propio en Supabase** (Resend gratis: 3.000 emails/mes) para que el acceso por enlace mágico y los emails de reclamación funcionen sin el límite de 2/h.
4. **Monitor externo** gratuito (UptimeRobot/Better Stack) contra `/api/health`.
5. **Borrar las filas demo** desde `/admin/promociones` y `/admin/alquileres` (ya no se ven en público, pero conviene limpiar).
6. **Claves opcionales**: `AEMET_API_KEY` (previsión oficial), `TURNSTILE` (anti-spam en formularios), `RESEND_API_KEY`.
7. **Google Search Console** y **Bing Webmaster**: verificar el dominio y enviar `sitemap.xml`.

## 4. Propuestas para un lanzamiento «top»

### Inmediatas (1–2 días, sin dependencias)
- **Página «Qué hacer este fin de semana» como landing de campaña** con la agenda filtrada, el tiempo del sábado/domingo y 3 promociones: es la búsqueda local con más volumen y ya existe `/eventos-este-fin-de-semana`; falta darle diseño de landing y un botón de compartir por WhatsApp. **Hecho el 15-10-2026**: cabecera con foto, resumen por día (eventos + previsión), hasta 3 promociones y enlace `wa.me` con texto generado solo con datos reales (`src/lib/share/weekend.ts`).
- **Compartir por WhatsApp** en fichas de eventos, paradas y promociones (ya hay `ShareButton`; añadir el enlace directo `wa.me` con texto preparado): es el canal de difusión real en la ciudad.
- **Bloque «En directo» en la portada**: próximos 3 buses/TRAM de la parada más cercana si el usuario concede ubicación (ya existe la lógica de `/cerca`). **Hecho el 15-10-2026**: `src/components/home/live-nearby.tsx`, componente cliente que no bloquea el render; sin permiso muestra «Paradas cerca de mí» y, si el navegador ya lo concedió, carga solo.
- **Newsletter semanal** («Los planes del finde en Castellón»): formulario en el pie + envío con Resend. Es el activo de audiencia más valioso para vender promociones a negocios.

### Para crecer (2–4 semanas)
- **Fichas de negocio reclamables con foto propia y horarios**: ya existe el flujo de reclamación; añadir subida de foto y un sello «Verificado» visible en tarjetas y mapa.
- **Páginas de barrio** (`/centro`, `/grao`, `/zona-universidad`): eventos, comer, transporte y alquileres filtrados por zona. SEO local de cola larga.
- **Alertas push de transporte** (ya hay web push): avisos TUCS/Renfe y «tu bus llega en 5 min» para paradas guardadas en favoritos.
- **App en tiendas** (Capacitor o TWA) cuando haya dominio propio: el manifest, iconos y service worker ya cumplen los requisitos.
- **Panel de métricas para negocios** (visitas a su ficha, canjes de promociones) como argumento de venta.

### Operación
- Tras el repositorio en GitHub: activar Dependabot y un workflow de CI (`lint`, `typecheck`, `test`, `build`) en cada push.
- Revisar `docs/data-sources.md` cada trimestre (Magdalena 2027 empieza el 27-02-2027; GTFS urbano válido hasta 30-10-2026, renovado por el cron diario).

## 5. Cómo verificar

```bash
npm run lint && npm run typecheck && npm test && npm run build
curl https://castellon-ahora.vercel.app/api/health
curl "https://castellon-ahora.vercel.app/api/events" | head -c 300
```

El estado de `/api/health` pasará a `ok` cuando la agenda de Castelló Turismo tenga un éxito reciente (hoy solo es posible desde fuera de Vercel: Mac o GitHub Actions).
