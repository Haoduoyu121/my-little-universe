import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { AppFrame } from "@/components/AppFrame";
import { withBasePath } from "@/lib/basePath";

const BUNDLED_FONTS = [
  { family: "Playfair Display", weight: 400, file: "playfair-display-latin-400-normal.woff2" },
  { family: "Playfair Display", weight: 700, file: "playfair-display-latin-700-normal.woff2" },
  { family: "Playfair Display", weight: 900, file: "playfair-display-latin-900-normal.woff2" },
  { family: "DM Sans", weight: 400, file: "dm-sans-latin-400-normal.woff2" },
  { family: "DM Sans", weight: 500, file: "dm-sans-latin-500-normal.woff2" },
  { family: "DM Sans", weight: 600, file: "dm-sans-latin-600-normal.woff2" },
  { family: "DM Sans", weight: 700, file: "dm-sans-latin-700-normal.woff2" },
  { family: "Caveat", weight: 400, file: "caveat-latin-400-normal.woff2" },
  { family: "Caveat", weight: 700, file: "caveat-latin-700-normal.woff2" },
  { family: "IBM Plex Mono", weight: 400, file: "ibm-plex-mono-latin-400-normal.woff2" },
  { family: "IBM Plex Mono", weight: 600, file: "ibm-plex-mono-latin-600-normal.woff2" },
];

/*
 * These @font-face rules are emitted by the layout (instead of globals.css)
 * so the public font URLs include the GitHub Pages basePath, while still using
 * the same bundled files for local development and the offline cache.
 */
const FONT_FACE_CSS = BUNDLED_FONTS.map(
  ({ family, weight, file }) =>
    `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url("${withBasePath(`/fonts/${file}`)}") format("woff2");}`,
).join("\n");

export const metadata: Metadata = {
  title: "MY LITTLE UNIVERSE — Private Dream Archive & Creative Publishing Studio",
  description:
    "A local-first personal publishing studio for dream profiles, relationship archives, timelines, year recaps and letters. Your story, your world, your own little universe.",
  applicationName: "MY LITTLE UNIVERSE",
  manifest: withBasePath("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    title: "MY LITTLE UNIVERSE",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  icons: {
    icon: [
      { url: withBasePath("/favicon.svg"), type: "image/svg+xml" },
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: withBasePath("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: withBasePath("/icons/apple-touch-icon.png"), sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#f5f0e6",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <style id="mlu-font-faces" dangerouslySetInnerHTML={{ __html: FONT_FACE_CSS }} />
        <Script id="mlu-install-prompt-capture" strategy="beforeInteractive">
          {`window.addEventListener("beforeinstallprompt", function (event) { event.preventDefault(); window.__mluInstallPrompt = event; });`}
        </Script>
        <div id="app-shell" className="pwa-shell">
          <AppProviders>
            <AppFrame>{children}</AppFrame>
          </AppProviders>
        </div>
      </body>
    </html>
  );
}
