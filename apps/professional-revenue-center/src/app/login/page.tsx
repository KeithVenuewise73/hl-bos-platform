import { LoginForm } from "@/components/LoginForm.tsx";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  return (
    <div className="auth">
      <h1>Revenue Center</h1>
      <p className="muted">Private. Invitation only.</p>
      {sp["set"] ? <p className="notice ok">Password set. Sign in below.</p> : null}
      <LoginForm />
    </div>
  );
}
