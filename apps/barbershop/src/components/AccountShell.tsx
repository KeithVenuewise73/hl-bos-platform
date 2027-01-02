export function AccountShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main style={{ maxWidth: 360, margin: "0 auto", padding: "60px 24px" }}>
      <h1 style={{ fontSize: 22, margin: "0 0 18px" }}>{title}</h1>
      <div style={{ display: "grid", gap: 10 }}>{children}</div>
    </main>
  );
}
