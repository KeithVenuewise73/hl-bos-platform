import { ForgotForm } from "@/components/ForgotForm";

// rendered per request so the security policy nonce reaches its scripts
export const dynamic = "force-dynamic";

export default function Page() {
  return <ForgotForm />;
}
