import type { Metadata, Viewport } from "next";
import "./globals.css";

const NOMBRE = "EduAttendancePlus";
const DESCRIPCION =
  "Asistencia, servicio social e identificación para un centro educativo";

export const metadata: Metadata = {
  title: NOMBRE,
  description: DESCRIPCION,
  applicationName: NOMBRE,
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: NOMBRE,
    title: NOMBRE,
    description: DESCRIPCION,
    locale: "es_SV",
    images: [
      {
        url: "/marca/og.png",
        width: 1200,
        height: 630,
        alt: `${NOMBRE} · asistencia, servicio social y carnets`,
      },
    ],
  },
  appleWebApp: {
    title: NOMBRE,
    statusBarStyle: "default",
  },
};

/** El color de la barra del navegador sigue el azul de la marca. */
export const viewport: Viewport = { themeColor: "#073b78" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
