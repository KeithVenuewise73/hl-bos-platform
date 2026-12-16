export const dynamic = "force-static";
export function GET() {
  return Response.json(
    {
      name: "Professional Revenue Center",
      short_name: "Revenue",
      start_url: "/dashboard",
      scope: "/",
      display: "standalone",
      background_color: "#0f2744",
      theme_color: "#0f2744",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        {
          src: "/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
