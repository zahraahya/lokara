import "./globals.css";

export const metadata = {
  title: {
    default: "LOKARA — Tumbuh Bersama UMKM Lokal",
    template: "%s | LOKARA",
  },
  description:
    "Platform digital untuk mengenal UMKM lokal, mengelola usaha, dan membangun kolaborasi bisnis.",
  applicationName: "LOKARA",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}