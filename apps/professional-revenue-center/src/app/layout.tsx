import type { ReactNode } from "react";
export const metadata = {
  title: "Professional Revenue Center",
  description: "Private opportunity and revenue management.",
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui",
          margin: 0,
          background: "#0f172a",
          color: "#e2e8f0",
        }}
      >
        <main style={{ maxWidth: 880, margin: "0 auto", padding: 24 }}>{children}</main>
      </body>
    </html>
  );
}
