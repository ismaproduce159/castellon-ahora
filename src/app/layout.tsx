import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { AuthHashHandler } from "@/components/account/auth-hash-handler";
import { CookieBanner } from "@/components/common/cookie-banner";
import { InstallPrompt } from "@/components/common/install-prompt";
import { NativeBridge } from "@/components/native/native-bridge";
import { PwaRegister } from "@/components/common/pwa-register";
import { BottomNav } from "@/components/layout/bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getDictionary, getLocale } from "@/i18n";
import { APP_NAME, APP_URL } from "@/lib/config";
import { JsonLdScript, organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap", axes: ["opsz", "SOFT"] });

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: { default: `${APP_NAME} — Guía local de Castelló de la Plana`, template: `%s | ${APP_NAME}` },
  description: "Qué hacer hoy en Castellón: eventos oficiales, restaurantes, playas, transporte, tiempo, noticias, promociones exclusivas y alquileres en Castelló de la Plana y el Grau.",
  applicationName: APP_NAME,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: true },
  openGraph: { siteName: APP_NAME, locale: "es_ES", type: "website" },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#1d3f5c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  return (
    // suppressHydrationWarning: en la app Android, Capacitor añade las variables de zona segura a <html> antes de hidratar
    <html lang={locale === "va" ? "ca" : locale} className={`${sans.variable} ${display.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <JsonLdScript data={[organizationJsonLd(), websiteJsonLd()]} />
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground">
          Saltar al contenido
        </a>
        <SiteHeader dict={dict} locale={locale} />
        <main id="contenido" className="flex-1 pb-20 lg:pb-0">{children}</main>
        <SiteFooter dict={dict} locale={locale} />
        <BottomNav />
        <CookieBanner />
        <InstallPrompt />
        <NativeBridge />
        <PwaRegister />
        <AuthHashHandler />
      </body>
    </html>
  );
}
