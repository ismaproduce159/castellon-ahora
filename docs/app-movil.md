# App móvil: Android (Google Play) e iOS (App Store)

La app nativa se construye con **Capacitor 8** sobre la web de producción. El mismo código Next.js sirve al navegador y a la app: cada despliegue de la web llega a la app al instante, sin pasar por las tiendas. Lo nativo se activa solo dentro de la app.

| | Android | iOS |
| --- | --- | --- |
| Identificador | `es.castellonahora.app` | `es.castellonahora.app` |
| Versión | 1.0.0 (versionCode 1) | 1.0.0 (build 1) |
| Sistema mínimo | Android 7 (API 24) | iOS 15 |
| SDK objetivo | API 36 (requisito de Play desde agosto de 2026) | Xcode 27 / iOS 27 SDK |
| Dispositivos | Móviles y tablets | Solo iPhone (en iPad funciona en modo compatibilidad) |
| Orientación | Vertical | Vertical |

> El identificador no se puede cambiar una vez publicada la app. Si se registra otro dominio (p. ej. `castellonahora.com`), cambiarlo **antes** de la primera subida en `capacitor.config.ts`, `android/app/build.gradle` y el proyecto de Xcode.

## Qué hace la app además de la web

Estas funciones existen para cumplir la norma 4.2 de Apple («funcionalidad mínima»: una app no puede ser solo una web empaquetada) y para que la experiencia sea de app:

- **Compartir nativo** (hoja del sistema con WhatsApp, Telegram, Instagram…) en eventos, sitios, playas, promociones y alquileres.
- **Ubicación** para «Paradas cerca de mí», «Cerca de ti» y el bloque «En directo» con permisos del sistema y texto explicativo.
- **Pantalla «Sin conexión»** incluida en la app (`mobile/www/offline.html`) con reintento automático al recuperar la red.
- **Enlaces externos**: WhatsApp, Google Maps y Apple Maps abren su app; las webs de terceros (fuentes oficiales) se abren en el navegador integrado sin salir de la app.
- **Barra de pestañas tipo app** con iconos propios (`src/components/layout/tab-icons.tsx`), pestaña activa en píldora de color y vibración ligera al cambiar de pestaña (`@capacitor/haptics`).
- **Botón atrás de Android**: vuelve en el historial y cierra la app desde la portada.
- **Splash, iconos adaptables y barra de estado** con la marca; zonas seguras (notch, barra de gestos, Android 15 edge-to-edge).
- **Acceso con código de 6 cifras** del email (el enlace mágico abre el navegador; el código permite entrar sin salir de la app).

Código: `capacitor.config.ts`, `src/lib/native.ts`, `src/components/native/native-bridge.tsx`.

### Siguiente mejora recomendada: notificaciones push nativas

Es la funcionalidad que más protege frente a un rechazo por la norma 4.2 y la más útil (avisos de TUCS/Renfe, «tu bus llega», nuevas promociones). Requiere un proyecto de **Firebase** (Android) y una **clave APNs** de la cuenta de Apple Developer. Con esas credenciales se añade `@capacitor/push-notifications` y el envío desde el servidor (hoy la web ya tiene web push con VAPID).

## Requisitos de las tiendas cubiertos en el código

| Requisito | Dónde |
| --- | --- |
| **Eliminar la cuenta desde la app** (App Store 5.1.1(v), Google Play «Eliminación de cuentas») | `/cuenta` → «Eliminar mi cuenta», confirmación escribiendo ELIMINAR (`src/app/cuenta/actions.ts`). Borra cuenta, anuncios, fotos, contactos recibidos, reclamaciones y avisos. URL web para Play: `https://castellon-ahora.vercel.app/cuenta#eliminar-cuenta` |
| **Sin pagos externos en iOS** (App Store 3.1.1) | El panel de negocio no muestra pagos dentro de la app de iOS y `/api/billing/checkout` responde 403 a la app de iOS. Los planes se gestionan en la web. |
| **Contenido generado por usuarios** (App Store 1.2, Play «UGC») | Los anuncios de alquiler se revisan antes de publicarse y tienen botón «Reportar anuncio»; contacto público en `/contacto`; términos en `/terminos`. |
| **Inicio de sesión** | Solo email (sin Google/Facebook), así que no hace falta «Iniciar sesión con Apple». Navegar no requiere cuenta. |
| **Manifiesto de privacidad** (App Store) | `ios/App/App/PrivacyInfo.xcprivacy`: sin rastreo; datos declarados abajo. |
| **Textos de permisos** (iOS) | Ubicación, cámara y fotos en `Info.plist`, en castellano y explicando el uso. |
| **Cifrado** | `ITSAppUsesNonExemptEncryption = NO` (solo HTTPS): no hace falta documentación de exportación. |
| **Permisos mínimos** (Android) | Internet, estado de red y ubicación aproximada/precisa en primer plano. Sin ubicación en segundo plano, sin SMS, sin contactos. Copias de seguridad desactivadas (no se copian sesiones). |
| **SDK objetivo** (Play) | `targetSdkVersion 36`. |
| **Icono iOS** | 1024×1024 sin transparencia ni esquinas. |
| **Política de privacidad** | `https://castellon-ahora.vercel.app/privacidad` (obligatoria en ambas fichas). |

