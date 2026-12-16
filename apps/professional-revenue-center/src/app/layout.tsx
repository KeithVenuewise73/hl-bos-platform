import type { ReactNode } from "react";
import "./globals.css";
export const metadata = {
  title: "Professional Revenue Center",
  description: "Private opportunity and revenue management.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Revenue Center",
    statusBarStyle: "black-translucent" as const,
  },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};
export const viewport = {
  themeColor: "#0f2744",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(function(){})",
          }}
        />
      </body>
    </html>
  );
}
