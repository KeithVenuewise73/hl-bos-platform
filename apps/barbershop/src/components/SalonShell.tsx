export function SalonShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "28px 18px" }}>
      <p style={{ margin: 0, fontSize: 13 }}>
        <a href="/salon" style={{ color: "#58a6ff" }}>
          SalonOS
        </a>
      </p>
      <h1 style={{ fontSize: 22, margin: "4px 0 18px" }}>{title}</h1>
      {children}
    </main>
  );
}