## Datos para «Seguridad de los datos» (Play) y «Privacidad de la app» (App Store)

Debe coincidir con `PrivacyInfo.xcprivacy`. Ningún dato se usa para publicidad ni se comparte con terceros para rastreo. Todo viaja cifrado (HTTPS). El usuario puede pedir el borrado desde la app.

| Dato | Para qué | ¿Vinculado al usuario? | ¿Obligatorio? |
| --- | --- | --- | --- |
| Email | Cuenta (favoritos sincronizados, anuncios, panel de negocio) | Sí | No (la app se usa sin cuenta) |
| Nombre y teléfono | Anuncios de alquiler y mensajes a anunciantes | Sí | No |
| Fotos | Fotos de anuncios de alquiler | Sí | No |
| Otro contenido del usuario | Texto de anuncios y promociones | Sí | No |
| Ubicación precisa | «Cerca de mí»: se usa al momento y no se guarda | No | No |
| Historial de búsqueda | Mejorar resultados (estadística anónima) | No | No |
| Interacción con el producto | Estadística anónima de uso (con consentimiento) | No | No |

En Play: «¿Recoge o comparte datos?» → Sí recoge, **no comparte**. «¿Los datos se cifran en tránsito?» → Sí. «¿Pueden los usuarios pedir que se eliminen?» → Sí.

## Publicar en Google Play

1. **Cuenta de desarrollador** de Google Play (pago único de 25 $) con verificación de identidad. Si la cuenta es **personal** y se creó después de noviembre de 2023, Google exige una **prueba cerrada con al menos 12 testers durante 14 días** antes de poder publicar en producción. Una cuenta de **organización** (con número D-U-N-S) no tiene ese requisito.
2. Crear la app en Play Console: nombre «Castellón Ahora», idioma predeterminado español (España), app gratuita.
3. Generar el paquete firmado:

   ```bash
   npm run mobile:sync
   cd android && ./gradlew bundleRelease
   ```

   El resultado es `android/app/build/outputs/bundle/release/app-release.aab`. Se firma con la **clave de subida** guardada en `~/CastellonAhora-claves/` (fichero `.jks` y contraseñas en `keystore.properties`). Activa **Play App Signing** al subirlo (Google custodia la clave de firma final; si se pierde la clave de subida, se puede restablecer).
4. **Guarda una copia de `~/CastellonAhora-claves/`** fuera del Mac (gestor de contraseñas o disco cifrado). No está en git.
5. Ficha de Play: icono `mobile/store/google-play-icon-512.png`, gráfico destacado `mobile/store/google-play-feature-graphic-1024x500.png`, al menos 2 capturas de móvil (1080×2400 sirven), descripción corta y larga (abajo).
6. Contenido de la app: política de privacidad, acceso a la app (no requiere cuenta para revisar), anuncios (**Sí**: hay promociones patrocinadas de negocios locales), clasificación de contenido (cuestionario IARC: sin violencia, sin apuestas; contenido generado por usuarios moderado), público objetivo **18+** (alquileres y negocios), app de noticias: **No** (las noticias son un apartado secundario), «Seguridad de los datos» (tabla de arriba), eliminación de cuentas (URL de arriba).
7. Subir el `.aab` a **Prueba interna**, probar en un móvil real, luego Prueba cerrada y Producción.

## Publicar en App Store

