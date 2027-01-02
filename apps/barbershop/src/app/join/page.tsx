import { JoinForm } from "@/components/JoinForm";

// rendered per request so the security policy nonce reaches its scripts
export const dynamic = "force-dynamic";

export default function Page() {
  return <JoinForm />;
}
