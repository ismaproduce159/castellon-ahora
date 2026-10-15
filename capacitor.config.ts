import type { CapacitorConfig } from "@capacitor/cli";

/**
 * App nativa (Android e iOS) de Castellón Ahora con Capacitor.
 *
 * La app carga la web de producción (`server.url`): cada despliegue de la web llega a la app sin pasar
 * por las tiendas. Lo nativo (splash, barra de estado, botón atrás, compartir, enlaces externos,
 * ubicación) lo conecta `src/components/native/native-bridge.tsx`. Sin conexión se muestra
 * `mobile/www/offline.html`, que va dentro del binario.
 *
 * Desarrollo contra el servidor local:
 *   CAP_SERVER_URL=http://10.0.2.2:3000 npx cap sync android   (emulador Android)
 *   CAP_SERVER_URL=http://localhost:3000 npx cap sync ios       (simulador iOS)
 * Al cambiar de dominio: CAP_SERVER_URL=https://tu-dominio npx cap sync (y publicar una versión nueva).
 */
const serverUrl = (process.env.CAP_SERVER_URL || "https://castellon-ahora.vercel.app").replace(/\/$/, "");
const serverHost = new URL(serverUrl).host;

const config: CapacitorConfig = {
  appId: "es.castellonahora.app",
  appName: "Castellón Ahora",
  webDir: "mobile/www",
  // Permite a la web saber que corre dentro de la app (también disponible window.Capacitor)
  appendUserAgent: "CastellonAhoraApp",
  backgroundColor: "#fdfcf9",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    errorPath: "offline.html",
    androidScheme: "https",
    // Solo el propio sitio navega dentro de la app; el resto de dominios se abren fuera
    allowNavigation: [serverHost],
  },
  android: {
    allowMixedContent: false,
  },
  ios: {
    contentInset: "never",
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2500,
      launchAutoHide: true,
      launchFadeOutDuration: 250,
      backgroundColor: "#1d3f5c",
      showSpinner: false,
      androidScaleType: "CENTER_CROP",
      splashFullScreen: false,
      splashImmersive: false,
    },
    // Android 15+ es siempre edge-to-edge: la web usa viewport-fit=cover y env(safe-area-inset-*) / --safe-area-inset-*
    SystemBars: {
      insetsHandling: "css",
      initialViewportFitValueHint: "cover",
      style: "LIGHT",
    },
    // iOS: texto oscuro en la barra de estado (la cabecera de la web es clara)
    StatusBar: {
      style: "LIGHT",
    },
  },
};

export default config;