1. **Apple Developer Program** (99 €/año). Para publicar como empresa hace falta número D-U-N-S; como particular, el nombre del vendedor será el de la persona.
2. En Xcode (`npm run mobile:ios`): proyecto App → Signing & Capabilities → elegir el **Team**; Xcode crea el certificado y el perfil.
3. En App Store Connect: nueva app, plataforma iOS, nombre «Castellón Ahora», idioma principal español, bundle `es.castellonahora.app`, SKU `castellon-ahora-ios`.
4. Subir la build: en Xcode, dispositivo «Any iOS Device (arm64)» → Product → Archive → Distribute App → App Store Connect. Probar con **TestFlight** antes de enviar a revisión.
5. Ficha: capturas de **iPhone de 6,9"** (1320×2868 o 1290×2796) obligatorias; categoría principal **Viajes**, secundaria **Estilo de vida**; clasificación por edades (cuestionario: contenido generado por usuarios → 12+ o 17+ según respuestas); URL de privacidad y de soporte (`/contacto`); «Privacidad de la app» con la tabla de arriba.
6. **Notas para el revisor** (recomendado, reduce rechazos por 4.2):

   > Castellón Ahora es la guía local de Castelló de la Plana (España). Funciones nativas: compartir nativo, ubicación para paradas de autobús y TRAM cercanas con salidas en tiempo real, pantalla sin conexión, enlaces a Mapas y WhatsApp. No requiere cuenta para usarse. Para probar la cuenta: en «Mi cuenta», introduce un email y el código de 6 cifras que llega por correo. La eliminación de cuenta está en Mi cuenta → Eliminar mi cuenta.

## Textos de la ficha

**Nombre**: Castellón Ahora

**Subtítulo (iOS, 30 caracteres)**: Planes, bus y TRAM en Castelló

**Descripción corta (Play, 80 caracteres)**: Qué hacer hoy en Castellón: eventos, bus y TRAM en directo, playas y promociones.

**Descripción larga**:

> Castellón Ahora reúne en una sola app todo lo que pasa hoy en Castelló de la Plana y el Grau.
>
> • Transporte en directo: próximas salidas de autobús urbano TUCS, TRAM y Cercanías C6 desde tu parada o tu dirección, con avisos de servicio.
> • Agenda oficial: conciertos, teatro, fiestas, actividades para familias y planes del fin de semana, con datos de Castelló Turismo y el Ayuntamiento.
> • Cerca de ti: paradas, restaurantes, sitios y promociones a pocos minutos.
> • Playas: el Pinar, el Gurugú y el Serradal con el estado del mar y el tiempo.
> • Promociones exclusivas de negocios locales que solo se canjean enseñando la app.
> • Restaurantes, mapa de la ciudad, guías (Magdalena, el Grau, con niños, días de lluvia), noticias y alquileres.
>
> Sin registro para empezar. Los datos proceden de fuentes oficiales y se actualizan solos.

**Palabras clave (iOS, 100 caracteres)**: castellon,castello,bus,tram,tucs,eventos,agenda,playas,grau,magdalena,promociones,restaurantes

## Desarrollo y pruebas

Requisitos del Mac: Node 22 (`/opt/homebrew/opt/node@22/bin`), Android Studio (JDK incluido) y Xcode. Comandos:

```bash
export PATH=/opt/homebrew/opt/node@22/bin:$PATH
npm run mobile:sync                      # sincroniza android + ios contra producción
npm run mobile:android                   # sincroniza y abre Android Studio
npm run mobile:ios                       # sincroniza y abre Xcode
npm run mobile:assets                    # regenera iconos, splash y gráficos de tienda
CAP_SERVER_URL=http://10.0.2.2:3000 node scripts/mobile-sync.mjs android   # emulador contra el servidor local
CAP_SERVER_URL=http://localhost:3000 node scripts/mobile-sync.mjs ios       # simulador contra el servidor local
```

**Xcode y el Llavero**: si `xcodebuild` se queda parado en «Checking out capacitor-swift-pm», está esperando permiso del Llavero de macOS para la credencial de github.com (la guarda `gh auth login`). Solución: añadir `-packageAuthorizationProvider netrc` a `xcodebuild`, o pulsar «Permitir siempre» en el diálogo que abre Xcode.

Antes de generar una build para las tiendas, **siempre** `npm run mobile:sync` sin `CAP_SERVER_URL` para que apunte a producción. Emulador Android creado: `CastellonPixel` (Pixel 8, Android 16).

Cada nueva versión en las tiendas: subir `versionCode` y `versionName` en `android/app/build.gradle`, y `MARKETING_VERSION` y `CURRENT_PROJECT_VERSION` en Xcode. Solo hace falta publicar versión nueva cuando cambia lo nativo (plugins, iconos, permisos, dominio); los cambios de la web llegan solos.

## Al cambiar de dominio

1. `CAP_SERVER_URL=https://nuevo-dominio npm run mobile:sync` (o cambiar el valor por defecto en `capacitor.config.ts` y `scripts/mobile-sync.mjs`).
2. Publicar versión nueva en ambas tiendas.
3. Opcional: App Links (`/.well-known/assetlinks.json`) y Universal Links (`/.well-known/apple-app-site-association`) para que los enlaces del dominio abran la app; la app ya escucha `appUrlOpen`.
