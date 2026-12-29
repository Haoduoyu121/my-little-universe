import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { AppFrame } from "@/components/AppFrame";

export const metadata: Metadata = {
  title: "MY LITTLE UNIVERSE — Private Dream Archive & Creative Publishing Studio",
  description:
    "A local-first personal publishing studio for dream profiles, relationship archives, timelines, year recaps and letters. Your story, your world, your own little universe.",
  applicationName: "MY LITTLE UNIVERSE",
  manifest: "/manifest.webmanifest",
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
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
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
